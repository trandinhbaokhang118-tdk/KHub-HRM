import { afterEach, expect, it, vi } from "vitest";
import { freshLocation } from "./attendance-location";

afterEach(() => {
  vi.useRealTimers();
});

function fix(accuracy: number, age = 0) {
  return {
    latitude: 10,
    longitude: 106,
    accuracy,
    timestamp: new Date(Date.now() - age).toISOString(),
  };
}

it("retries old and coarse fixes, returning the original accurate reading", async () => {
  vi.useFakeTimers();
  const good = fix(30);
  const read = vi
    .fn()
    .mockResolvedValueOnce(fix(5, 65000))
    .mockResolvedValueOnce(fix(90))
    .mockResolvedValueOnce(good);
  const result = freshLocation(read, 30, vi.fn(), new AbortController().signal);
  await vi.advanceTimersByTimeAsync(2500);
  expect(await result).toBe(good);
  expect(read).toHaveBeenCalledTimes(3);
});

it("reports the measured error and limit instead of accepting a coarse fix", async () => {
  vi.useFakeTimers();
  const result = freshLocation(
    async () => fix(151),
    30,
    vi.fn(),
    new AbortController().signal,
  );
  const failure = expect(result).rejects.toThrow("±151 m, tối đa 30 m");
  await vi.advanceTimersByTimeAsync(18000);
  await failure;
});

it("discards results after the attendance sheet is closed", async () => {
  const controller = new AbortController();
  const result = freshLocation(
    async () => fix(10),
    30,
    vi.fn(),
    controller.signal,
  );
  controller.abort();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
});
