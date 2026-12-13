import io
import zipfile
import xml.etree.ElementTree as ET
from fastapi import HTTPException


def extract_resume_text(filename: str, file_bytes: bytes) -> str:
    """Extract readable text from a PDF or DOCX resume file."""
    lower = (filename or "").lower()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded CV file is empty.")

    if lower.endswith(".pdf"):
        import pdfplumber

        text_parts = []
        try:
            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                for page in pdf.pages:
                    page_text = page.extract_text() or ""
                    if page_text.strip():
                        text_parts.append(page_text.strip())
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Unable to parse PDF file: {str(exc)}")
        text = "\n\n".join(text_parts).strip()
    elif lower.endswith(".docx"):
        try:
            with zipfile.ZipFile(io.BytesIO(file_bytes)) as zf:
                if "word/document.xml" not in zf.namelist():
                    raise ValueError("Missing word/document.xml in DOCX archive")
                xml_bytes = zf.read("word/document.xml")
            root = ET.fromstring(xml_bytes)
            paragraphs = []
            for p in root.iter():
                if p.tag.endswith("}p"):
                    texts = [t.text for t in p.iter() if t.tag.endswith("}t") and t.text]
                    if texts:
                        paragraphs.append("".join(texts))
            text = "\n".join(paragraphs).strip()
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Unable to parse DOCX file: {str(exc)}")
    elif lower.endswith(".txt"):
        try:
            text = file_bytes.decode("utf-8", errors="ignore").strip()
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Unable to read TXT file: {str(exc)}")
    elif lower.endswith(".doc"):
        import re

        raw = file_bytes.decode("latin-1", errors="ignore")
        chunks = re.findall(r"[A-Za-z0-9][A-Za-z0-9 ,.;:()/+@#&\-_]{3,}", raw)
        text = " ".join(chunks).strip()
        if len(text) < 30:
            raise HTTPException(
                status_code=400,
                detail="Legacy binary .doc could not be parsed cleanly. Please save as .docx or .pdf and upload again.",
            )
    else:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Please upload a .pdf, .docx, .doc, or .txt file.",
        )

    if len(text) < 30:
        raise HTTPException(
            status_code=400,
            detail="Could not extract enough readable text from this file. Please ensure it is a text-based PDF or DOCX.",
        )
    return text
