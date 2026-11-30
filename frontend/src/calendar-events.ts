// Fixed Gregorian observances; these labels never grant leave or change pay.
const events: Record<string,string> = {
 "01-01":"Tết Dương lịch", "02-03":"Ngày thành lập Đảng Cộng sản Việt Nam",
 "03-08":"Ngày Quốc tế Phụ nữ", "03-26":"Ngày thành lập Đoàn TNCS Hồ Chí Minh",
 "04-30":"Ngày Giải phóng miền Nam, thống nhất đất nước", "05-01":"Ngày Quốc tế Lao động",
 "05-19":"Ngày sinh Chủ tịch Hồ Chí Minh", "06-01":"Ngày Quốc tế Thiếu nhi",
 "07-27":"Ngày Thương binh – Liệt sĩ", "09-02":"Quốc khánh Việt Nam",
 "10-20":"Ngày Phụ nữ Việt Nam", "11-20":"Ngày Nhà giáo Việt Nam",
 "12-22":"Ngày thành lập Quân đội nhân dân Việt Nam",
};
export function calendarEvent(day: string): string | undefined { return events[day.slice(5,10)]; }
