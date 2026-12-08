import { CalendarField } from "../CalendarField";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ChevronLeft, Headphones, Home } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { Form, ErrorBox, Loading } from "../components";
import "./payroll-fund.css";
import { useConfirmAction, useUnsavedChanges } from "../useConfirmAction";
export type FundData = {
  scope: "branch" | "company";
  branch_ids: string[];
  cycle: "weekly" | "monthly" | "yearly" | "specific_month";
  month: string | null;
  amount_vnd: number;
  note: string;
};
export type FundResponse = { data: FundData | null; version: number };
export function PayrollFundPage() {
  const { me } = useWorkspace();
  const [savedNotice, setSavedNotice] = useState(false);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["payroll-fund", me.id],
    queryFn: () => api<FundResponse>("/payroll-policies/fund/configuration"),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () =>
      api<{ id: string; name: string; active?: boolean }[]>("/branches"),
  });
  if (query.isLoading || branches.isLoading)
    return <Loading label="Đang tải cấu hình quỹ lương…" />;
  if (query.error || branches.error)
    return (
      <ErrorBox
        error={query.error || branches.error}
        retry={() => {
          void query.refetch();
          void branches.refetch();
        }}
      />
    );
  return (
    <>
      {savedNotice && <p role="status">Đã lưu cấu hình quỹ lương.</p>}
      <FundEditor
        key={`${me.id}:${query.data?.version}`}
        initial={query.data!}
        branches={branches.data || []}
        changed={() => setSavedNotice(false)}
        saved={async () => {
          await client.invalidateQueries({ queryKey: ["payroll-fund"] });
          setSavedNotice(true);
        }}
      />
    </>
  );
}
function FundEditor({
  initial,
  branches,
  saved,
  changed,
}: {
  initial: FundResponse;
  branches: { id: string; name: string; active?: boolean }[];
  saved: () => Promise<void>;
  changed: () => void;
}) {
  const { me } = useWorkspace();
  const [dirty, setDirty] = useState(false);
  const { confirm, confirmation } = useConfirmAction();
  useUnsavedChanges(dirty, confirm);
  const [scope, setScope] = useState(initial.data?.scope || "branch");
  const [cycle, setCycle] = useState(initial.data?.cycle || "weekly");
  const [selected, setSelected] = useState(
    initial.data?.branch_ids || [me.branch.id],
  );
  const active = branches.filter((b) => b.active !== false);
  const [expanded, setExpanded] = useState(false);
  return (
    <div
      className="payroll-fund-page"
      onChangeCapture={() => {
        setDirty(true);
        changed();
      }}
    >
      {confirmation}
      <header>
        <Link to="/app" aria-label="Quay lại">
          <ChevronLeft />
        </Link>
        <h1>Cấu hình quỹ lương</h1>
        <div>
          <button
            type="button"
            aria-label="Hỗ trợ"
            onClick={() => window.dispatchEvent(new Event("khub:open-support"))}
          >
            <Headphones />
          </button>
          <Link to="/app" aria-label="Trang chủ">
            <Home />
          </Link>
        </div>
      </header>
      <Form
        label="Lưu"
        disabled={!selected.length}
        onSubmit={async (form) => {
          await api("/payroll-policies/fund/configuration", "PUT", {
            version: initial.version,
            scope,
            branch_ids: selected,
            cycle,
            month: cycle === "specific_month" ? form.get("month") : null,
            amount_vnd: Number(form.get("amount")),
            note: String(form.get("note") || ""),
          });
          setDirty(false);
          await saved();
        }}
      >
        <label className="fund-field">
          <span>Chọn loại quỹ lương</span>
          <select
            aria-label="Chọn loại quỹ lương"
            value={scope}
            onChange={(e) => setScope(e.target.value as FundData["scope"])}
          >
            <option value="branch">Quỹ lương chi nhánh</option>
            <option value="company">Quỹ lương công ty</option>
          </select>
        </label>
        <div className="fund-field">
          <span>
            Chi nhánh áp dụng <b>*</b>
          </span>
          <button
            className="fund-branches-trigger"
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {selected.length === active.length && active.length
              ? "Tất cả"
              : selected.length
                ? active
                    .filter((b) => selected.includes(b.id))
                    .map((b) => b.name)
                    .join(", ")
                : "Chọn chi nhánh"}
            <span aria-hidden="true">⌄</span>
          </button>
          {expanded && (
            <div className="fund-branches">
              <label>
                <input
                  type="checkbox"
                  checked={
                    active.length > 0 && selected.length === active.length
                  }
                  onChange={(e) =>
                    setSelected(e.target.checked ? active.map((b) => b.id) : [])
                  }
                />
                Tất cả
              </label>
              {active.map((b) => (
                <label key={b.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(b.id)}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? [...selected, b.id]
                          : selected.filter((id) => id !== b.id),
                      )
                    }
                  />
                  {b.name}
                </label>
              ))}
            </div>
          )}
        </div>
        <label className="fund-field">
          <span>Chọn chu kỳ áp dụng</span>
          <select
            aria-label="Chọn chu kỳ áp dụng"
            value={cycle}
            onChange={(e) => setCycle(e.target.value as FundData["cycle"])}
          >
            <option value="weekly">Hàng tuần</option>
            <option value="monthly">Hàng tháng</option>
            <option value="yearly">Hàng năm</option>
            <option value="specific_month">Tháng cụ thể</option>
          </select>
        </label>
        {cycle === "specific_month" && (
          <label className="fund-field">
            <span>
              Tháng áp dụng <b>*</b>
            </span>
            <CalendarField
              name="month"
              aria-label="Tháng áp dụng"
              type="month"
              defaultValue={initial.data?.month || ""}
              required
            />
          </label>
        )}
        <label className="fund-field">
          <span>
            Số tiền <b>*</b>
          </span>
          <div className="fund-money">
            <input
              name="amount"
              aria-label="Số tiền"
              type="number"
              min={0}
              max={1000000000000}
              step={1}
              placeholder="0"
              defaultValue={initial.data?.amount_vnd ?? ""}
              required={Boolean(initial.data?.amount_vnd)}
            />
            <span>VNĐ</span>
          </div>
        </label>
        <label className="fund-field">
          <textarea
            name="note"
            aria-label="Ghi chú"
            placeholder="Ghi chú"
            maxLength={500}
            defaultValue={initial.data?.note || ""}
          />
        </label>
        <p className="fund-scope-note">
          {scope === "company"
            ? "Tổng quỹ chung cho các chi nhánh đã chọn."
            : "Số tiền áp dụng cho từng chi nhánh đã chọn."}
        </p>
      </Form>
    </div>
  );
}
