import { useLayoutEffect, useRef, useState } from "react";
export async function groupAvatar(form: FormData, size = 128) {
  const file = form.get("avatar");
  if (!(file instanceof File) || !file.size) return undefined;
  if (
    file.size > 2_000_000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  ) {
    throw new Error("Chọn ảnh JPG, PNG hoặc WebP tối đa 2 MB.");
  }
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  }).catch(() => {
    throw new Error("Không đọc được ảnh.");
  });
  try {
    const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Không xử lý được ảnh.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.84);
  } finally {
    bitmap.close();
  }
}

export function useChatRoom(
  id: string | undefined,
  page: number,
  last: string | undefined,
  changePage: (n: number) => void,
) {
  const container = useRef<HTMLDivElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const [away, setAway] = useState(false);
  function onScroll() {
    const el = feed.current;
    if (!el) return;
    pinned.current = el.scrollHeight - el.clientHeight - el.scrollTop < 32;
    setAway(!pinned.current);
  }
  function jump() {
    pinned.current = true;
    setAway(false);
    changePage(1);
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }
  useLayoutEffect(() => {
    const root = container.current,
      el = feed.current;
    if (!id || !root || !el) return;
    const viewport = window.visualViewport;
    const size = () => {
      const available =
        (viewport?.height ?? window.innerHeight) +
        (viewport?.offsetTop ?? 0) -
        root.getBoundingClientRect().top;
      root.style.setProperty("--room-height", Math.floor(available) + "px");
    };
    size();
    const frame = requestAnimationFrame(size);
    const observer = new ResizeObserver(() => {
      if (pinned.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    window.addEventListener("resize", size);
    viewport?.addEventListener("resize", size);
    viewport?.addEventListener("scroll", size);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      root.style.removeProperty("--room-height");
      window.removeEventListener("resize", size);
      viewport?.removeEventListener("resize", size);
      viewport?.removeEventListener("scroll", size);
    };
  }, [id]);
  useLayoutEffect(() => {
    pinned.current = true;
    setAway(false);
  }, [id, page]);
  useLayoutEffect(() => {
    const el = feed.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [last, id, page]);
  return { container, feed, onScroll, jump, showJump: away || page > 1 };
}
