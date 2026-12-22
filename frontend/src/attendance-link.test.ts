import { describe, expect, it } from "vitest";
import { attendanceLink, clockLink } from "./attendance-link";

describe("attendance QR navigation", () => {
  const id = "12345678-1234-1234-1234-123456789abc";
  it("retains only a valid branch context at the attendance route", () => {
    expect(
      attendanceLink(`https://example.test/attendance#branch=${id}`),
    ).toEqual({ branchId: id });
    expect(
      attendanceLink(`https://example.test/availability#branch=${id}`),
    ).toBeNull();
    expect(
      attendanceLink(
        "https://example.test/attendance#branch=https://evil.test",
      ),
    ).toBeNull();
    expect(attendanceLink("not a URL")).toBeNull();
    expect(attendanceLink("https://example.test/attendance")).toBeNull();
  });
  it("only fills fresh clock codes from this origin and active branch", () => {
    const origin = "https://example.test";
    const qr =
      origin + "/attendance#branch=" + id + "&clock=01234567&expires=120";
    expect(clockLink(qr, origin, id, 60000)).toEqual({
      code: "01234567",
      expires: 120000,
    });
    expect(clockLink(qr, origin, id, 120000)).toBeNull();
    expect(clockLink(qr, origin, "other", 60000)).toBeNull();
    expect(clockLink(qr, "https://other.test", id, 60000)).toBeNull();
    expect(
      clockLink(qr.replace("01234567", "123"), origin, id, 60000),
    ).toBeNull();
  });
});
