import { expect, test } from "vitest";
import { parseShortcutPreview } from "./native-wifi";

test("Shortcuts preview preserves SSID and normalizes BSSID without native evidence", () => {
  expect(parseShortcutPreview("Cà phê + A&B\r\n1a-2-03-04-05-f\n")).toEqual({
    ssid: "Cà phê + A&B",
    bssid: "1A:02:03:04:05:0F",
  });
});

test.each([
  "",
  "Office",
  "Office\n",
  "Office\nwrong",
  "Office\n02:00:00:00:00:00",
  "Office\n00:00:00:00:00:00",
  "Office\nFF:FF:FF:FF:FF:FF",
  "Office\n12:34:56:78:AB:CD\nextra",
  "ộ".repeat(11) + "\n12:34:56:78:AB:CD",
])("Reject unusable shortcut result %s", (input) => {
  expect(() => parseShortcutPreview(input)).toThrow();
});
