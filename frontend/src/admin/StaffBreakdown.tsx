import { useState } from "react";
import { Search, UserCheck, Users, UserX } from "lucide-react";
import "./staff-breakdown.css";

type StaffData = {
  staff: Record<string, number>;
  employment: Record<string, number>;
  departments: Record<string, number>;
};

const employmentTypes = [
  ["permanent", "Chính thức", "#147b72"],
  ["probation", "Thử việc", "#cd8322"],
  ["part_time", "Bán thời gian", "#436daa"],
  ["unspecified", "Chưa xác định", "#8995aa"],
];

function searchKey(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("đ", "d");
}

export function StaffBreakdown({ data }: { data: StaffData }) {
  const [search, setSearch] = useState("");
  const active = data.staff.active ?? 0;
  const inactive = data.staff.inactive ?? 0;
  const totals = [
    { label: "Tổng hồ sơ", count: active + inactive, icon: Users, tone: "all" },
    { label: "Đang hoạt động", count: active, icon: UserCheck, tone: "active" },
    {
      label: "Đã ngừng hoạt động",
      count: inactive,
      icon: UserX,
      tone: "inactive",
    },
  ];
  const employment = employmentTypes.map(([key, label, color]) => ({
    label,
    color,
    count: data.employment?.[key] ?? 0,
  }));
  const departments = Object.entries(data.departments ?? {}).sort(
    ([a, first], [b, second]) => second - first || a.localeCompare(b, "vi"),
  );
  const term = searchKey(search.trim());
  const searchable = departments.length > 6;
  const visible =
    searchable && term
      ? departments.filter(([name]) => searchKey(name).includes(term))
      : departments;

  return (
    <div className="staff-breakdown">
      <dl className="staff-totals" aria-label="Trạng thái hồ sơ">
        {totals.map(({ label, count, icon: Icon, tone }) => (
          <div key={tone} className={tone}>
            <dt>
              <Icon size={18} aria-hidden="true" />
              {label}
            </dt>
            <dd>{count.toLocaleString("vi-VN")}</dd>
          </div>
        ))}
      </dl>
      {active === 0 ? (
        <p className="staff-no-data">
          {inactive
            ? "Cơ sở chưa có nhân sự đang hoạt động."
            : "Cơ sở chưa có hồ sơ nhân sự."}
        </p>
      ) : (
        <div className="staff-charts">
          <section>
            <h2>Loại hình làm việc</h2>
            <p>Trong số nhân sự đang hoạt động</p>
            <div className="staff-distribution" aria-hidden="true">
              {employment.map(({ label, color, count }) => (
                <span
                  key={label}
                  style={{
                    background: color,
                    width: `${(count / active) * 100}%`,
                  }}
                />
              ))}
            </div>
            <ul className="staff-legend">
              {employment.map(({ label, color, count }) => (
                <li key={label}>
                  <i aria-hidden="true" style={{ background: color }} />
                  <span>{label}</span>
                  <b>{count.toLocaleString("vi-VN")}</b>
                  <small>
                    {(count / active).toLocaleString("vi-VN", {
                      style: "percent",
                      maximumFractionDigits: 1,
                    })}
                  </small>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2>Nhân sự theo bộ phận</h2>
            <p>Số người đang hoạt động</p>
            {searchable && (
              <label className="staff-search">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Tìm bộ phận"
                  placeholder="Tìm bộ phận"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
            )}
            {visible.length ? (
              <ul
                className="staff-departments"
                aria-label="Nhân sự theo bộ phận"
              >
                {visible.map(([name, count]) => (
                  <li key={name}>
                    <span>{name}</span>
                    <b>{count.toLocaleString("vi-VN")}</b>
                    <div aria-hidden="true">
                      <i style={{ width: `${(count / active) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p role="status">
                {departments.length
                  ? "Không tìm thấy bộ phận phù hợp."
                  : "Chưa có dữ liệu bộ phận."}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
