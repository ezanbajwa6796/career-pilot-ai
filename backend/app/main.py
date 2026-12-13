from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import analyzer, chat, cv, jobs, roadmap

app = FastAPI(
    title="CareerPilot AI API",
    description="Backend API for CareerPilot AI — CV Builder, ATS Analyzer, Live Job Finder, Skill Gap Roadmap, and Context-Aware Career Copilot.",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(cv.router)
app.include_router(analyzer.router)
app.include_router(jobs.router)
app.include_router(roadmap.router)
app.include_router(chat.router)


@app.get("/health")
@app.get("/api/health")
async def health_check():
    return {
        "status": "ok",
        "service": "CareerPilot AI Backend",
        "port": 8090,
        "groq_model": settings.GROQ_MODEL,
        "configured": {
            "groq": bool(settings.GROQ_API_KEY),
            "rapidapi": bool(settings.RAPIDAPI_KEY),
            "serpapi": bool(settings.SERPAPI_API_KEY),
            "supabase": bool(settings.SUPABASE_URL and settings.SUPABASE_SECRET_KEY),
        },
    }
