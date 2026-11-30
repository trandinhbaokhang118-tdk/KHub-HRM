import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Building2, CalendarDays, Check, ChevronDown, ClipboardCheck, Clock3, ShieldCheck, UsersRound, WalletCards } from "lucide-react";

const features = [
  { icon: Building2, tag: "ĐỘI NGŨ & CƠ SỞ", title: "Một nơi cho cả đội ngũ", text: "Quản lý nhân viên theo từng cơ sở, từ quán nhỏ đến nhiều điểm kinh doanh.", items: ["Hồ sơ, kỹ năng và trạng thái nhân viên", "Chọn cơ sở trong phạm vi được cấp quyền", "Mời nhân viên và phân quyền quản lý"] },
  { icon: CalendarDays, tag: "LỊCH LÀM VIỆC", title: "Đúng người, đúng ca", text: "Kết nối giờ rảnh, nhu cầu từng vị trí và lịch làm việc trong tuần.", items: ["Nhân viên đăng ký rảnh và nguyện vọng", "Phân công thủ công hoặc tối ưu lịch", "Kiểm tra xung đột trước khi công bố"] },
  { icon: Clock3, tag: "CÔNG THỰC TẾ", title: "Rõ ràng từng giờ làm", text: "Đối chiếu yêu cầu điều chỉnh công trước khi đưa vào kỳ lương.", items: ["Gửi yêu cầu và lý do điều chỉnh", "Theo dõi chờ duyệt, đã duyệt, từ chối", "Tách công đã duyệt khỏi giờ phân ca"], note: "Chấm công bằng camera, vị trí và thiết bị đang được hoàn thiện." },
  { icon: ClipboardCheck, tag: "GIAO VIỆC", title: "Vào ca là biết việc", text: "Từ chuẩn bị mở quán đến kiểm tra cuối ngày, công việc có người phụ trách rõ ràng.", items: ["Giao checklist kèm hạn hoàn thành", "Nhân viên đánh dấu và gửi kiểm tra", "Quản lý duyệt hoặc yêu cầu làm lại"] },
  { icon: WalletCards, tag: "LƯƠNG CƠ BẢN", title: "Chốt lương có căn cứ", text: "Tổng hợp lương theo giờ từ công thực đã duyệt và đơn giá có ngày hiệu lực.", items: ["Lập nháp, đối chiếu rồi chốt kỳ tháng", "Nhân viên xem phiếu lương của mình", "Ghi nhận và đối soát khoản đã trả"], note: "Ghi nhận thanh toán không thực hiện chuyển khoản. Các chính sách lương nâng cao đang được bổ sung." },
  { icon: UsersRound, tag: "NGHỈ PHÉP & ĐỔI CA", title: "Thay đổi vẫn có người duyệt", text: "Xử lý yêu cầu phát sinh trong cùng quy trình, giữ đội ngũ nắm được lịch mới.", items: ["Theo dõi yêu cầu nghỉ và đổi ca", "Kiểm tra điều kiện trước khi phê duyệt", "Ghi nhận sự cố và giải trình riêng"] },
];

const steps = [
  ["Thiết lập đội ngũ", "Chủ cơ sở", "Tạo cơ sở, thêm nhân viên, kỹ năng và gửi mã mời tham gia."],
  ["Đăng ký giờ rảnh", "Nhân viên", "Chọn khoảng thời gian có thể làm và gửi nguyện vọng trước hạn."],
  ["Xếp và công bố lịch", "Quản lý cơ sở", "Tạo ca, phân công, kiểm tra điều kiện rồi công bố lịch cho đội ngũ."],
  ["Thực hiện công việc", "Nhân viên & quản lý", "Xem ca, hoàn tất checklist; yêu cầu nghỉ hoặc đổi ca khi cần."],
  ["Đối chiếu và duyệt công", "Người có quyền duyệt", "Kiểm tra yêu cầu điều chỉnh và xác nhận thời gian làm thực tế."],
  ["Kiểm tra, chốt kỳ lương", "Chủ cơ sở", "Lập lương từ công đã duyệt, chốt kỳ và ghi nhận tiền đã trả."],
];

