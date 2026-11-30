import { FaceLivenessDetectorCore } from "@aws-amplify/ui-react-liveness";
import "@aws-amplify/ui-react-liveness/styles.css";
export type FaceSession = {
  session_id: string;
  region: string;
  credentials: {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken: string;
    expiration: string;
  };
};
export default function AttendanceCamera({
  session,
  complete,
  failed,
}: {
  session: FaceSession;
  complete: () => void;
  failed: (error: unknown) => void;
}) {
  return (
    <div lang="vi">
      <p>
        Camera được truyền tới Amazon Rekognition để kiểm tra người thật. Làm
        theo hướng dẫn trong khung; đóng hộp thoại để hủy.
      </p>
      <FaceLivenessDetectorCore
        sessionId={session.session_id}
        region={session.region}
        displayText={{
          startScreenBeginCheckText: "Bắt đầu kiểm tra camera",
          goodFitCaptionText: "Khuôn mặt nằm vừa khung",
          goodFitAltText: "Ví dụ khuôn mặt vừa khung",
          tooFarCaptionText: "Đang quá xa",
          tooFarAltText: "Ví dụ khuôn mặt quá xa",
          photosensitivityWarningHeadingText: "Lưu ý về ánh sáng nhấp nháy",
          photosensitivityWarningLabelText: "Thông tin ánh sáng",
          photosensitivityWarningInfoText: "Đọc thông tin trước khi tiếp tục",
          photosensitivityWarningBodyText:
            "Quá trình có thể dùng ánh sáng đổi màu. Nếu bạn nhạy cảm với ánh sáng hoặc không thể thực hiện, hãy dừng và liên hệ quản lý để dùng quy trình ngoại lệ.",
          hintMoveFaceFrontOfCameraText: "Đưa mặt trước camera",
          hintTooManyFacesText: "Chỉ một người trong khung",
          hintFaceDetectedText: "Đã thấy khuôn mặt",
          hintCanNotIdentifyText: "Chưa thấy rõ khuôn mặt",
          hintTooCloseText: "Lùi ra một chút",
          hintTooFarText: "Đưa mặt gần hơn",
          hintConnectingText: "Đang kết nối…",
          hintVerifyingText: "Đang xác minh…",
          hintCheckCompleteText: "Đã hoàn tất lượt camera",
          hintIlluminationTooBrightText: "Ánh sáng quá mạnh",
          hintIlluminationTooDarkText: "Cần thêm ánh sáng",
          hintIlluminationNormalText: "Ánh sáng phù hợp",
          hintHoldFaceForFreshnessText: "Giữ yên khuôn mặt",
          hintCenterFaceText: "Đưa mặt vào giữa khung",
          hintCenterFaceInstructionText: "Nhìn thẳng và giữ mặt trong khung",
          hintFaceOffCenterText: "Mặt đang lệch khung",
          hintMatchIndicatorText: "Đang căn chỉnh khuôn mặt",
          cameraMinSpecificationsHeadingText: "Camera chưa đáp ứng",
          cameraMinSpecificationsMessageText:
            "Thử camera/trình duyệt khác hoặc dùng công ngoại lệ.",
          cameraNotFoundHeadingText: "Không mở được camera",
          cameraNotFoundMessageText: "Kiểm tra quyền camera của trình duyệt.",
          retryCameraPermissionsText: "Thử cấp quyền camera lại",
          waitingCameraPermissionText: "Đang chờ quyền camera…",
          a11yVideoLabelText: "Khung camera xác minh người thật",
          recordingIndicatorText: "Đang ghi lượt xác minh",
          cancelLivenessCheckText: "Hủy kiểm tra camera",
          errorLabelText: "Chưa hoàn tất camera",
          connectionTimeoutHeaderText: "Hết thời gian kết nối",
          connectionTimeoutMessageText: "Kiểm tra mạng và bắt đầu lượt mới.",
          timeoutHeaderText: "Lượt camera hết hạn",
          timeoutMessageText: "Bắt đầu lượt mới hoặc gửi công ngoại lệ.",
          faceDistanceHeaderText: "Khoảng cách chưa phù hợp",
          faceDistanceMessageText: "Giữ mặt trong khung hướng dẫn.",
          multipleFacesHeaderText: "Có nhiều khuôn mặt",
          multipleFacesMessageText: "Chỉ để một người trong khung.",
          clientHeaderText: "Trình duyệt chưa thực hiện được",
          clientMessageText: "Kiểm tra quyền camera và thử lại.",
          serverHeaderText: "Dịch vụ chưa sẵn sàng",
          serverMessageText:
            "Chưa ghi nhận chấm công; thử lượt mới hoặc ngoại lệ.",
          landscapeHeaderText: "Xoay thiết bị",
          landscapeMessageText: "Giữ điện thoại theo chiều dọc.",
          portraitMessageText: "Giữ khung hình ổn định.",
          tryAgainText: "Thử lượt mới",
        }}
        onUserCancel={() =>
          failed(new Error("Đã hủy lượt camera; chưa ghi nhận xác minh."))
        }
        config={{
          credentialProvider: async () => ({
            ...session.credentials,
            expiration: new Date(session.credentials.expiration),
          }),
        }}
        onAnalysisComplete={async () => complete()}
        onError={() =>
          failed(
            new Error(
              "Camera chưa hoàn tất xác minh; bắt đầu lại hoặc gửi công ngoại lệ.",
            ),
          )
        }
      />
    </div>
  );
}
