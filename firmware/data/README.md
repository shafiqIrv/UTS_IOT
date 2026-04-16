# Firmware LittleFS data folder

Taruh 3 file JPEG di folder ini dengan nama persis:

```
img1.jpg
img2.jpg
img3.jpg
```

Ukuran: **640×480 pixel, JPEG quality 70**, total per file sekitar 5–6 KB.

## Generate gambar (solid color)

Jalankan script Python yang sudah tersedia di folder ini:

```bash
python generate_images.py
```

Menghasilkan:

| File | Warna |
| --- | --- |
| `img1.jpg` | Merah (255, 0, 0) |
| `img2.jpg` | Hijau (0, 255, 0) |
| `img3.jpg` | Biru (0, 0, 255) |

Pastikan `Pillow` sudah terinstall:

```bash
pip install Pillow
```

## Upload ke ESP32

Dari folder `firmware/` jalankan:

```bash
pio run -t uploadfs
```

Atau di VS Code PlatformIO sidebar:
**Project Tasks → esp32dev → Platform → Upload Filesystem Image**

Filesystem hanya perlu di-upload saat pertama kali atau saat gambar diganti.
Ganti kode `main.cpp` → cukup `pio run -t upload` biasa.
