from pathlib import Path
import shutil
from PIL import Image, ImageOps

folder = Path("images")
backup = Path("../images_asli")

# Simpan foto asli dulu (sekali saja)
if not backup.exists():
    shutil.copytree(folder, backup)

for asli in backup.iterdir():
    if asli.suffix.lower() in (".jpg", ".jpeg", ".png"):
        img = ImageOps.exif_transpose(Image.open(asli))  # supaya foto tidak miring
        img.thumbnail((1000, 1000))
        hasil = folder / asli.name
        img.save(hasil, quality=75, optimize=True)
        print(asli.name, "->", hasil.stat().st_size // 1024, "KB")

print("Selesai!")