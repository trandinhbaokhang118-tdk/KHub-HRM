"""Bounded OOXML employee tables; formulas and external relationships are not executed."""

import base64
from datetime import datetime, timedelta
from io import BytesIO
from zipfile import ZipFile, BadZipFile
import xml.etree.ElementTree as ET
from fastapi import HTTPException

HEADERS = [
    "Chi nhánh",
    "Mã nhân viên",
    "Họ nhân viên",
    "Tên nhân viên",
    "Email",
    "Giới tính",
    "Số điện thoại",
    "Ngày gia nhập",
    "Chức vụ",
    "Bộ Phận",
    "Level",
    "Hình thức",
    "Mức lương chính thức",
    "Mức lương KPI",
    "Kiểu hạch toán lương",
    "Sinh nhật",
]
PROBATION = [
    "Thử việc theo",
    "Ngày kết thúc thử việc",
    "Kiểu tính lương thử việc",
    "Mức lương thử việc",
    "Tự động hoàn thành thử việc",
]
NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def read_tables(encoded, expected_headers=None):
    try:
        raw = base64.b64decode(encoded, validate=True)
        if len(raw) > 600_000:
            raise ValueError("File tối đa 600 KB.")
        with ZipFile(BytesIO(raw)) as archive:
            if (
                len(archive.infolist()) > 250
                or sum(x.file_size for x in archive.infolist()) > 2600_000
            ):
                raise ValueError("File Excel quá lớn sau giải nén.")
            if any(
                "vbaProject" in x or "externalLinks" in x for x in archive.namelist()
            ):
                raise ValueError("Không nhận macro hoặc liên kết workbook ngoài.")

            def xml(path):
                content = archive.read(path)
                if b"<!DOCTYPE" in content.upper() or b"<!ENTITY" in content.upper():
                    raise ValueError("XML không hợp lệ.")
                return ET.fromstring(content)

            shared = (
                [
                    "".join(x.itertext())
                    for x in xml("xl/sharedStrings.xml").findall("s:si", NS)
                ]
                if "xl/sharedStrings.xml" in archive.namelist()
                else []
            )
            book = xml("xl/workbook.xml")
            epoch = (
                datetime(1904, 1, 1)
                if (
                    book.find("s:workbookPr", NS) is not None
                    and book.find("s:workbookPr", NS).get("date1904") in ("1", "true")
                )
                else datetime(1899, 12, 30)
            )
            rels = {
                r.get("Id"): r.get("Target") for r in xml("xl/_rels/workbook.xml.rels")
            }
            tables = []
            for sheet in book.findall("s:sheets/s:sheet", NS):
                target = rels[
                    sheet.get(
                        "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
                    )
                ]
                path = target.lstrip("/") if target.startswith("/") else "xl/" + target
                if ".." in path:
                    raise ValueError("Đường dẫn sheet không hợp lệ.")
                root = xml(path)
                rows = []
                for row in root.findall("s:sheetData/s:row", NS):
                    values = {}
                    for cell in row:
                        if cell.find("s:f", NS) is not None:
                            raise ValueError(
                                "Không nhận công thức trong file nhập Excel."
                            )
                        key = "".join(c for c in cell.get("r", "") if c.isalpha())
                        v = cell.find("s:v", NS)
                        value = (
                            v.text
                            if v is not None
                            else "".join(cell.find("s:is", NS).itertext())
                            if cell.find("s:is", NS) is not None
                            else ""
                        )
                        if cell.get("t") == "s":
                            value = shared[int(value)]
                        values[key] = value or ""
                    if any(values.values()):
                        rows.append((int(row.get("r")), values))
                    if len(rows) > 1001:
                        raise ValueError("Mỗi sheet tối đa 1000 dòng dữ liệu.")
                if rows and rows[0][1].get("A", "").strip() == (
                    expected_headers[0] if expected_headers else "Chi nhánh"
                ):
                    headers = rows[0][1]
                    if any(
                        key not in headers and value
                        for _, values in rows[1:]
                        for key, value in values.items()
                    ):
                        raise ValueError("Có dữ liệu nằm ngoài các cột mẫu.")
                    expected = expected_headers or HEADERS + (
                        PROBATION if "thử việc" in sheet.get("name", "").lower() else []
                    )
                    if list(headers.values()) != expected:
                        raise ValueError("Các cột không khớp file mẫu đã chọn.")
                    tables.append(
                        {
                            "name": sheet.get("name"),
                            "probation": len(expected) == 21,
                            "rows": [
                                (
                                    n,
                                    {
                                        headers[k]: v
                                        for k, v in values.items()
                                        if k in headers
                                    },
                                )
                                for n, values in rows[1:]
                            ],
                            "epoch": epoch,
                        }
                    )
            if not tables:
                raise ValueError("Không tìm thấy sheet dữ liệu theo mẫu đã chọn.")
            return raw, tables
    except (
        ValueError,
        BadZipFile,
        KeyError,
        ET.ParseError,
        IndexError,
        OverflowError,
    ) as error:
        raise HTTPException(
            422,
            str(error)
            if isinstance(error, ValueError)
            else "Không đọc được cấu trúc file XLSX.",
        ) from None


def excel_date(value, epoch):
    value = str(value).strip()
    if not value:
        return None
    for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y"):
        try:
            return datetime.strptime(value, fmt).date().isoformat()
        except ValueError:
            pass
    try:
        return (epoch + timedelta(days=float(value))).date().isoformat()
    except (ValueError, OverflowError):
        raise ValueError("Ngày cần theo dd/mm/yyyy hoặc ô ngày Excel.") from None


def workbook_bytes(headers, records, sheets=None):
    """OOXML export uses inline text for identifiers and no executable formulas."""
    from xml.sax.saxutils import escape, quoteattr

    def col(n):
        out = ""
        while n:
            n, r = divmod(n - 1, 26)
            out = chr(65 + r) + out
        return out

    sheets = sheets or [("Danh sách nhân viên chính thức", headers, records)]
    output = BytesIO()
    with ZipFile(output, "w") as archive:
        overrides = "".join(
            f'<Override PartName="/xl/worksheets/sheet{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            for i in range(1, len(sheets) + 1)
        )
        archive.writestr(
            "[Content_Types].xml",
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            + overrides
            + "</Types>",
        )
        archive.writestr(
            "_rels/.rels",
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        )
        tags = "".join(
            f'<sheet name={quoteattr(name)} sheetId="{i}" r:id="rId{i}"/>'
            for i, (name, _, _) in enumerate(sheets, 1)
        )
        archive.writestr(
            "xl/workbook.xml",
            '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
            + tags
            + "</sheets></workbook>",
        )
        rels = "".join(
            f'<Relationship Id="rId{i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet{i}.xml"/>'
            for i in range(1, len(sheets) + 1)
        )
        archive.writestr(
            "xl/_rels/workbook.xml.rels",
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            + rels
            + "</Relationships>",
        )
        for index, (_, head, rows) in enumerate(sheets, 1):
            xml_rows = []
            for i, row in enumerate([head, *rows], 1):
                cells = "".join(
                    f'<c r="{col(j)}{i}" t="inlineStr"><is><t xml:space="preserve">{escape(str(v if v is not None else ""))}</t></is></c>'
                    for j, v in enumerate(row, 1)
                )
                xml_rows.append(f'<row r="{i}">{cells}</row>')
            archive.writestr(
                f"xl/worksheets/sheet{index}.xml",
                '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
                + "".join(xml_rows)
                + "</sheetData></worksheet>",
            )
    return output.getvalue()
