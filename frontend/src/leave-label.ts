export const leaveTypeNames = ["Nghỉ ngày thường", "Nghỉ lễ", "Nghỉ thai sản"] as const;
export const leaveTypeLabel = (name: string) =>
  /nghỉ phép năm|nghỉ năm|nghỉ thay kỳ/i.test(name) ? "Nghỉ ngày thường" : name;
