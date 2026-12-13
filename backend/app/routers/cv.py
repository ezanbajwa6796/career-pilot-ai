from fastapi import APIRouter
from app.models.schemas import EnhanceTextRequest, EnhanceTextResponse
from app.services.groq_service import enhance_cv_text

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
