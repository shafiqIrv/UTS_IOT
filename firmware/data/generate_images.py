"""Generate 640x480 solid-color JPEGs for LittleFS upload.

Usage:
    python generate_images.py

Produces img1.jpg (red), img2.jpg (green), img3.jpg (blue) next to this script.
"""

from pathlib import Path
from PIL import Image

WIDTH, HEIGHT = 640, 480
QUALITY = 70

IMAGES = [
    ("img1.jpg", (255, 0, 0)),
    ("img2.jpg", (0, 255, 0)),
    ("img3.jpg", (0, 0, 255)),
]

def main() -> None:
    out_dir = Path(__file__).parent
    for name, color in IMAGES:
        img = Image.new("RGB", (WIDTH, HEIGHT), color)
        path = out_dir / name
        img.save(path, "JPEG", quality=QUALITY)
        print(f"wrote {path} ({path.stat().st_size} bytes)")

if __name__ == "__main__":
    main()
