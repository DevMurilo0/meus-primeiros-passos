"""Deriva variantes responsivas da fotografia institucional existente, sem alteração de conteúdo."""
from pathlib import Path
from PIL import Image
folder = Path("public/assets/school")
with Image.open(folder / "corrida-em-familia.webp") as source:
    for width in (400, 900):
        size = (width, round(source.height * width / source.width))
        image = source.resize(size, Image.Resampling.LANCZOS)
        output = folder / f"corrida-em-familia-{width}.webp"
        image.save(output, quality=82, method=6)
        print(f"Hero {size}: {output.stat().st_size} bytes")
