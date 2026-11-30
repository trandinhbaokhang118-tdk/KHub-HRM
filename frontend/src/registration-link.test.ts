import { describe, expect, it } from "vitest";
import { registrationLink } from "./registration-link";

describe("registration QR navigation", () => {
  const branch = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
  const period = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
  it("retains only a valid branch and period on the registration route", () => {
    expect(registrationLink(`http://localhost:5173/availability#branch=${branch}&period=${period}`)).toEqual({ branchId: branch, periodId: period });
  });
  it("rejects missing or malformed IDs and other routes", () => {
    for (const value of [`http://localhost:5173/availability#branch=${branch}`, `http://localhost:5173/availability#branch=owner&period=${period}`, `http://localhost:5173/#branch=${branch}&period=${period}`, "invalid"]) expect(registrationLink(value)).toBeNull();
  });
});
