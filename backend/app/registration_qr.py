"""QR is a navigation link, never an authentication or attendance credential."""

import base64
import qrcode
from qrcode.image.svg import SvgPathFillImage
from fastapi import APIRouter, Depends, HTTPException
from . import models as m, services as svc
from .security import manager
from .db import get_db
from .config import ORIGIN

router = APIRouter(prefix="/api/v1")


@router.get("/periods/{pid}/registration-qr")
def qr(pid: str, user=Depends(manager), db=Depends(get_db)):
    period = svc.scoped(db, m.Period, pid, user.branch_id)
    if not period.registration_open or period.deadline <= m.now():
        raise HTTPException(409, "Đợt đăng ký đã đóng. Mở lại đợt trước khi tạo QR.")
    url = f"{ORIGIN}/availability#branch={user.branch_id}&period={period.id}"
    svg = qrcode.make(url, image_factory=SvgPathFillImage, border=4).to_string()
    return {
        "url": url,
        "image": "data:image/svg+xml;base64," + base64.b64encode(svg).decode(),
        "deadline": period.deadline,
    }
