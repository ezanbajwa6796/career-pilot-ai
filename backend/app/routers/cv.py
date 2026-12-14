from fastapi import APIRouter
from app.models.schemas import (
    EnhanceTextRequest,
    EnhanceTextResponse,
    GenerateTemplateRequest,
    GenerateTemplateResponse,
)
from app.services.groq_service import enhance_cv_text, generate_custom_template_and_cv

router = APIRouter(tags=["CV Builder"])


@router.post("/api/enhance-cv", response_model=EnhanceTextResponse)
@router.post("/api/cv/enhance", response_model=EnhanceTextResponse)
async def enhance_text(payload: EnhanceTextRequest):
    result = await enhance_cv_text(
        text=payload.text,
        section_type=payload.section_type,
        role=payload.role,
        company=payload.company,
        target_role=payload.target_role,
    )
    return EnhanceTextResponse(**result)


@router.post("/api/cv/generate-template", response_model=GenerateTemplateResponse)
@router.post("/api/generate-cv-template", response_model=GenerateTemplateResponse)
async def generate_template(payload: GenerateTemplateRequest):
    result = await generate_custom_template_and_cv(
        prompt=payload.prompt,
        include_cv_content=payload.include_cv_content,
        current_cv=payload.current_cv,
    )
    return GenerateTemplateResponse(**result)
