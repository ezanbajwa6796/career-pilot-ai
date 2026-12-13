import io
import json
from typing import Optional
import pdfplumber
from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile

from app.models.schemas import ATSAnalysisResponse, ATSAnalyzeJSONRequest
from app.services.cv_formatter import cv_data_to_text
from app.services.groq_service import analyze_cv_ats

router = APIRouter(tags=["ATS Analyzer"])


def _extract_pdf_text(file_bytes: bytes) -> str:
    text_parts = []
    try:
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text() or ""
                if page_text.strip():
                    text_parts.append(page_text.strip())
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Unable to parse PDF file: {str(exc)}")
    return "\n\n".join(text_parts).strip()


@router.post("/api/analyze-cv", response_model=ATSAnalysisResponse)
async def analyze_cv_unified(request: Request):
    """Unified ATS CV Analyzer supporting both multipart PDF uploads and JSON CV payloads."""
    content_type = (request.headers.get("content-type") or "").lower()
    cv_text = ""
    job_description = ""

    if "multipart/form-data" in content_type:
        form = await request.form()
        job_description = str(form.get("job_description") or "")
        uploaded = form.get("file")

        if uploaded is not None and hasattr(uploaded, "read"):
            filename = (getattr(uploaded, "filename", "") or "").lower()
            if filename and not filename.endswith(".pdf"):
                raise HTTPException(status_code=400, detail="Please upload a valid PDF (.pdf) file.")
            contents = await uploaded.read()
            if not contents:
                raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")
            cv_text = _extract_pdf_text(contents)
        else:
            cv_text = str(form.get("cv_text") or "").strip()
            cv_data_raw = form.get("cv_data")
            if not cv_text and cv_data_raw:
                try:
                    cv_text = cv_data_to_text(json.loads(str(cv_data_raw)))
                except Exception:
                    pass
    else:
        try:
            body = await request.json()
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid request body. Send multipart/form-data PDF or JSON.")
        job_description = str(body.get("job_description") or "")
        cv_text = str(body.get("cv_text") or "").strip()
        if not cv_text and body.get("cv_data"):
            cv_text = cv_data_to_text(body.get("cv_data"))

    if len(cv_text.strip()) < 30:
        raise HTTPException(
            status_code=400,
            detail="Could not extract enough readable text from your CV. Ensure your PDF is text-based or fill in your CV details.",
        )

    analysis = await analyze_cv_ats(cv_text=cv_text, job_description=job_description)
    analysis["extracted_text"] = cv_text
    return ATSAnalysisResponse(**analysis)


@router.post("/api/analyzer/upload", response_model=ATSAnalysisResponse)
async def analyze_uploaded_pdf(
    file: UploadFile = File(...),
    job_description: Optional[str] = Form(default=""),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a valid PDF (.pdf) file.")

    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")

    cv_text = _extract_pdf_text(contents)
    if len(cv_text) < 30:
        raise HTTPException(
            status_code=400,
            detail="Could not extract readable text from this PDF. Ensure it is a text-based PDF rather than a scanned image.",
        )

    analysis = await analyze_cv_ats(cv_text=cv_text, job_description=job_description)
    analysis["extracted_text"] = cv_text
    return ATSAnalysisResponse(**analysis)


@router.post("/api/analyzer/analyze", response_model=ATSAnalysisResponse)
async def analyze_saved_cv(payload: ATSAnalyzeJSONRequest):
    cv_text = (payload.cv_text or "").strip()
    if not cv_text and payload.cv_data:
        cv_text = cv_data_to_text(payload.cv_data)

    if len(cv_text) < 30:
        raise HTTPException(
            status_code=400,
            detail="Your CV does not have enough content yet. Add experience, skills, or a summary before analyzing.",
        )

    analysis = await analyze_cv_ats(cv_text=cv_text, job_description=payload.job_description)
    analysis["extracted_text"] = cv_text
    return ATSAnalysisResponse(**analysis)
