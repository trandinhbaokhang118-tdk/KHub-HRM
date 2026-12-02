export const SECTION_IDS = [
  "hero",
  "models",
  "strategy",
  "workflow",
  "features",
  "roles",
  "faq",
  "start",
] as const;
export type SectionId = (typeof SECTION_IDS)[number];
export const SECTION_LABELS: Record<SectionId, string> = {
  hero: "Banner đầu trang",
  models: "Mô hình kinh doanh",
  strategy: "Chiến lược nhân sự",
  workflow: "Quy trình vận hành",
  features: "Tính năng",
  roles: "Vai trò",
  faq: "Hỏi đáp",
  start: "Lời mời bắt đầu",
};
export type Homepage = {
  title: string;
  subtitle: string;
  accent: "blue" | "teal" | "violet" | "coral";
  background_color: string;
  banner_color: string;
  text_color: string;
  font: "system" | "sans" | "serif";
  heading_size: number;
  body_size: number;
  banner_title: string;
  banner_caption: string;
  section_order: SectionId[];
  hidden_sections: SectionId[];
  section_titles: Partial<Record<SectionId, string>>;
};
export const DEFAULT_HOMEPAGE: Homepage = {
  title: "Quản lý nhân sự gọn hơn. Vận hành quán nhịp nhàng hơn.",
  subtitle:
    "Từ xếp ca, giao việc đến duyệt công và chốt lương cơ bản. KHub giúp chủ cơ sở và nhân viên theo dõi công việc rõ ràng trong cùng một không gian.",
  accent: "coral",
  background_color: "#ffffff",
  banner_color: "#244e43",
  text_color: "#30363b",
  font: "system",
  heading_size: 49,
  body_size: 16,
  banner_title: "Một đội ngũ. Cùng một nhịp.",
  banner_caption: "CON NGƯỜI LÀ ĐIỂM BẮT ĐẦU",
  section_order: [...SECTION_IDS],
  hidden_sections: [],
  section_titles: {},
};
export function normalizeHomepage(value?: Partial<Homepage> | null): Homepage {
  const merged = { ...DEFAULT_HOMEPAGE, ...value };
  return {
    ...merged,
    section_order:
      merged.section_order?.length === SECTION_IDS.length &&
      new Set(merged.section_order).size === SECTION_IDS.length &&
      merged.section_order.every((x) => SECTION_IDS.includes(x))
        ? [...merged.section_order]
        : [...SECTION_IDS],
    hidden_sections: (merged.hidden_sections || []).filter(
      (x) => x !== "hero" && SECTION_IDS.includes(x),
    ),
  };
}
export const HOMEPAGE_ACCENTS = {
  blue: "#2563eb",
  teal: "#0f766e",
  violet: "#7c3aed",
  coral: "#b63d1c",
};
