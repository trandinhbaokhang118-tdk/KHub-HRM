import { describe, expect, it } from "vitest";
import { attendanceLink } from "./attendance-link";

describe("attendance QR navigation", () => {
  const id = "12345678-1234-1234-1234-123456789abc";
  it("retains only a valid branch context at the attendance route", () => {
    expect(attendanceLink(`https://example.test/attendance#branch=${id}`)).toEqual({ branchId: id });
    expect(attendanceLink(`https://example.test/availability#branch=${id}`)).toBeNull();
    expect(attendanceLink("https://example.test/attendance#branch=https://evil.test")).toBeNull();
    expect(attendanceLink("not a URL")).toBeNull();
    expect(attendanceLink("https://example.test/attendance")).toBeNull();
  });
});
