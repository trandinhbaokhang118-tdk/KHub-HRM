export function chatPhoto(source: HTMLVideoElement | ImageBitmap) {
  const w =
    source instanceof HTMLVideoElement ? source.videoWidth : source.width;
  const h =
    source instanceof HTMLVideoElement ? source.videoHeight : source.height;
  const canvas = document.createElement("canvas");
  if (!w || !h) throw new Error("Ảnh chưa sẵn sàng.");
  for (const edge of [1600, 1200, 900]) {
    const scale = Math.min(1, edge / Math.max(w, h));
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) break;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", 0.82);
    if (data.length < 933300) return data;
  }
  throw new Error("Không thể thu nhỏ ảnh xuống 700 KB. Hãy chọn ảnh khác.");
}
