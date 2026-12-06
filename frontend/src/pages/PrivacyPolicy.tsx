import { PublicShell } from "./Public";
import { PRIVACY_VERSION } from "../privacy";
import "../privacy.css";
const sections = [
  ["responsibility", "Đơn vị và phạm vi"],
  ["data", "Dữ liệu và mục đích"],
  ["consent", "Xác nhận và lựa chọn"],
  ["sharing", "Bên nhận và nhà cung cấp"],
  ["retention", "Lưu trữ, xóa và bảo vệ"],
  ["rights", "Quyền và yêu cầu của bạn"],
  ["internal", "Quy tắc sử dụng KHub"],
  ["law", "Căn cứ và cập nhật"],
];
export function PrivacyPolicyPage() {
  return (
    <PublicShell page="privacy">
      <PrivacyPolicyContent />
    </PublicShell>
  );
}
export function PrivacyPolicyContent() {
  return (
    <article className="privacy-policy">
      <p>KHub · Quyền riêng tư</p>
      <h1>Chính sách bảo mật</h1>
      <p>
        Phiên bản {PRIVACY_VERSION} · Cập nhật ngày 05/12/2026 · Áp dụng cho
        giao diện web và ứng dụng KHub.
      </p>
      <div className="privacy-status">
        <strong>
          Tên đơn vị dự kiến: Công ty TNHH Công nghệ và Giải pháp KHub.
        </strong>
        <p>
          Tên trên do dự án đề xuất cho nhận diện, chưa xác minh đăng ký pháp
          nhân. Đây là nội dung để bạn xem trước cách KHub xử lý dữ liệu. Tên
          pháp lý, địa chỉ và email đầu mối bảo vệ dữ liệu của đơn vị vận hành
          chưa được xác nhận trong hồ sơ dự án. Bản này chưa thay thế thông báo
          xử lý dữ liệu hoặc quy chế nội bộ được đơn vị sử dụng lao động phê
          duyệt. Không cung cấp giấy tờ, dữ liệu ngân hàng hoặc sinh trắc học
          nếu bạn chưa biết rõ bên chịu trách nhiệm và mục đích.
        </p>
      </div>
      <nav aria-label="Mục lục chính sách bảo mật">
        {sections.map(([id, title]) => (
          <a key={id} href={`#${id}`}>
            {title}
          </a>
        ))}
      </nav>
      <section id="responsibility">
        <h2>1. Đơn vị và phạm vi</h2>
        <p>
          KHub là sản phẩm quản lý nhân viên cho cơ sở kinh doanh đồ ăn, thức
          uống trong dự án khóa luận. Cơ sở sử dụng KHub quyết định việc nhập,
          phân quyền và sử dụng hồ sơ nhân viên cho hoạt động của mình. Trách
          nhiệm cụ thể giữa đơn vị vận hành nền tảng, cơ sở sử dụng lao động và
          nhà cung cấp phải được xác định trong thỏa thuận triển khai; không mặc
          định mọi bên có quyền xem mọi dữ liệu.
        </p>
        <p>
          Chính sách này mô tả chức năng đang có trong mã nguồn. Việc một tính
          năng đã được phát triển không đồng nghĩa dịch vụ bên ngoài, lưu trữ
          thực tế hoặc mọi yêu cầu pháp lý đã được nghiệm thu.
        </p>
      </section>
      <section id="data">
        <h2>2. Dữ liệu và mục đích</h2>
        <div className="privacy-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Nhóm dữ liệu</th>
                <th>Mục đích gắn với chức năng</th>
                <th>Lưu ý</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Tài khoản, email, thông tin xác thực và phiên</td>
                <td>
                  Đăng ký, đăng nhập, kiểm tra quyền, chống lạm dụng và khôi
                  phục truy cập.
                </td>
                <td>
                  Không gửi mật khẩu hoặc mã OTP qua biểu mẫu liên hệ; không
                  chia sẻ với người khác.
                </td>
              </tr>
              <tr>
                <td>
                  Email người nhận, mã xác thực, lời mời và trạng thái thư
                </td>
                <td>
                  Gửi thông báo dịch vụ do bạn yêu cầu hoặc người quản lý có
                  thẩm quyền khởi tạo.
                </td>
                <td>
                  Xác nhận gửi thư không đồng nghĩa đăng ký quảng cáo; không
                  dùng danh sách nhân viên để gửi thư ngoài mục đích đã thông
                  báo.
                </td>
              </tr>
              <tr>
                <td>Hồ sơ nhân viên, liên hệ, ngày sinh, bộ phận, chức vụ</td>
                <td>
                  Quản lý hồ sơ và hoạt động nhân sự trong phạm vi được cấp
                  quyền.
                </td>
                <td>
                  Chỉ nhập thông tin cần thiết, chính xác, có căn cứ; không nhập
                  hồ sơ của người khác khi chưa có thẩm quyền.
                </td>
              </tr>
              <tr>
                <td>
                  Lịch, đăng ký ca, chấm công đã duyệt, lương, hợp đồng và giấy
                  tờ
                </td>
                <td>
                  Thực hiện nghiệp vụ tương ứng theo cấu hình và căn cứ của cơ
                  sở.
                </td>
                <td>
                  Phân quyền theo vai trò, chi nhánh và đối tượng. Giờ được phân
                  công khác giờ công thực tế được duyệt.
                </td>
              </tr>
              <tr>
                <td>
                  Wi-Fi, thiết bị, vị trí hoặc khuôn mặt khi tính năng đó được
                  bật
                </td>
                <td>Xác minh chấm công theo chính sách đã thông báo riêng.</td>
                <td>
                  Không được coi xác nhận chính sách tài khoản là chấp thuận xử
                  lý sinh trắc học hoặc theo dõi vị trí cho mọi mục đích.
                </td>
              </tr>
              <tr>
                <td>Nhật ký nghiệp vụ, lỗi kỹ thuật và xác nhận chính sách</td>
                <td>
                  Điều tra sự cố, kiểm soát truy cập và xác định phiên bản thông
                  báo đã được xác nhận.
                </td>
                <td>
                  Biên nhận chính sách hiện ghi thời điểm, phiên bản và nhóm
                  thao tác; không ghi mật khẩu, OTP, nội dung email hoặc giấy tờ
                  trong biên nhận.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section id="consent">
        <h2>3. Xác nhận và lựa chọn</h2>
        <p>
          Checkbox mặc định chưa được chọn. Bạn có thể đọc chính sách trong tab
          mới trước khi quyết định tiếp tục. Khi đăng ký hoặc tiếp tục với
          Google có thể tạo tài khoản, xác nhận chỉ gắn với việc xử lý cần thiết
          cho tài khoản. Trước thao tác gửi email, xác nhận áp dụng cho thư dịch
          vụ và người nhận của thao tác đó.
        </p>
        <p>
          Xác nhận đã đọc chính sách không thay thế căn cứ xử lý hợp pháp cho
          toàn bộ hoạt động nhân sự. Không gộp quảng cáo, chia sẻ ngoài mục đích
          hoặc xử lý khuôn mặt vào điều kiện sử dụng tài khoản. Nếu một chức
          năng tùy chọn cần sự đồng ý riêng, đơn vị triển khai phải nêu rõ mục
          đích, dữ liệu, bên xử lý và cách rút lại trước khi thu thập.
        </p>
        <p>
          Bạn có thể không chọn checkbox và dừng thao tác. Việc mở liên kết, im
          lặng hoặc tiếp tục cuộn trang không được giao diện ghi nhận là đồng ý.
          Thư được chủ cơ sở gửi tới người khác phải có căn cứ và thông báo phù
          hợp; checkbox của người gửi không thay cho quyền lựa chọn của người
          nhận.
        </p>
      </section>
      <section id="sharing">
        <h2>4. Bên nhận và nhà cung cấp</h2>
        <p>
          Dữ liệu có thể được xử lý bởi người được phân quyền trong cơ sở và các
          nhà cung cấp thực sự được cấu hình: máy chủ, email SMTP, Google đăng
          nhập, SePay thanh toán, dịch vụ AI hoặc dịch vụ xác minh khuôn mặt.
          Danh sách này mô tả khả năng tích hợp, không khẳng định tất cả dịch vụ
          đều đang bật.
        </p>
        <p>
          Google đăng nhập dùng thông tin danh tính đã được Google xác minh.
          Thanh toán thẻ được thực hiện tại trang của nhà cung cấp; KHub không
          yêu cầu bạn nhập số thẻ/CVV trong hồ sơ nhân viên. Với AI, chỉ sử dụng
          dữ liệu tối thiểu của chức năng được phép; không đưa secret, giấy tờ
          hoặc dữ liệu không cần thiết vào câu hỏi.
        </p>
        <p>
          Vị trí lưu trữ, khu vực xử lý, các bên nhận cụ thể và việc chuyển dữ
          liệu ra nước ngoài phải được đơn vị vận hành xác nhận theo cấu hình
          thực tế và thực hiện nghĩa vụ pháp luật tương ứng. Không suy ra dữ
          liệu luôn ở Việt Nam hoặc không chuyển ra nước ngoài từ tên miền KHub.
        </p>
      </section>
      <section id="retention">
        <h2>5. Lưu trữ, xóa và bảo vệ</h2>
        <p>
          Hồ sơ, nhật ký, thư và bản sao lưu có yêu cầu lưu giữ khác nhau. Không
          áp dụng một thời hạn chung cho mọi dữ liệu. Đơn vị vận hành cần công
          bố lịch lưu giữ và tiêu chí xóa theo từng nhóm, căn cứ lao động, hợp
          đồng, kế toán và nghĩa vụ pháp luật có liên quan.
        </p>
        <p>
          Ngừng sử dụng tài khoản hoặc lưu trữ nhân viên trong phần mềm hiện giữ
          một số liên kết lịch sử; thao tác đó chưa phải xóa toàn bộ dữ liệu cá
          nhân. Khi hết mục đích, nghỉ việc hoặc có yêu cầu xóa, cần xem xét
          từng nhóm dữ liệu và ngoại lệ pháp luật/thỏa thuận, bao gồm cả bản sao
          lưu. Không hứa xóa tức thời những tài liệu còn nghĩa vụ lưu giữ.
        </p>
        <p>
          KHub có kiểm tra quyền ở backend, kiểm tra phiên bản cập nhật và bảo
          vệ tệp theo đối tượng. Các cơ chế kỹ thuật không bảo đảm an toàn tuyệt
          đối. Không công khai ảnh giấy tờ, không chia sẻ tài khoản và không đưa
          secret vào tin nhắn, log hoặc công cụ AI. Khi phát hiện sự cố, liên hệ
          người quản lý và đầu mối vận hành để xử lý theo trách nhiệm, thời hạn
          pháp luật áp dụng.
        </p>
      </section>
      <section id="rights">
        <h2>6. Quyền và yêu cầu của bạn</h2>
        <p>
          Bạn có thể yêu cầu được biết về xử lý dữ liệu, xem/sửa thông tin, rút
          lại sự đồng ý trong trường hợp xử lý dựa trên sự đồng ý, yêu cầu cung
          cấp, xóa, hạn chế hoặc phản đối xử lý và sử dụng các cơ chế khiếu nại,
          bảo vệ quyền theo pháp luật. Một số yêu cầu có thể cần xác minh danh
          tính hoặc được giới hạn bởi nghĩa vụ lưu giữ hợp pháp.
        </p>
        <p>
          Đối với hồ sơ lao động, trước hết liên hệ người phụ trách nhân sự/chủ
          cơ sở của bạn. Email và địa chỉ đầu mối bảo vệ dữ liệu KHub đang chờ
          đơn vị vận hành xác nhận; không có địa chỉ email được tự tạo trong
          chính sách này. Trang <a href="/contact">Liên hệ</a> hiện chỉ hỗ trợ
          chuẩn bị/sao chép yêu cầu, chưa bảo đảm gửi trực tiếp đến KHub. Không
          gửi giấy tờ xác minh qua kênh chưa được xác nhận.
        </p>
      </section>
      <section id="internal">
        <h2>7. Quy tắc sử dụng trong KHub</h2>
        <ul>
          <li>
            Chỉ truy cập dữ liệu trong vai trò, cơ sở và đối tượng được cấp
            quyền; chức vụ trong hồ sơ không tự cấp quyền quản trị.
          </li>
          <li>
            Chỉ nhập và gửi hồ sơ/email khi có thẩm quyền, mục đích rõ ràng và
            thông báo phù hợp cho chủ thể dữ liệu.
          </li>
          <li>
            Không chia sẻ mật khẩu, mã xác thực, khóa API hoặc ảnh giấy tờ ra
            ngoài luồng được phép.
          </li>
          <li>
            Không dùng dữ liệu nhân viên cho quảng cáo, thử nghiệm AI hoặc mục
            đích mới chưa có căn cứ.
          </li>
          <li>
            Giữ nhật ký nghiệp vụ và đối chiếu khi sửa; không sửa/xóa lịch sử để
            che giấu hành vi truy cập hoặc thay đổi trái phép.
          </li>
        </ul>
        <p>
          Các điểm trên phản ánh nguyên tắc thiết kế và sử dụng trong tài liệu
          dự án KHub. Chưa tìm thấy quyết định ban hành quy chế bảo mật doanh
          nghiệp có tên pháp lý, người phê duyệt và ngày hiệu lực; vì vậy không
          giới thiệu bản này là nội quy công ty đã được ban hành.
        </p>
      </section>
      <section id="law">
        <h2>8. Căn cứ và cập nhật</h2>
        <p>
          Nội dung được đối chiếu ngày 05/12/2026 với{" "}
          <a
            href="https://chinhphu.vn/?docid=214590&pageid=27160"
            target="_blank"
            rel="noopener noreferrer"
          >
            Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15
          </a>{" "}
          (hiệu lực 01/01/2026) và{" "}
          <a
            href="https://vanban.chinhphu.vn/?docid=216387&pageid=27160"
            target="_blank"
            rel="noopener noreferrer"
          >
            Nghị định 356/2025/NĐ-CP
          </a>
          . Xem thêm hướng dẫn chính thức về{" "}
          <a
            href="https://xaydungchinhsach.chinhphu.vn/doanh-nghiep-phai-xoa-du-lieu-ca-nhan-nguoi-lao-dong-khi-cham-dut-hop-dong-119250728094419409.htm"
            target="_blank"
            rel="noopener noreferrer"
          >
            dữ liệu trong tuyển dụng và sử dụng lao động
          </a>
          .
        </p>
        <p>
          Khi thay đổi mục đích hoặc nội dung quan trọng, đơn vị vận hành cần
          cập nhật phiên bản, thông báo và xác định việc cần lấy lại sự đồng ý.
          Việc triển khai checkbox và trang này chưa tự chứng minh đã đáp ứng
          mọi nghĩa vụ pháp lý, hồ sơ đánh giá tác động hoặc hợp đồng xử lý dữ
          liệu.
        </p>
      </section>
    </article>
  );
}
