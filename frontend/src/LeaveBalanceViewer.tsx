import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { Field, Loading, ErrorBox, Button, Empty } from "./components";
import { hours } from "./time";
import type { Employee } from "./types";
export function LeaveBalanceViewer() {
  const [search, setSearch] = useState("");
  const [employee, setEmployee] = useState("");
  const [page, setPage] = useState(1);
  const [year, setYear] = useState(
    Number(
      new Intl.DateTimeFormat("en", {
        year: "numeric",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(new Date()),
    ),
  );
  const people = useQuery({
    queryKey: ["leave-balance-people", search, page],
    queryFn: () =>
      api<{ items: Employee[]; total: number }>(
        `/employees?page_size=30&page=${page}&q=${encodeURIComponent(search)}`,
      ),
  });
  const balances = useQuery({
    queryKey: ["leave-balances", employee, year],
    refetchInterval: 30000,
    queryFn: () =>
      api<
        {
          id: string;
          name: string;
          active: boolean;
          annual_minutes: number | null;
          used_minutes: number;
        }[]
      >(
        `/leave-balances?employee_id=${encodeURIComponent(employee)}&year=${year}`,
      ),
    enabled:
      !!employee && Number.isInteger(year) && year >= 2020 && year <= 2100,
  });
  return (
    <>
      <Field label="Tìm nhân viên">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setEmployee("");
            setPage(1);
          }}
        />
      </Field>
      {people.isLoading ? (
        <Loading />
      ) : people.error ? (
        <ErrorBox error={people.error} retry={() => people.refetch()} />
      ) : (
        <Field label="Nhân viên">
          <select
            value={employee}
            onChange={(e) => setEmployee(e.target.value)}
          >
            <option value="">Chọn nhân viên</option>
            {people.data?.items.map((e) => (
              <option key={e.id} value={e.id}>
                {e.code} · {e.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      {!!people.data && people.data.total > 30 && (
        <div className="branch-card-actions">
          <Button
            variant="secondary"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Trang trước
          </Button>
          <span>
            Trang {page} / {Math.ceil(people.data.total / 30)}
          </span>
          <Button
            variant="secondary"
            disabled={page * 30 >= people.data.total}
            onClick={() => setPage(page + 1)}
          >
            Trang sau
          </Button>
        </div>
      )}
      <Field label="Năm">
        <input
          type="number"
          min={2020}
          max={2100}
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
        />
      </Field>
      {(!Number.isInteger(year) || year < 2020 || year > 2100) && (
        <p role="alert">Nhập năm từ 2020 đến 2100.</p>
      )}
      {!employee && (
        <p className="muted">
          Chọn nhân viên để xem hạn mức, số giờ đã duyệt và số dư còn lại.
        </p>
      )}
      {employee && Number.isInteger(year) && year >= 2020 && year <= 2100 && (
        <section className="leave-balance-result" aria-label="Số dư nghỉ phép">
          {balances.isLoading ? (
            <Loading />
          ) : balances.error ? (
            <ErrorBox error={balances.error} retry={() => balances.refetch()} />
          ) : !balances.data?.length ? (
            <Empty title="Chưa có loại nghỉ tại cơ sở" />
          ) : (
            <div>
              <table className="leave-balance-table">
                <thead>
                  <tr>
                    <th>Loại nghỉ</th>
                    <th>Hạn mức năm</th>
                    <th>Đã duyệt</th>
                    <th>Còn lại</th>
                  </tr>
                </thead>
                <tbody>
                  {balances.data.map((b) => (
                    <tr key={b.id}>
                      <td>
                        {b.name}
                        {!b.active ? " · Ngừng dùng" : ""}
                      </td>
                      <td>
                        {b.annual_minutes === null
                          ? "Không giới hạn"
                          : `${hours(b.annual_minutes)} giờ`}
                      </td>
                      <td>{hours(b.used_minutes)} giờ</td>
                      <td>
                        {b.annual_minutes === null
                          ? "Không giới hạn"
                          : `${hours(Math.max(0, b.annual_minutes - b.used_minutes))} giờ`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <p>
        Số dư tính theo đơn đã duyệt và hạn mức giờ/năm; chưa quy đổi ngày,
        không phải hạn mức nghỉ thông thường 3 ngày/tháng.
      </p>
    </>
  );
}
