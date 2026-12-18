from typing import Dict, List, Optional
from fastapi import APIRouter, File, Form, UploadFile

from app.models.schemas import RoadmapRequest, RoadmapResponse
from app.services.cv_formatter import cv_data_to_text, extract_skills_from_cv_data
from app.services.groq_service import extract_skills_from_cv_text, generate_skill_gap_roadmap
from app.services.resources_service import fetch_resources_batch
from app.services.resume_parser import extract_resume_text

router = APIRouter(tags=["Skill Gap & Roadmap"])


async def _build_roadmap_response(
    target_role: str,
    current_skills: List[str],
    cv_text: str,
    job_description: Optional[str] = None,
) -> RoadmapResponse:
    roadmap_data = await generate_skill_gap_roadmap(
        target_role=target_role,
        current_skills=current_skills,
        cv_text=cv_text,
        job_description=job_description,
    )

    missing_items = roadmap_data.get("missing_skills") or []
    missing_skill_names: List[str] = []
    normalized_missing_raw: List[dict] = []
    for item in missing_items:
        if isinstance(item, str):
            normalized_missing_raw.append({"skill": item, "priority": "high", "reason": "Core requirement for target role."})
            missing_skill_names.append(item.strip())
        elif isinstance(item, dict) and item.get("skill"):
            normalized_missing_raw.append(item)
            missing_skill_names.append(str(item.get("skill")).strip())

    resources_by_skill: Dict[str, List[dict]] = {}
    if missing_skill_names:
        resources_by_skill = await fetch_resources_batch(missing_skill_names, target_role=target_role)

    lower_resource_map = {k.lower(): v for k, v in resources_by_skill.items()}
    enriched_missing = []
    for item in normalized_missing_raw:
        skill_name = str(item.get("skill") or "").strip()
        if not skill_name:
            continue
        prio = str(item.get("priority") or "high").lower()
        if prio not in ("critical", "high", "medium"):
            prio = "high"
        res_list = lower_resource_map.get(skill_name.lower(), [])
        enriched_missing.append(
            {
                "skill": skill_name,
                "priority": prio,
                "reason": str(item.get("reason") or ""),
                "resources": res_list,
            }
        )

    enriched_weeks = []
    for week in roadmap_data.get("weekly_plan") or []:
        if not isinstance(week, dict):
            continue
        focus_skills = [str(fs).strip() for fs in (week.get("focus_skills") or []) if str(fs).strip()]
        week_resources = []
        seen_urls = set()
        for fs in focus_skills:
            matched = lower_resource_map.get(fs.lower())
            if not matched:
                for k, v in lower_resource_map.items():
                    if fs.lower() in k or k in fs.lower():
                        matched = v
                        break
            for r in matched or []:
                if r["url"] not in seen_urls:
                    seen_urls.add(r["url"])
                    week_resources.append(r)
                if len(week_resources) >= 3:
                    break
            if len(week_resources) >= 3:
                break

        if not week_resources and resources_by_skill:
            first_key = next(iter(resources_by_skill))
            week_resources = resources_by_skill[first_key][:2]

        enriched_weeks.append(
            {
                "week": int(week.get("week") or len(enriched_weeks) + 1),
                "title": str(week.get("title") or f"Week {len(enriched_weeks) + 1}"),
                "focus_skills": focus_skills,
                "topics": [str(t) for t in (week.get("topics") or [])],
                "mini_project": str(week.get("mini_project") or "Build a practical portfolio demo applying this week's skills."),
                "estimated_hours": int(week.get("estimated_hours") or 10),
                "resources": week_resources[:3],
            }
        )

    matched_list = [str(s) for s in (roadmap_data.get("matched_skills") or roadmap_data.get("skills_have") or [])]

    return RoadmapResponse(
        target_role=str(roadmap_data.get("target_role") or target_role),
        readiness_score=max(0, min(100, int(roadmap_data.get("readiness_score") or 50))),
        summary=str(roadmap_data.get("summary") or ""),
        matched_skills=matched_list,
        skills_have=matched_list,
        missing_skills=enriched_missing,
        weekly_plan=enriched_weeks,
    )


@router.post("/api/skill-gap/parse-cv")
async def parse_cv_for_skill_gap(file: UploadFile = File(...)):
    contents = await file.read()
    cv_text = extract_resume_text(file.filename or "", contents)
    extracted = await extract_skills_from_cv_text(cv_text)
    return {
        "filename": file.filename or "uploaded_cv",
        "cv_text": cv_text,
        "detected_role": extracted.get("detected_role", ""),
        "detected_skills": extracted.get("skills", []),
    }


@router.post("/api/skill-gap", response_model=RoadmapResponse)
@router.post("/api/roadmap/generate", response_model=RoadmapResponse)
async def generate_roadmap(payload: RoadmapRequest):
    cv_text = (payload.cv_text or "").strip()
    if not cv_text and payload.cv_data:
        cv_text = cv_data_to_text(payload.cv_data)

    combined_skills: List[str] = list(payload.current_skills or [])
    if payload.cv_data:
        combined_skills.extend(extract_skills_from_cv_data(payload.cv_data))

    seen = set()
    unique_skills: List[str] = []
    for s in combined_skills:
        clean = s.strip()
        if clean and clean.lower() not in seen:
            seen.add(clean.lower())
            unique_skills.append(clean)

    return await _build_roadmap_response(
        target_role=payload.target_role,
        current_skills=unique_skills,
        cv_text=cv_text,
        job_description=payload.job_description,
    )


@router.post("/api/skill-gap/upload", response_model=RoadmapResponse)
async def generate_roadmap_from_upload(
    file: UploadFile = File(...),
    target_role: str = Form(...),
    job_description: Optional[str] = Form(default=None),
):
    contents = await file.read()
    cv_text = extract_resume_text(file.filename or "", contents)
    extracted = await extract_skills_from_cv_text(cv_text)
    return await _build_roadmap_response(
        target_role=target_role.strip(),
        current_skills=extracted.get("skills", []),
        cv_text=cv_text,
        job_description=(job_description or "").strip() or None,
    )
