from fastapi import APIRouter

from app.models.schemas import ChatRequest, ChatResponse
from app.services.groq_service import chat_with_career_copilot

router = APIRouter(prefix="/api/chat", tags=["Career Copilot Chat"])


@router.post("", response_model=ChatResponse)
async def career_chat(payload: ChatRequest):
    history = [{"role": m.role, "content": m.content} for m in payload.history]
    context_dict = payload.context.model_dump() if payload.context else None

    result = await chat_with_career_copilot(
        message=payload.message,
        history=history,
        context=context_dict,
    )
    return ChatResponse(**result)
