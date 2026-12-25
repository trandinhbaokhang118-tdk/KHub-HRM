export type Reading = {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
};

// Request another fix even on desktop browsers that only emit watchPosition
// updates when the device moves. Never rewrite the measurement time or accuracy.
export async function freshLocation(
  read: (timeout: number) => Promise<Reading>,
  limit: number,
  progress: (message: string) => void,
  signal: AbortSignal,
) {
  const deadline = performance.now() + 16000;
  let failure = "Chưa lấy được vị trí. Kiểm tra quyền vị trí và thử lại.";
  progress("Đang lấy vị trí chính xác…");
  for (;;) {
    signal.throwIfAborted();
    const remaining = deadline - performance.now();
    if (remaining < 500) throw new Error(failure);
    const fix = await read(Math.ceil(remaining));
    signal.throwIfAborted();
    const age = Date.now() - Date.parse(fix.timestamp);
    if (!(age >= -5000 && age <= 55000)) {
      failure =
        "Thời gian đo vị trí không hợp lệ. Bật ngày giờ tự động và thử lại.";
      progress("Đang lấy lại vị trí mới…");
    } else if (fix.accuracy > limit) {
      const detail = `Sai số vị trí ±${Math.ceil(fix.accuracy)} m, tối đa ${limit} m.`;
      failure =
        detail +
        " Bật vị trí chính xác hoặc thử trên điện thoại. Chưa ghi nhận công.";
      progress(detail + " Đang đo lại…");
    } else {
      return fix;
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }
}
