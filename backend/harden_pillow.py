"""Remove unused ImageMath from the runtime until a patched Pillow is available."""
import sys
from importlib.metadata import version
from importlib.util import find_spec
from pathlib import Path


def main():
    if version("Pillow") != "13.0.0":
        raise RuntimeError("Review CVE-2026-137940 and retire the scoped CI exception")
    modules = ("PIL._imagingmath", "PIL.ImageMath")
    if sys.argv[1:] == ["--remove"]:
        for name in modules:
            spec = find_spec(name)
            if spec and spec.origin:
                Path(spec.origin).unlink()
    if any(find_spec(name) is not None for name in modules):
        raise RuntimeError("ImageMath still present")
    from PIL import Image
    from io import BytesIO

    for fmt in ("JPEG", "PNG", "WEBP"):
        buffer = BytesIO()
        Image.new("RGB", (2, 2)).save(buffer, fmt)
        with Image.open(buffer) as image:
            image.load()


if __name__ == "__main__":
    main()