const questions = [
  ["KHub phù hợp với mô hình nào?", "KHub tập trung quản lý nhân sự cho quán cà phê, trà sữa, nhà hàng, tiệm bánh và mô hình nhiều cơ sở. Phạm vi hiện tại là nhân sự và vận hành ca; chưa bao gồm bán hàng POS, đặt món hay quản lý kho."],
  ["Nhân viên và chủ cơ sở bắt đầu thế nào?", "Nhân viên đăng ký bằng mã mời được cấp. Chủ cơ sở đăng ký bằng email và mật khẩu để tạo doanh nghiệp riêng, không cần mã mời; mã kích hoạt do quản trị viên cấp vẫn được hỗ trợ. Nếu đã có tài khoản, chọn Đăng nhập để vào không gian làm việc theo quyền của mình."],
  ["Có hỗ trợ ca qua đêm và đổi ca không?", "Hệ thống xử lý thời gian bắt đầu và kết thúc theo ngày, kể cả ca qua đêm. Nhân viên gửi yêu cầu đổi ca; người có quyền duyệt cần kiểm tra điều kiện trước khi áp dụng thay đổi."],
  ["Giờ trên lịch có tự trở thành giờ tính lương không?", "Không. Giờ được phân công và công thực tế được duyệt là hai dữ liệu riêng. Lương cơ bản lấy từ công đã duyệt và đơn giá có hiệu lực, sau đó chủ cơ sở kiểm tra và chốt kỳ."],
  ["KHub đã có chấm công khuôn mặt và tự chuyển lương chưa?", "Tích hợp camera, vị trí và thiết bị đang được hoàn thiện, chưa nghiệm thu production. Phần thanh toán hiện ghi nhận khoản đã trả để đối soát, không tự chuyển tiền qua ngân hàng."],
  ["Có thể quản lý nhiều cơ sở và phân quyền không?", "Chủ cơ sở quản lý các cơ sở thuộc quyền của mình và có thể cấp quyền quản lý tại từng cơ sở. Nhân viên xem công việc trong phạm vi được phép; quyền lương và dữ liệu riêng được kiểm tra riêng."],
];

function WorkflowPreview() {
  return (
    <figure className="hrm-preview" aria-label="Minh họa các bước xử lý một ca làm, không phải dữ liệu vận hành">
      <div className="hrm-preview-top"><span><span className="hrm-dot" /> KHUB WORKSPACE</span><span>Vận hành theo ca</span></div>
      <div className="hrm-preview-body">
        <div className="hrm-preview-heading"><div><p>MỘT NGÀY Ở QUÁN</p><h2>Sẵn sàng cho ca mới.</h2></div><CalendarDays size={28} aria-hidden="true" /></div>
        <div className="hrm-shift"><span className="hrm-shift-icon"><Clock3 size={22} aria-hidden="true" /></span><div><strong>Ca sáng · 07:00 – 12:00</strong><span>Pha chế · Phục vụ · Thu ngân</span></div></div>
        <div className="hrm-preview-row"><span><CalendarDays size={18} aria-hidden="true" /> Lịch làm việc</span><b>Kiểm tra → Công bố</b></div>
        <div className="hrm-preview-row"><span><ClipboardCheck size={18} aria-hidden="true" /> Checklist mở quán</span><b>Thực hiện → Duyệt</b></div>
        <div className="hrm-preview-row"><span><Clock3 size={18} aria-hidden="true" /> Công thực tế</span><b>Đối chiếu → Duyệt</b></div>
        <div className="hrm-preview-summary"><ShieldCheck size={21} aria-hidden="true" /><p><strong>Mỗi bước đều rõ trách nhiệm</strong><span>Nhân viên thực hiện. Người có quyền kiểm tra.</span></p></div>
      </div>
      <figcaption>Minh họa quy trình · Không phải dữ liệu vận hành</figcaption>
    </figure>
  );
}

