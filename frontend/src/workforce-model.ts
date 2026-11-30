export type Cargo =
  | "folder"
  | "box"
  | "roster"
  | "tray"
  | "receipt"
  | "checklist";
export type Point = readonly [number, number];
export const stations = [
  {
    id: "drink",
    name: "Quầy nước",
    x: 252,
    y: 220,
    detail:
      "Pha chế nhận phân công, kiểm tra nguyên liệu và bàn giao đồ uống cho phục vụ.",
  },
  {
    id: "food",
    name: "Quầy đồ ăn",
    x: 458,
    y: 200,
    detail:
      "Nhân viên bếp nhận phiếu công việc, chuẩn bị món và phối hợp với phục vụ.",
  },
  {
    id: "warehouse",
    name: "Văn phòng kho & hồ sơ",
    x: 668,
    y: 253,
    detail:
      "Văn phòng nhận phiếu giao nhận, kiểm đếm nguyên liệu và lưu hồ sơ. Nhân viên chuyển hàng kèm chứng từ tới quầy phụ trách.",
  },
  {
    id: "cashier",
    name: "Quầy thanh toán",
    x: 680,
    y: 425,
    detail:
      "Thu ngân nhận ca, kiểm tra thiết bị, xử lý hóa đơn và đối chiếu bàn giao cuối ca trong mô hình.",
  },
  {
    id: "workflow",
    name: "Quy trình của nhân viên",
    x: 320,
    y: 455,
    detail:
      "Theo một nhân viên từ nhận phân công, nhận việc và thực hiện checklist đến báo cáo, bàn giao cuối ca.",
  },
  {
    id: "staff",
    name: "Văn phòng điều phối",
    x: 426,
    y: 350,
    detail:
      "Quản lý đối chiếu lịch, kỹ năng và vị trí; nhân viên nhận bảng phân ca, checklist rồi bàn giao hồ sơ cuối ca.",
  },
] as const;
export const phases = [
  {
    name: "Nhận ca",
    title: "Đúng người, đúng vị trí",
    text: "Quản lý đối chiếu lịch và kỹ năng để phân công. Nhân viên xem vị trí, nhận việc và checklist đầu ca tại văn phòng điều phối.",
    cargo: ["roster", "checklist", "folder", "roster", "checklist", "folder"],
    destination: [
      [280, 325],
      [650, 355],
      [475, 315],
      [630, 455],
      [210, 420],
      [375, 395],
    ],
  },
  {
    name: "Chuẩn bị",
    title: "Nguyên liệu đi cùng phiếu nhận",
    text: "Kho chuyển nguyên liệu tới từng quầy. Nhân viên mang phiếu giao nhận, kiểm tra dụng cụ và hoàn tất checklist chuẩn bị.",
    cargo: ["folder", "box", "checklist", "receipt", "box", "checklist"],
    destination: [
      [280, 325],
      [650, 355],
      [475, 315],
      [635, 452],
      [310, 355],
      [470, 340],
    ],
  },
  {
    name: "Phục vụ",
    title: "Các vị trí cùng một nhịp",
    text: "Nhân viên thực hiện công việc ở quầy được giao, đánh dấu checklist hoàn tất và báo sự cố cho quản lý. Pha chế, bếp, phục vụ và thu ngân phối hợp theo vị trí.",
    cargo: ["tray", "tray", "tray", "receipt", "folder", "checklist"],
    destination: [
      [375, 395],
      [555, 400],
      [520, 385],
      [635, 452],
      [280, 325],
      [650, 355],
    ],
  },
  {
    name: "Bàn giao",
    title: "Khép ca bằng sự rõ ràng",
    text: "Nhân viên chuyển checklist và biên bản bàn giao về bàn điều phối. Thu ngân đối chiếu hóa đơn; quản lý nhận hồ sơ và ghi nhận việc còn lại.",
    cargo: ["checklist", "folder", "roster", "receipt", "folder", "checklist"],
    destination: [
      [390, 460],
      [430, 475],
      [470, 455],
      [620, 455],
      [345, 420],
      [380, 395],
    ],
  },
] as const satisfies readonly {
  name: string;
  title: string;
  text: string;
  cargo: readonly Cargo[];
  destination: readonly Point[];
}[];
