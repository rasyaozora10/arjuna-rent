"""Siapkan aset gambar untuk website Arjuna Rent Car.

Pemakaian: python3 -I scripts/build_assets.py <folder_upload> <public/img> <folder_cek>
- Foto asli dikompres ke JPEG ukuran web.
- Render mobil dipotong dari poster harga (latar gelap menyatu dengan tema).
- Logo dicoba diekstrak dari foto mockup (kunci warna merah/coral).
"""
import os
import sys
from PIL import Image, ImageFilter, ImageDraw

upload, public, check = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(public, exist_ok=True)
os.makedirs(check, exist_ok=True)

BG = (27, 34, 40)


def jpg(im, name, max_w=None, q=84):
    im = im.convert("RGB")
    if max_w and im.size[0] > max_w:
        im = im.resize((max_w, round(im.size[1] * max_w / im.size[0])), Image.LANCZOS)
    path = os.path.join(public, name)
    im.save(path, "JPEG", quality=q, optimize=True, progressive=True)
    print(f"{name:28s} {im.size[0]}x{im.size[1]}  {os.path.getsize(path)//1024} KB")


files = {
    "poster": "WhatsApp Image 2027-01-01 at 18.20.14.jpeg",
    "booking_ref": "WhatsApp Image 2027-01-01 at 18.16.26.jpeg",
    "office": "Screenshot_51.png",
    "fleet3": "Screenshot_52.png",
    "xl7": "Screenshot_53.png",
    "raize": "Screenshot_54.png",
    "logo": "Screenshot_55.png",
    "innova": "Screenshot_56.png",
}
src = {k: Image.open(os.path.join(upload, v)).convert("RGB") for k, v in files.items()}

# --- Foto asli (dipakai di hero, galeri, detail mobil) ---
jpg(src["fleet3"], "foto-armada.jpg", 1600)
jpg(src["office"], "foto-kantor.jpg", 1200)
jpg(src["innova"], "foto-innova-bandara.jpg", 1200)
jpg(src["raize"], "foto-raize.jpg", 1200)
jpg(src["xl7"], "foto-xl7.jpg", 1200)
jpg(src["logo"], "logo-arjuna.jpg", 1200, q=88)
jpg(src["poster"], "poster-harga.jpg", 916, q=86)

# Potongan dari foto 3 mobil: Calya putih dan hatchback hitam
f3 = src["fleet3"]
jpg(f3.crop((400, 250, 880, 577)), "foto-calya.jpg", 480)
jpg(f3.crop((800, 260, 1216, 577)), "foto-hatchback-hitam.jpg", 420)
# Potongan Brio putih dari foto kantor
jpg(src["office"].crop((215, 425, 683, 703)), "foto-brio.jpg", 470)

# --- Render mobil dari poster harga ---
poster = src["poster"]
s = poster.size[0] / 916.0
regions = {
    "calya": (55, 215, 312, 392),
    "raize": (598, 322, 848, 500),
    "brio": (95, 445, 332, 615),
    "agya": (628, 563, 848, 726),
    "avanza": (50, 735, 372, 895),
    "xenia": (522, 698, 850, 895),
    "innova": (90, 880, 460, 1100),
    "xl7": (480, 935, 850, 1112),
}
# sisa teks dari poster yang ikut terpotong (koordinat potongan, skala 916)
clean = {
    "calya": [(246, 18, 258, 60)],
    "avanza": [(245, 0, 322, 50)],
    "xenia": [(0, 0, 72, 62)],
}
for name, (x0, y0, x1, y1) in regions.items():
    box = tuple(round(v * s) for v in (x0, y0, x1, y1))
    im = poster.crop(box)
    d = ImageDraw.Draw(im)
    for cx0, cy0, cx1, cy1 in clean.get(name, []):
        d.rectangle((round(cx0 * s), round(cy0 * s), round(cx1 * s), round(cy1 * s)), fill=BG)
    jpg(im, f"mobil-{name}.jpg", q=90)

# --- Logo: ekstrak dari mockup (kunci warna) ---
lg = src["logo"]
crop = lg.crop((300, 0, 660, 420)).convert("RGBA")
px = crop.load()
w, h = crop.size
out = Image.new("RGBA", crop.size, (0, 0, 0, 0))
op = out.load()
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        k = r - max(g, b)
        if k > 30:
            op[x, y] = (r, g, b, min(255, int((k - 30) * 7)))
# buang bintik kecil: buka-tutup pada kanal alpha, lalu haluskan
alpha = out.getchannel("A").filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
alpha = alpha.filter(ImageFilter.GaussianBlur(0.5))
out.putalpha(alpha)
bbox = alpha.getbbox()
out = out.crop(bbox) if bbox else out
out.save(os.path.join(public, "logo-mark.png"))
print("logo-mark.png", out.size)
# versi cek: ditempel di latar slate
chk = Image.new("RGB", (out.size[0] * 2 + 40, out.size[1] * 2 + 40), (27, 33, 44))
big = out.resize((out.size[0] * 2, out.size[1] * 2), Image.LANCZOS)
chk.paste(big, (20, 20), big)
chk.save(os.path.join(check, "logo-check.png"))

# lembar cek mobil
sheet = Image.new("RGB", (1300, 460), (27, 33, 44))
x, y = 10, 10
for name in regions:
    im = Image.open(os.path.join(public, f"mobil-{name}.jpg"))
    if x + im.size[0] > 1300:
        x, y = 10, y + 230
    sheet.paste(im, (x, y))
    ImageDraw.Draw(sheet).text((x, y - 10), name, fill=(255, 255, 255))
    x += im.size[0] + 10
sheet.save(os.path.join(check, "mobil-check.png"))