export function LandingProduct() {
  return (
    <div className="hrm-landing">
      <section className="hrm-hero public-container" aria-labelledby="hrm-title">
        <div className="hrm-hero-copy">
          <p className="hrm-kicker"><span /> KHUB · NHÂN SỰ CHO F&B</p>
          <h1 id="hrm-title">Quản lý nhân sự gọn hơn.<br /><span>Vận hành quán nhịp nhàng hơn.</span></h1>
          <p className="hrm-lead">Từ xếp ca, giao việc đến duyệt công và chốt lương cơ bản. KHub giúp chủ cơ sở và nhân viên theo dõi công việc rõ ràng trong cùng một không gian.</p>
          <div className="public-actions"><Link className="public-button public-button-primary" to="/login">Đăng nhập KHub <ArrowUpRight size={18} aria-hidden="true" /></Link><a className="hrm-secondary" href="#quy-trinh">Khám phá quy trình <ArrowRight size={18} aria-hidden="true" /></a></div>
          <p className="hrm-invitation">Có mã mời? <Link to="/register">Đăng ký nhân viên</Link></p>
          <div className="hrm-hero-benefits"><span><Check size={16} aria-hidden="true" /> Nhiều cơ sở</span><span><Check size={16} aria-hidden="true" /> Phân quyền rõ ràng</span><span><Check size={16} aria-hidden="true" /> Dùng trên trình duyệt</span></div>
        </div>
        <WorkflowPreview />
      </section>

      <div className="hrm-models"><div className="public-container"><span>CHO NHỊP LÀM VIỆC CỦA</span><p>Quán cà phê <i /> Trà sữa <i /> Nhà hàng <i /> Tiệm bánh <i /> Chuỗi cửa hàng</p></div></div>

      <section id="tinh-nang" className="hrm-section public-container" aria-labelledby="hrm-features-title">
        <div className="hrm-section-head"><p className="hrm-kicker">TỪ CON NGƯỜI ĐẾN CÔNG VIỆC</p><h2 id="hrm-features-title">Mỗi việc một chỗ rõ ràng.<br />Cả đội ngũ cùng một nhịp.</h2><p>Những nhóm chức năng thiết yếu cho người quản lý và nhân viên trong ngày làm việc.</p></div>
        <div className="hrm-feature-grid">{features.map(({icon: Icon, tag, title, text, items, note}) => <article className="hrm-feature" key={tag}><div className="hrm-feature-label"><span><Icon size={23} aria-hidden="true" /></span><p>{tag}</p></div><h3>{title}</h3><p>{text}</p><ul>{items.map(item => <li key={item}><Check size={16} aria-hidden="true" /><span>{item}</span></li>)}</ul>{note && <p className="hrm-feature-note">{note}</p>}</article>)}</div>
      </section>

      <section id="quy-trinh" className="hrm-workflow-band" aria-labelledby="hrm-workflow-title"><div className="public-container hrm-section">
        <div className="hrm-section-head"><p className="hrm-kicker">QUY TRÌNH VẬN HÀNH F&B</p><h2 id="hrm-workflow-title">Từ ca đầu tiên<br />đến kỳ lương cuối tháng.</h2><p>Biết ai làm, làm gì và bước nào cần duyệt. Mọi thay đổi lịch đều cần kiểm tra lại điều kiện.</p></div>
        <ol className="hrm-steps">{steps.map(([title, actor, text], index) => <li key={title}><span className="hrm-step-number">{String(index + 1).padStart(2, "0")}</span><div><small>{actor}</small><h3>{title}</h3><p>{text}</p></div></li>)}</ol>
        <div className="hrm-workflow-note"><ShieldCheck size={22} aria-hidden="true" /><p><strong>Giờ phân ca không phải giờ tính lương.</strong> Chỉ công thực tế đã được duyệt mới dùng để lập lương cơ bản. Sự cố và giải trình được theo dõi riêng.</p></div>
      </div></section>

      <section className="hrm-section public-container hrm-roles" aria-labelledby="hrm-roles-title"><div><p className="hrm-kicker">ĐÚNG VAI TRÒ · ĐÚNG THÔNG TIN</p><h2 id="hrm-roles-title">Chủ quán dễ theo dõi.<br />Nhân viên dễ thực hiện.</h2><p>Mỗi người có một lối vào phù hợp, cùng làm việc trên thông tin trong phạm vi được cấp quyền.</p><Link className="hrm-secondary" to="/help">Xem hướng dẫn sử dụng <ArrowRight size={18} aria-hidden="true" /></Link></div><div className="hrm-role-list"><article><Building2 aria-hidden="true" /><div><h3>Chủ cơ sở & quản lý</h3><p>Chọn cơ sở, quản lý đội ngũ, xếp lịch và duyệt công việc theo quyền. Chủ cơ sở kiểm tra và chốt kỳ lương.</p></div></article><article><UsersRound aria-hidden="true" /><div><h3>Nhân viên</h3><p>Đăng ký rảnh, xem lịch đã công bố, thực hiện checklist và theo dõi yêu cầu, công, phiếu lương cá nhân.</p></div></article></div></section>

      <section id="hoi-dap" className="hrm-section public-container hrm-faq" aria-labelledby="hrm-faq-title"><div><p className="hrm-kicker">GIẢI ĐÁP TRƯỚC KHI BẮT ĐẦU</p><h2 id="hrm-faq-title">Bạn muốn biết thêm?</h2><p>Những điều cần biết về tài khoản, quy trình và phạm vi hiện tại của KHub.</p></div><div>{questions.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={19} aria-hidden="true" /></summary><p>{answer}</p></details>)}</div></section>

      <section className="hrm-start public-container" aria-labelledby="hrm-start-title"><div><p className="hrm-kicker">BẮT ĐẦU CÙNG KHUB</p><h2 id="hrm-start-title">Một đội ngũ rõ việc.<br />Một ngày vận hành nhẹ hơn.</h2><p>Đã có tài khoản? Đăng nhập để tiếp tục công việc của bạn.</p></div><div className="hrm-start-actions"><Link className="public-button public-button-primary" to="/login">Vào không gian làm việc <ArrowUpRight size={18} aria-hidden="true" /></Link><Link to="/activate-owner">Kích hoạt tài khoản chủ cơ sở <ArrowRight size={16} aria-hidden="true" /></Link><Link to="/contact">Trao đổi nhu cầu triển khai <ArrowRight size={16} aria-hidden="true" /></Link></div></section>
    </div>
  );
}
