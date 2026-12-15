"""Amplia apenas o original fornecido, sem redesenhar ou inventar detalhes."""
from pathlib import Path
from PIL import Image, ImageFilter

folder = Path("public/assets/brand")
with Image.open(folder / "logo-mpp.png") as source:
    source = source.convert("RGBA")
    enlarged = source.resize((source.width * 3, source.height * 3), Image.Resampling.LANCZOS)
    alpha = enlarged.getchannel("A")
    rgb = enlarged.convert("RGB").filter(ImageFilter.UnsharpMask(radius=0.85, percent=65, threshold=3))
    rgb.putalpha(alpha)
    rgb.save(folder / "logo-mpp-enhanced.png", optimize=True)
    print(f"Marca: {source.size} -> {rgb.size}; original preservado.")
