from typing import List, Optional
from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile

from app.models.schemas import JobMatchRequest, JobSearchResponse
from app.services.cv_formatter import cv_data_to_text, extract_skills_from_cv_data
from app.services.groq_service import extract_job_search_intent, score_jobs_against_cv
from app.services.jobs_service import search_live_jobs
from app.services.resume_parser import extract_resume_text

router = APIRouter(prefix="/api/jobs", tags=["Live Job Finder"])


@router.get("", response_model=JobSearchResponse)
async def get_jobs(
    query: str = Query(default="", description="Job title or keywords"),
    location: str = Query(default="", description="City, country, or region"),
    remote_only: bool = Query(default=False),
    employment_type: str = Query(default=""),
    mode: str = Query(default="custom", description="'custom' or 'match'"),
    cv_role: Optional[str] = Query(default=None),
    cv_skills: Optional[str] = Query(default=None),
):
    inferred_query = query.strip()
    inferred_skills: List[str] = []

    if mode == "match":
        skills_list = [s.strip() for s in (cv_skills or "").split(",") if s.strip()]
        inferred_skills = skills_list[:6]
        if not inferred_query:
            role_words = (cv_role or "").strip().split()
            inferred_query = " ".join(role_words[:3]) if role_words else ""

    if not inferred_query:
        raise HTTPException(
            status_code=400,
            detail="Please select your field/role or upload/select your CV to find matching jobs.",
        )

    try:
        jobs, sources_used = await search_live_jobs(
            query=inferred_query,
            location=location.strip(),
            remote_only=remote_only,
            employment_type=employment_type.strip(),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Live job search failed: {str(exc)}")

    if mode == "match" and (cv_role or cv_skills) and jobs:
        cv_summary_text = f"Target Role: {cv_role or inferred_query}\nSkills: {cv_skills or ''}"
        jobs = await score_jobs_against_cv(cv_summary_text, jobs)

    return JobSearchResponse(
        jobs=jobs,
        inferred_query=inferred_query,
        inferred_skills=inferred_skills,
        sources_used=sources_used,
    )


@router.post("", response_model=JobSearchResponse)
@router.post("/match", response_model=JobSearchResponse)
async def match_jobs_with_cv(payload: JobMatchRequest):
    cv_text = (payload.cv_text or "").strip()
    if not cv_text and payload.cv_data:
        cv_text = cv_data_to_text(payload.cv_data)

    inferred_query = (payload.query or "").strip()
    inferred_skills: List[str] = extract_skills_from_cv_data(payload.cv_data or {})[:6]

    if payload.mode == "match":
        if not cv_text or len(cv_text) < 20:
            raise HTTPException(
                status_code=400,
                detail="Please select your field/role or upload/select your CV to find matching jobs.",
            )
        intent = await extract_job_search_intent(cv_text)
        if intent.get("top_skills"):
            inferred_skills = [str(s) for s in intent["top_skills"]][:6]
        raw_role = str(intent.get("search_query") or intent.get("primary_role") or inferred_query or "").strip()
        inferred_query = " ".join(raw_role.split()[:3])
        if not inferred_query and inferred_skills:
            inferred_query = " ".join(inferred_skills[:2])

    if not inferred_query:
        raise HTTPException(
            status_code=400,
            detail="Please select your field/role or upload/select your CV to find matching jobs.",
        )

    try:
        jobs, sources_used = await search_live_jobs(
            query=inferred_query,
            location=(payload.location or "").strip(),
            remote_only=payload.remote_only,
            employment_type=(payload.employment_type or "").strip(),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Live job search failed: {str(exc)}")

    if cv_text and jobs:
        jobs = await score_jobs_against_cv(cv_text, jobs)

    return JobSearchResponse(
        jobs=jobs,
        inferred_query=inferred_query,
        inferred_skills=inferred_skills,
        sources_used=sources_used,
    )


@router.post("/match-upload", response_model=JobSearchResponse)
async def match_jobs_with_uploaded_cv(
    file: UploadFile = File(...),
    location: str = Form(default=""),
    remote_only: bool = Form(default=False),
    employment_type: str = Form(default=""),
):
    contents = await file.read()
    cv_text = extract_resume_text(file.filename or "", contents)

    intent = await extract_job_search_intent(cv_text)
    inferred_skills = [str(s) for s in (intent.get("top_skills") or [])][:6]
    raw_role = str(intent.get("search_query") or intent.get("primary_role") or "").strip()
    inferred_query = " ".join(raw_role.split()[:3])
    if not inferred_query and inferred_skills:
        inferred_query = " ".join(inferred_skills[:2])
    if not inferred_query:
        raise HTTPException(
            status_code=400,
            detail="Please select your field/role or upload/select your CV to find matching jobs.",
        )

    try:
        jobs, sources_used = await search_live_jobs(
            query=inferred_query,
            location=location.strip(),
            remote_only=remote_only,
            employment_type=employment_type.strip(),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Live job search failed: {str(exc)}")

    if jobs:
        jobs = await score_jobs_against_cv(cv_text, jobs)

    return JobSearchResponse(
        jobs=jobs,
        inferred_query=inferred_query,
        inferred_skills=inferred_skills,
        sources_used=sources_used,
    )
