from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class EnhanceTextRequest(BaseModel):
    text: str = Field(..., min_length=3, description="Original text to enhance")
    section_type: Literal["summary", "experience", "project"] = "experience"
    role: Optional[str] = None
    company: Optional[str] = None
    target_role: Optional[str] = None


class EnhanceTextResponse(BaseModel):
    enhanced_text: str
    alternatives: List[str] = Field(default_factory=list)


class CustomTemplatePalette(BaseModel):
    primary: str = "#10b981"
    accent: str = "#06b6d4"
    light: str = "#ecfdf5"
    dark: str = "#090d16"
    border: str = "#a7f3d0"
    text: str = "#0f172a"


class CustomTemplateConfig(BaseModel):
    id: str = "custom-ai-template"
    name: str = "AI Custom Template"
    tagline: str = "AI-tailored layout generated from your prompt"
    archetype: str = "editorial-split"
    category: str = "AI Generated"
    hasPhoto: bool = True
    photoShape: Literal["circle", "rounded"] = "circle"
    font: Literal["sans", "serif", "display", "mono"] = "display"
    bulletStyle: Literal["plus", "arrow", "diamond", "square", "disc"] = "plus"
    skillMeter: Literal["segmented-pills", "dots", "bars", "radial", "tags", "segmented-squares"] = "tags"
    dividerStyle: Literal["brush", "double", "dashed", "gradient", "solid", "thick"] = "gradient"
    sectionHeaderStyle: Literal["plain", "underline", "pill", "left-bar", "bracket"] = "underline"
    layoutVariant: Literal["standard", "framed", "tinted", "top-stripe", "compact"] = "standard"
    sectionOrder: List[str] = Field(
        default_factory=lambda: ["summary", "experience", "projects", "skills", "education", "certifications", "highlights"]
    )
    palette: CustomTemplatePalette = Field(default_factory=CustomTemplatePalette)


class GenerateTemplateRequest(BaseModel):
    prompt: str = Field(..., min_length=4, description="Prompt describing desired CV template style and/or target role")
    include_cv_content: bool = True
    current_cv: Optional[Dict[str, Any]] = None


class GenerateTemplateResponse(BaseModel):
    template_config: CustomTemplateConfig
    cv_data: Optional[Dict[str, Any]] = None
    assistant_note: str = ""


class ATSAnalyzeJSONRequest(BaseModel):
    cv_data: Optional[Dict[str, Any]] = None
    cv_text: Optional[str] = None
    job_description: Optional[str] = None


class BreakdownMetric(BaseModel):
    score: int = Field(default=60, ge=0, le=100)
    feedback: str = ""


class ATSBreakdown(BaseModel):
    impact: BreakdownMetric = Field(default_factory=BreakdownMetric)
    keywords: BreakdownMetric = Field(default_factory=BreakdownMetric)
    formatting: BreakdownMetric = Field(default_factory=BreakdownMetric)
    clarity: BreakdownMetric = Field(default_factory=BreakdownMetric)


class StrengthItem(BaseModel):
    title: str
    detail: str = ""


class WeaknessItem(BaseModel):
    title: str
    detail: str = ""
    severity: Literal["high", "medium", "low"] = "medium"


class ActionableFix(BaseModel):
    section: str = "General"
    issue: str = ""
    suggestion: str = ""
    example_rewrite: str = ""


class ATSAnalysisResponse(BaseModel):
    overall_score: int = Field(..., ge=0, le=100)
    grade: str = "B"
    summary: str = ""
    breakdown: ATSBreakdown = Field(default_factory=ATSBreakdown)
    strengths: List[StrengthItem] = Field(default_factory=list)
    weaknesses: List[WeaknessItem] = Field(default_factory=list)
    actionable_fixes: List[ActionableFix] = Field(default_factory=list)
    extracted_text: str = ""


class JobListing(BaseModel):
    id: str
    title: str
    company: str
    company_logo: Optional[str] = None
    location: str
    is_remote: bool = False
    employment_type: str = "Full-time"
    salary: Optional[str] = None
    posted_at: Optional[str] = None
    platform: str = "Web"
    source: str = "Google Jobs"
    is_linkedin: bool = False
    post_url: str
    apply_url: str
    description_snippet: str = ""
    match_score: Optional[int] = None
    match_reason: Optional[str] = None
    provider: str = "serpapi"


class JobSearchResponse(BaseModel):
    jobs: List[JobListing]
    inferred_query: Optional[str] = None
    inferred_skills: List[str] = Field(default_factory=list)
    sources_used: List[str] = Field(default_factory=list)


class JobMatchRequest(BaseModel):
    cv_data: Optional[Dict[str, Any]] = None
    cv_text: Optional[str] = None
    location: str = ""
    remote_only: bool = False
    employment_type: str = ""
    query: str = ""
    mode: Literal["match", "custom"] = "match"


class LearningResource(BaseModel):
    title: str
    url: str
    source: str
    type: Literal["video", "docs", "course", "article"] = "article"
    snippet: str = ""


class MissingSkillItem(BaseModel):
    skill: str
    priority: Literal["critical", "high", "medium"] = "high"
    reason: str = ""
    resources: List[LearningResource] = Field(default_factory=list)


class RoadmapWeek(BaseModel):
    week: int
    title: str
    focus_skills: List[str] = Field(default_factory=list)
    topics: List[str] = Field(default_factory=list)
    mini_project: str = ""
    estimated_hours: int = 10
    resources: List[LearningResource] = Field(default_factory=list)


class RoadmapRequest(BaseModel):
    target_role: str = Field(..., min_length=2)
    job_description: Optional[str] = None
    current_skills: List[str] = Field(default_factory=list)
    cv_data: Optional[Dict[str, Any]] = None
    cv_text: Optional[str] = None


class RoadmapResponse(BaseModel):
    target_role: str
    readiness_score: int = Field(..., ge=0, le=100)
    summary: str = ""
    matched_skills: List[str] = Field(default_factory=list)
    skills_have: List[str] = Field(default_factory=list)
    missing_skills: List[MissingSkillItem] = Field(default_factory=list)
    weekly_plan: List[RoadmapWeek] = Field(default_factory=list)


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatContext(BaseModel):
    cv_data: Optional[Dict[str, Any]] = None
    latest_ats_score: Optional[int] = None
    ats_weaknesses: List[str] = Field(default_factory=list)
    missing_skills: List[str] = Field(default_factory=list)
    target_role: Optional[str] = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    history: List[ChatMessage] = Field(default_factory=list)
    context: Optional[ChatContext] = None
    session_id: Optional[str] = "default"


class ChatResponse(BaseModel):
    reply: str
    suggested_followups: List[str] = Field(default_factory=list)
