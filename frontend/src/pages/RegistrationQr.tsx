import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { ErrorBox, Loading, Modal } from "../components";
import { date, clock } from "../time";

export function RegistrationQr({
  periodId,
  onClose,
}: {
  periodId: string;
  onClose: () => void;
}) {
  const query = useQuery({
    queryKey: ["registration-qr", periodId],
    queryFn: () =>
      api<{ image: string; url: string; deadline: string }>(
        `/periods/${periodId}/registration-qr`,
      ),
    staleTime: 0,
  });
  return (
    <Modal
      open
      title="QR đăng ký lịch"
      description="Nhân viên quét mã, đăng nhập và đăng ký lịch của chính mình."
      onClose={onClose}
    >
      {query.isLoading ? (
        <Loading variant="qr" label="Đang tải mã QR đăng ký lịch…" />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        query.data && (
          <div className="registration-qr">
            <img
              src={query.data.image}
              alt="Mã QR mở đợt đăng ký lịch đang chọn"
              width={260}
              height={260}
            />
            <p>
              Hạn đăng ký: {date(query.data.deadline)}{" "}
              {clock(query.data.deadline)}
            </p>
            <a className="button secondary" href={query.data.url}>
              Mở liên kết đăng ký
            </a>
            <label className="field">
              <span>Liên kết để chia sẻ</span>
              <input
                aria-label="Liên kết đăng ký lịch"
                value={query.data.url}
                readOnly
                onFocus={(e) => e.target.select()}
              />
            </label>
            <p className="muted">
              QR không cấp tài khoản hoặc quyền truy cập. Đây là QR đăng ký
              lịch, không dùng để chấm công.
            </p>
          </div>
        )
      )}
    </Modal>
  );
}
