"""Read-only checks; never print credentials or mark service integrations verified."""
import json
from pathlib import Path
from urllib.parse import urlsplit
import sys

root = Path(__file__).resolve().parents[1]
config_path = root / "frontend/android/app/src/main/assets/capacitor.config.json"
config = json.loads(config_path.read_text(encoding="utf-8")) if config_path.exists() else {}
url = config.get("server", {}).get("url", "")
origin = urlsplit(url)
checks = {
    "android_project": (root / "frontend/android/gradlew.bat").exists(),
    "apk_debug_exists": (root / "artifacts/KHub-Android-Emulator-Demo.apk").exists(),
    "production_web_bundle": (root / "frontend/dist/index.html").exists(),
    "release_https_origin": bool(origin.scheme == "https" and origin.hostname and not origin.username),
    "android_firebase_config": (root / "frontend/android/app/google-services.json").exists(),
    "ios_project": (root / "frontend/ios/App/App.xcodeproj/project.pbxproj").exists(),
}
print(json.dumps({"checks": checks, "note": "File presence is not device UAT, domain association, signing verification or push delivery."}, indent=2))
if "--release" in sys.argv and not checks["release_https_origin"]:
    sys.exit(1)
