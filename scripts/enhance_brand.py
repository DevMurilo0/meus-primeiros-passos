"""Amplia apenas o original fornecido, sem redesenhar ou inventar detalhes."""
from pathlib import Path
from PIL import Image, ImageFilter

folder = Path("public/assets/brand")
with Image.open(folder / "logo-mpp.png") as source:
    source = source.convert("RGBA")
    enlarged = source.resize((source.width * 3, source.height * 3), Image.Resampling.BICUBIC)
    alpha = enlarged.getchannel("A")
    sharpened = enlarged.convert("RGB").filter(ImageFilter.UnsharpMask(radius=0.65, percent=30, threshold=4))
    sharpened.putalpha(alpha)
    # Aplica nitidez apenas no interior opaco, preservando bordas sem halos.
    result = Image.composite(sharpened, enlarged, alpha.point(lambda x: 255 if x > 245 else 0))
    output = folder / "logo-mpp-enhanced.webp"
    result.save(output, quality=94, method=6)
    (folder / "logo-mpp-enhanced.png").unlink(missing_ok=True)
    print(f"Marca: {source.size} -> {result.size}; WebP {output.stat().st_size} bytes; original preservado.")
