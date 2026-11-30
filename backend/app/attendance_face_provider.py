"""AWS operations only; no client-supplied face verdict is trusted."""

import os
import json
import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import HTTPException


def settings():
    region = os.getenv("ATTENDANCE_AWS_REGION", "")
    role = os.getenv("ATTENDANCE_STREAM_ROLE_ARN", "")
    return region, role


def configured():
    return all(settings())


def client(service):
    region, _ = settings()
    return boto3.client(
        service,
        region_name=region,
        config=Config(
            connect_timeout=3, read_timeout=5, retries={"total_max_attempts": 1}
        ),
    )


def start(token):
    if not configured():
        raise HTTPException(
            503,
            "Camera liveness chưa được cấu hình; không bỏ qua xác minh. Có thể gửi ngoại lệ công để người độc lập xét.",
        )
    region, role = settings()
    try:
        session = client("rekognition").create_face_liveness_session(
            ClientRequestToken=token, Settings={"AuditImagesLimit": 0}
        )
        credentials = client("sts").assume_role(
            RoleArn=role,
            RoleSessionName="khub-face-" + token[:12],
            DurationSeconds=900,
            Policy=json.dumps(
                {
                    "Version": "2012-10-17",
                    "Statement": [
                        {
                            "Effect": "Allow",
                            "Action": "rekognition:StartFaceLivenessSession",
                            "Resource": "*",
                        }
                    ],
                }
            ),
        )["Credentials"]
    except (BotoCoreError, ClientError):
        raise HTTPException(
            503, "Nhà cung cấp camera chưa sẵn sàng; thử lại hoặc gửi ngoại lệ."
        ) from None
    return {
        "session_id": session["SessionId"],
        "region": region,
        "credentials": {
            "accessKeyId": credentials["AccessKeyId"],
            "secretAccessKey": credentials["SecretAccessKey"],
            "sessionToken": credentials["SessionToken"],
            "expiration": credentials["Expiration"],
        },
    }


def result(session_id, reference=None):
    try:
        provider = client("rekognition")
        data = provider.get_face_liveness_session_results(SessionId=session_id)
        try:
            threshold = float(os.getenv("ATTENDANCE_LIVENESS_MIN", "90"))
            similarity = float(os.getenv("ATTENDANCE_FACE_MATCH_MIN", "95"))
        except ValueError:
            raise HTTPException(503, "Ngưỡng camera cấu hình không hợp lệ.") from None
        if not 0 < threshold <= 100 or not 0 < similarity <= 100:
            raise HTTPException(503, "Ngưỡng camera cấu hình không hợp lệ.")
        if data.get("Status") != "SUCCEEDED" or data.get("Confidence", 0) < threshold:
            raise HTTPException(
                422,
                "Camera chưa xác minh được người thật; bắt đầu lượt mới hoặc gửi ngoại lệ.",
            )
        image = data.get("ReferenceImage", {}).get("Bytes")
        if not image or len(image) > 700000:
            raise HTTPException(422, "Thiếu ảnh tham chiếu hợp lệ từ nhà cung cấp.")
        if reference is not None:
            comparison = provider.compare_faces(
                SourceImage={"Bytes": reference},
                TargetImage={"Bytes": image},
                SimilarityThreshold=similarity,
            )
            if (
                not comparison.get("FaceMatches")
                or max(x["Similarity"] for x in comparison["FaceMatches"]) < similarity
            ):
                raise HTTPException(
                    422,
                    "Khuôn mặt chưa khớp hồ sơ đã được đối chiếu; không ghi nhận xác minh.",
                )
        return image
    except (BotoCoreError, ClientError):
        raise HTTPException(
            503, "Không đọc được kết quả camera; chưa ghi nhận chấm công."
        ) from None
