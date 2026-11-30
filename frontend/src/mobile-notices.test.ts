import { describe, expect, it } from "vitest";
import { presentNotice, shiftNotices } from "./mobile-notices";
import type { OwnShift } from "./types";

describe("mobile notice content", () => {
  it("links a profile decision to employee requests and preserves server content", () => {
    const message = "[KHub] Quản lý vừa duyệt yêu cầu thay đổi hồ sơ của bạn.";
    expect(
      presentNotice({
        id: "n1",
        message,
        read: false,
        created_at: "2026-11-30T01:00:00Z",
      }),
    ).toEqual({
      id: "notice:n1",
      title: "Hồ sơ nhân viên thay đổi",
      message,
      href: "/employee/requests",
    });
  });
  it("reminds only at the start of active published assignments, with distinct reschedule keys", () => {
    const row = {
      assignment_id: "a",
      shift: {
        label: "Sáng",
        start_at: "2026-11-30T01:00:00Z",
        end_at: "2026-11-30T05:00:00Z",
      },
    } as OwnShift;
    expect(
      shiftNotices([row], Date.parse("2026-11-30T00:59:59Z"), "KHub"),
    ).toEqual([]);
    const notices = shiftNotices(
      [row],
      Date.parse("2026-11-30T01:00:00Z"),
      "KHub",
    );
    expect(notices).toHaveLength(1);
    expect(notices[0].message).toContain("08:00");
    expect(
      shiftNotices([row], Date.parse("2026-11-30T01:05:00Z"), "KHub"),
    ).toEqual([]);
    expect(
      shiftNotices(
        [{ ...row, shift: { ...row.shift, start_at: "2026-11-30T02:00:00Z" } }],
        Date.parse("2026-11-30T02:00:00Z"),
        "KHub",
      )[0].id,
    ).not.toBe(notices[0].id);
  });
});
