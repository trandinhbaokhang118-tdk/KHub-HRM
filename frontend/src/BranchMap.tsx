import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./presence.css";

type Props = {
  latitude: string;
  longitude: string;
  radius: number;
  select: (lat: string, lng: string) => void;
  locked: boolean;
  focusPoint?: number;
};
export default function BranchMap({
  latitude,
  longitude,
  radius,
  select,
  locked,
  focusPoint,
}: Props) {
  const previousFocus = useRef(focusPoint);
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pin = useRef<L.Marker | null>(null);
  const circle = useRef<L.Circle | null>(null);
  const [failed, setFailed] = useState(false);
  const [epoch, reset] = useState(0);
  const [center, setCenter] = useState(false);
  const callback = useRef(select);
  useEffect(() => {
    callback.current = select;
  }, [select]);
  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, {
      scrollWheelZoom: false,
      attributionControl: true,
    }).setView([16.05, 108.2], 5);
    map.current = m;
    m.attributionControl.setPrefix(false);
    const layer = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        referrerPolicy: "strict-origin-when-cross-origin",
      },
    );
    layer.on("tileerror", () => setFailed(true)).addTo(m);
    function choose(p: L.LatLng) {
      callback.current(p.lat.toFixed(7), p.wrap().lng.toFixed(7));
    }
    m.on("click", (e) => choose(e.latlng));
    const marker = L.marker([0, 0], {
      draggable: true,
      title: "Kéo để di chuyển điểm chấm công",
      icon: L.divIcon({ className: "geo-pin", iconSize: [22, 22] }),
    });
    marker.on("dragend", () => choose(marker.getLatLng()));
    pin.current = marker;
    circle.current = L.circle([0, 0], {
      radius: 100,
      color: "#0066bf",
      weight: 2,
      fillOpacity: 0.16,
      interactive: false,
    });
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(el.current);
    return () => {
      observer.disconnect();
      m.remove();
      map.current = null;
    };
  }, [epoch]);
  useEffect(() => {
    const m = map.current,
      c = circle.current,
      p = pin.current;
    if (!m || !p || !c) return;
    const lat = Number(latitude),
      lng = Number(longitude);
    if (
      !latitude ||
      !longitude ||
      !(Math.abs(lat) <= 85 && Math.abs(lng) <= 180)
    ) {
      p.remove();
      c.remove();
      setCenter(false);
      return;
    }
    const point = L.latLng(lat, lng);
    const resize = !m.hasLayer(c) || c.getRadius() !== radius;
    c.setLatLng(point).setRadius(radius).addTo(m);
    p.setLatLng(point).addTo(m);
    const refocus = previousFocus.current !== focusPoint;
    previousFocus.current = focusPoint;
    if (resize || refocus)
      m.fitBounds(c.getBounds(), {
        padding: [18, 18],
        maxZoom: 19,
        animate: false,
      });
    else m.panTo(point, { animate: false });
    setCenter(true);
  }, [latitude, longitude, radius, epoch, focusPoint]);
  return (
    <div className="geo-map-box">
      <div
        className="geo-map"
        role="region"
        aria-label="Bản đồ chọn tâm chấm công"
        ref={el}
        style={{ pointerEvents: locked ? "none" : "auto" }}
      />
      <small>
        {center
          ? "Vòng xanh thể hiện bán kính " +
            radius +
            " m. Chạm bản đồ hoặc kéo tâm để đổi vị trí."
          : "Chạm vào bản đồ để đặt tâm hoặc lấy vị trí hiện tại."}
      </small>
      {failed && (
        <div role="status">
          Một số ô bản đồ chưa tải được. Bạn vẫn có thể nhập tọa độ.{" "}
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              reset((n) => n + 1);
            }}
          >
            Tải lại bản đồ
          </button>
        </div>
      )}
    </div>
  );
}
