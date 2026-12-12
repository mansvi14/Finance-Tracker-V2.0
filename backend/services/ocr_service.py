import io
import os
from contextlib import closing
from pathlib import Path
from shutil import which

import pypdfium2
import pdfplumber
import pytesseract
from PIL import Image

if os.name == "nt" and not which("tesseract"):
    install_roots = [Path(os.getenv("ProgramFiles", r"C:\Program Files"))]
    if local_app_data := os.getenv("LOCALAPPDATA"):
        install_roots.append(Path(local_app_data) / "Programs")

    for root in install_roots:
        executable = root / "Tesseract-OCR" / "tesseract.exe"
        if executable.is_file():
            pytesseract.pytesseract.tesseract_cmd = str(executable)
            break


def extract_text(file_bytes: bytes, filename: str) -> str:
    text = ""

    if filename.lower().endswith(".pdf"):
        # Text-based PDF
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                t = page.extract_text()
                if t:
                    text += t + "\n"

        # Render scanned PDFs at 200 DPI for OCR.
        if not text.strip():
            with pypdfium2.PdfDocument(file_bytes) as pdf:
                for page in pdf:
                    with (
                        closing(page),
                        closing(page.render(scale=200 / 72)) as bitmap,
                        bitmap.to_pil() as image,
                    ):
                        text += pytesseract.image_to_string(image) + "\n"

    else:
        with Image.open(io.BytesIO(file_bytes)) as image:
            text = pytesseract.image_to_string(image)

    return text.strip()
