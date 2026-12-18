import json
import re
from typing import Any, Dict, List, Optional
from fastapi import HTTPException
from groq import AsyncGroq

from app.config import settings
from app.services.cv_formatter import cv_data_to_text

_CACHED_ACTIVE_MODELS: List[str] = []


def _get_groq_client() -> AsyncGroq:
    if not settings.GROQ_API_KEY:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY is not configured in backend/.env")
    return AsyncGroq(api_key=settings.GROQ_API_KEY)


async def _get_active_chat_models(client: AsyncGroq, force_refresh: bool = False) -> List[str]:
    """Query Groq's active models list so deprecated/unavailable models never cause model_not_found crashes."""
    global _CACHED_ACTIVE_MODELS
    if _CACHED_ACTIVE_MODELS and not force_refresh:
        return _CACHED_ACTIVE_MODELS

    excluded_substrings = ("whisper", "guard", "tts", "orpheus", "safeguard", "playai")
    try:
        resp = await client.models.list()
        ids = [
            m.id
            for m in (resp.data or [])
            if getattr(m, "active", True)
            and not any(x in m.id.lower() for x in excluded_substrings)
        ]
        if ids:
            ordered: List[str] = []
            for pref in settings.GROQ_FALLBACK_MODELS:
                if pref in ids and pref not in ordered:
                    ordered.append(pref)
            for mid in ids:
                if mid not in ordered:
                    ordered.append(mid)
            if ordered:
                _CACHED_ACTIVE_MODELS = ordered
                return _CACHED_ACTIVE_MODELS
    except Exception:
        pass

    return list(settings.GROQ_FALLBACK_MODELS)


async def _chat_completion_with_fallback(
    client: AsyncGroq,
    messages: List[Dict[str, str]],
    temperature: float = 0.3,
    max_tokens: int = 1600,
    prefer_json: bool = True,
) -> str:
    """Call Groq chat completions using verified active models with automatic fallback."""
    candidates = await _get_active_chat_models(client)
    last_error: Optional[Exception] = None

    for idx, model_name in enumerate(candidates[:4]):
        # Cap output tokens for models with lower OTPM limits (e.g., qwen3.8-27b has 1000 OTPM)
        effective_max_tokens = min(max_tokens, 900) if "qwen" in model_name.lower() else max_tokens
        try:
            kwargs: Dict[str, Any] = {
                "model": model_name,
                "messages": messages,
                "temperature": temperature,
                "max_tokens": effective_max_tokens,
            }
            if prefer_json:
                kwargs["response_format"] = {"type": "json_object"}
            completion = await client.chat.completions.create(**kwargs)
            content = (completion.choices[0].message.content or "").strip()
            if content:
                return content
        except Exception as exc:
            last_error = exc
            err_str = str(exc).lower()
            if prefer_json and ("json" in err_str or "response_format" in err_str or "failed_generation" in err_str):
                try:
                    completion = await client.chat.completions.create(
                        model=model_name,
                        messages=messages,
                        temperature=temperature,
                        max_tokens=effective_max_tokens,
                    )
                    content = (completion.choices[0].message.content or "").strip()
                    if content:
                        return content
                except Exception as exc2:
                    last_error = exc2

            if idx == 0 and ("model" in err_str or "decommissioned" in err_str or "not_found" in err_str):
                await _get_active_chat_models(client, force_refresh=True)
            continue

    raise HTTPException(status_code=502, detail=f"Groq API call failed: {str(last_error)}")


def _safe_json_loads(raw: str) -> Dict[str, Any]:
    """Robustly parse JSON from LLM output even if wrapped in markdown fences or extra prose."""
    text = (raw or "").strip()
    if not text:
        raise ValueError("Empty response from Groq")

    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if fence_match:
        fenced = fence_match.group(1).strip()
        if fenced.startswith("{"):
            text = fenced

    try:
        return json.loads(text, strict=False)
    except Exception:
        pass

    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        candidate = text[start : end + 1]
        candidate_clean = re.sub(r",\s*([}\]])", r"\1", candidate)
        try:
            return json.loads(candidate_clean, strict=False)
        except Exception:
            candidate_single = re.sub(r"(?<!\\)\n", " ", candidate_clean)
            return json.loads(candidate_single, strict=False)

    raise ValueError(f"Could not extract valid JSON object from response: {text[:180]}")


def _clamp_int(val: Any, default: int = 60, low: int = 0, high: int = 100) -> int:
    try:
        return max(low, min(high, int(float(val))))
    except Exception:
        return default


async def enhance_cv_text(
    text: str,
    section_type: str = "experience",
    role: Optional[str] = None,
    company: Optional[str] = None,
    target_role: Optional[str] = None,
) -> Dict[str, Any]:
    client = _get_groq_client()

    context_bits = []
    if role:
        context_bits.append(f"Role: {role}")
    if company:
        context_bits.append(f"Company: {company}")
    if target_role:
        context_bits.append(f"Target Role: {target_role}")
    context_str = " | ".join(context_bits) if context_bits else "General Professional"

    if section_type == "summary":
        task_instruction = (
            "Rewrite the professional summary into a crisp, high-impact, ATS-optimized 3-4 sentence executive summary. "
            "Highlight core competencies, measurable value, and alignment with modern hiring standards without fabricating numbers."
        )
    elif section_type == "project":
        task_instruction = (
            "Rewrite this project description/bullet into a strong, ATS-optimized engineering or product bullet point "
            "using a compelling action verb, clear technical stack, and outcome/impact."
        )
    else:
        task_instruction = (
            "Rewrite this work experience bullet point into a high-impact, action-verb-led, ATS-optimized resume bullet. "
            "Preserve truthfulness and use crisp phrasing."
        )

    prompt = f"""You are an expert executive resume writer and ATS optimization specialist.
Context: {context_str}
Section Type: {section_type}
Task: {task_instruction}

Original Text:
\"\"\"{text}\"\"\"

Return ONLY valid JSON matching this exact schema:
{{
  "enhanced_text": "The single best rewritten version",
  "alternatives": [
    "Alternative punchy variation 1",
    "Alternative punchy variation 2"
  ]
}}"""

    raw = await _chat_completion_with_fallback(
        client,
        messages=[
            {"role": "system", "content": "You output strictly valid JSON."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.35,
        max_tokens=700,
        prefer_json=True,
    )
    try:
        data = _safe_json_loads(raw)
        return {
            "enhanced_text": str(data.get("enhanced_text") or text).strip(),
            "alternatives": [str(a).strip() for a in (data.get("alternatives") or []) if str(a).strip()][:3],
        }
    except Exception:
        return {"enhanced_text": raw.strip() or text, "alternatives": []}


async def analyze_cv_ats(cv_text: str, job_description: Optional[str] = None) -> Dict[str, Any]:
    client = _get_groq_client()

    jd_section = (
        f"\nTarget Job Description:\n\"\"\"{job_description.strip()[:4000]}\"\"\"\n"
        if job_description and job_description.strip()
        else "\nNo specific Job Description provided; evaluate against general industry ATS best practices for the candidate's apparent role.\n"
    )

    prompt = f"""You are a senior ATS (Applicant Tracking System) engine and technical recruiter.
Analyze the following CV thoroughly and objectively. Cite actual phrases or omissions from the CV.

CV Text:
\"\"\"{cv_text[:9500]}\"\"\"
{jd_section}

Return ONLY valid JSON matching this exact schema:
{{
  "overall_score": 78,
  "grade": "B+",
  "summary": "2-3 sentence overall executive verdict",
  "breakdown": {{
    "impact": {{"score": 75, "feedback": "specific feedback on quantified impact and action verbs"}},
    "keywords": {{"score": 80, "feedback": "specific feedback on role/JD keyword density and relevance"}},
    "formatting": {{"score": 82, "feedback": "specific feedback on structure, readability, section clarity"}},
    "clarity": {{"score": 76, "feedback": "specific feedback on conciseness, grammar, signal-to-noise"}}
  }},
  "strengths": [
    {{"title": "short strength title", "detail": "specific explanation citing CV content"}}
  ],
  "weaknesses": [
    {{"title": "short weakness/red flag title", "detail": "specific explanation", "severity": "high"}}
  ],
  "actionable_fixes": [
    {{
      "section": "Experience",
      "issue": "what needs fixing",
      "suggestion": "exact action to take",
      "example_rewrite": "concrete improved wording example"
    }}
  ]
}}"""

    raw = await _chat_completion_with_fallback(
        client,
        messages=[
            {"role": "system", "content": "You are an ATS resume analyzer that outputs ONLY valid JSON."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.2,
        max_tokens=1800,
        prefer_json=True,
    )

    try:
        data = _safe_json_loads(raw)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"ATS analysis JSON parsing failed: {str(exc)}")

    raw_breakdown = data.get("breakdown") if isinstance(data.get("breakdown"), dict) else {}

    def _norm_metric(key: str) -> Dict[str, Any]:
        m = raw_breakdown.get(key)
        if isinstance(m, dict):
            return {
                "score": _clamp_int(m.get("score"), 70),
                "feedback": str(m.get("feedback") or "Evaluated against ATS standards."),
            }
        return {"score": 70, "feedback": "Evaluated against ATS standards."}

    strengths = []
    for item in data.get("strengths") or []:
        if isinstance(item, dict):
            strengths.append({"title": str(item.get("title") or "Strength"), "detail": str(item.get("detail") or "")})
        elif isinstance(item, str):
            strengths.append({"title": item, "detail": ""})

    weaknesses = []
    for item in data.get("weaknesses") or []:
        if isinstance(item, dict):
            sev = str(item.get("severity") or "medium").lower()
            if sev not in ("high", "medium", "low"):
                sev = "medium"
            weaknesses.append(
                {"title": str(item.get("title") or "Improvement Area"), "detail": str(item.get("detail") or ""), "severity": sev}
            )
        elif isinstance(item, str):
            weaknesses.append({"title": item, "detail": "", "severity": "medium"})

    fixes = []
    for item in data.get("actionable_fixes") or []:
        if isinstance(item, dict):
            fixes.append(
                {
                    "section": str(item.get("section") or "General"),
                    "issue": str(item.get("issue") or ""),
                    "suggestion": str(item.get("suggestion") or ""),
                    "example_rewrite": str(item.get("example_rewrite") or ""),
                }
            )

    return {
        "overall_score": _clamp_int(data.get("overall_score"), 70),
        "grade": str(data.get("grade") or "B"),
        "summary": str(data.get("summary") or "ATS audit completed."),
        "breakdown": {
            "impact": _norm_metric("impact"),
            "keywords": _norm_metric("keywords"),
            "formatting": _norm_metric("formatting"),
            "clarity": _norm_metric("clarity"),
        },
        "strengths": strengths,
        "weaknesses": weaknesses,
        "actionable_fixes": fixes,
    }


async def extract_job_search_intent(cv_text: str) -> Dict[str, Any]:
    client = _get_groq_client()
    prompt = f"""Analyze this CV and extract ONLY a short 2-3 word job title (e.g., "Embedded Systems Engineer" or "Full Stack Developer") and top 6 skills.
Do NOT put multiple technologies or keywords into search_query — keep search_query strictly a clean 2-3 word job title suitable for Google Jobs search.

CV Text:
\"\"\"{cv_text[:5500]}\"\"\"

Return ONLY valid JSON:
{{
  "primary_role": "Full Stack Developer",
  "search_query": "Full Stack Developer",
  "top_skills": ["skill1", "skill2", "skill3", "skill4", "skill5", "skill6"]
}}"""

    raw = await _chat_completion_with_fallback(
        client,
        messages=[
            {"role": "system", "content": "You output strictly valid JSON."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.2,
        max_tokens=350,
        prefer_json=True,
    )
    try:
        return _safe_json_loads(raw)
    except Exception:
        role_match = re.search(r"(?:Target Role|Job Title|Role|Title)\s*[:\-]\s*([^\n,|]{2,45})", cv_text, flags=re.IGNORECASE)
        extracted_role = " ".join(role_match.group(1).strip().split()[:3]) if role_match else ""
        return {"primary_role": extracted_role, "search_query": extracted_role, "top_skills": []}


async def score_jobs_against_cv(cv_text: str, jobs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    if not jobs or not cv_text.strip():
        return jobs

    client = AsyncGroq(api_key=settings.GROQ_API_KEY, timeout=16.0)
    compact_jobs = [
        {
            "id": j["id"],
            "title": j["title"],
            "company": j["company"],
            "snippet": (j.get("description_snippet") or "")[:120],
        }
        for j in jobs[:10]
    ]

    prompt = f"""Score each job 0-100 against this CV and give a 1-sentence match_reason.

CV:
\"\"\"{cv_text[:1500]}\"\"\"

Jobs:
{json.dumps(compact_jobs, ensure_ascii=False)}

Return ONLY valid JSON:
{{"matches": [{{"id": "job id", "match_score": 85, "match_reason": "concise reason"}}]}}"""

    try:
        raw = await _chat_completion_with_fallback(
            client,
            messages=[
                {"role": "system", "content": "Output compact valid JSON only."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.2,
            max_tokens=850,
            prefer_json=True,
        )
        data = _safe_json_loads(raw)
        match_map = {str(m["id"]): m for m in (data.get("matches") or []) if isinstance(m, dict) and "id" in m}
        for job in jobs:
            m = match_map.get(str(job["id"]))
            if m:
                job["match_score"] = _clamp_int(m.get("match_score"), 70)
                job["match_reason"] = str(m.get("match_reason") or "").strip()
        jobs.sort(key=lambda x: x.get("match_score") or 0, reverse=True)
        return jobs
    except Exception:
        # Keyword relevance fallback if LLM scoring times out
        cv_tokens = set(re.findall(r"[a-zA-Z0-9+#]{2,}", cv_text.lower()))
        for job in jobs:
            job_tokens = set(re.findall(r"[a-zA-Z0-9+#]{2,}", f"{job['title']} {job.get('description_snippet', '')}".lower()))
            overlap = [t for t in job_tokens & cv_tokens if len(t) > 2]
            score = min(94, 58 + len(overlap) * 6)
            job["match_score"] = score
            job["match_reason"] = (
                f"Matches CV profile via shared keywords: {', '.join(overlap[:4])}."
                if overlap
                else "Relevant role aligned with your target job title."
            )
        jobs.sort(key=lambda x: x.get("match_score") or 0, reverse=True)
        return jobs


async def generate_skill_gap_roadmap(
    target_role: str,
    current_skills: List[str],
    cv_text: str = "",
    job_description: Optional[str] = None,
) -> Dict[str, Any]:
    client = _get_groq_client()

    skills_str = ", ".join(current_skills) if current_skills else "None explicitly listed"
    jd_str = f"\nTarget Job Description:\n\"\"\"{job_description.strip()[:3000]}\"\"\"\n" if job_description else ""
    cv_str = f"\nCandidate CV Summary/Text:\n\"\"\"{cv_text[:4500]}\"\"\"\n" if cv_text else ""

    prompt = f"""You are a Principal Engineering & Career Mentor.
Perform an honest, rigorous skill-gap analysis for a candidate aiming for the target role below, and build a practical week-by-week learning roadmap (4 to 6 weeks).

Target Job Role: {target_role}
Explicit Current Skills: {skills_str}
{cv_str}
{jd_str}

Return ONLY valid JSON matching this exact schema:
{{
  "target_role": "{target_role}",
  "readiness_score": 65,
  "summary": "2-3 sentence assessment of candidate readiness and primary gaps",
  "matched_skills": ["skill candidate already has relevant to target role"],
  "missing_skills": [
    {{
      "skill": "specific missing skill or technology",
      "priority": "critical",
      "reason": "why this skill is essential for the target role"
    }}
  ],
  "weekly_plan": [
    {{
      "week": 1,
      "title": "focused weekly theme",
      "focus_skills": ["missing skill 1"],
      "topics": ["concrete topic 1", "concrete topic 2", "concrete topic 3"],
      "mini_project": "specific hands-on project to build this week to prove mastery",
      "estimated_hours": 10
    }}
  ]
}}"""

    raw = await _chat_completion_with_fallback(
        client,
        messages=[
            {"role": "system", "content": "You output strictly valid JSON."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.25,
        max_tokens=1900,
        prefer_json=True,
    )
    try:
        data = _safe_json_loads(raw)
        matched = data.get("matched_skills") or data.get("skills_have") or []
        data["matched_skills"] = [str(s).strip() for s in matched if str(s).strip()]
        data["skills_have"] = data["matched_skills"]
        return data
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Skill gap roadmap JSON parsing failed: {str(exc)}")


async def chat_with_career_copilot(
    message: str,
    history: List[Dict[str, str]],
    context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    client = _get_groq_client()

    ctx_parts: List[str] = []
    if context:
        if context.get("target_role"):
            ctx_parts.append(f"Target Role: {context['target_role']}")
        if context.get("latest_ats_score") is not None:
            ctx_parts.append(f"Latest ATS Score: {context['latest_ats_score']}/100")
        if context.get("ats_weaknesses"):
            ctx_parts.append(f"Latest ATS Weaknesses / Red Flags: {', '.join(context['ats_weaknesses'][:6])}")
        if context.get("missing_skills"):
            ctx_parts.append(f"Current Skill Gaps: {', '.join(context['missing_skills'][:10])}")
        if context.get("cv_data"):
            cv_text = cv_data_to_text(context["cv_data"])
            if cv_text:
                ctx_parts.append(f"Candidate Current CV:\n{cv_text[:4000]}")

    context_block = (
        "\n\n".join(ctx_parts)
        if ctx_parts
        else "No CV or ATS context loaded yet; invite the user to fill their CV or run an ATS scan if personalized feedback is needed."
    )

    system_prompt = f"""You are CareerPilot AI, an elite, empathetic, deeply practical AI Career Copilot.
You help users improve specific CV sections, tailor applications for target roles, prepare for technical and behavioral interviews, and close skill gaps step by step.

LIVE USER CONTEXT (automatically injected from the user's workspace):
{context_block}

Guidelines:
- Ground your advice directly in the user's CV, ATS score, weaknesses, missing skills, and target role whenever present.
- Be concrete: give exact bullet rewrites, specific interview questions with answer frameworks, or prioritized study steps.
- Format your answer in clean Markdown (bullets, bold headings). Never invent experience the user doesn't have.
- At the very end of your response, add a line `---FOLLOWUPS---` followed by 3 short suggested follow-up questions separated by `|`."""

    messages = [{"role": "system", "content": system_prompt}]
    for item in history[-10:]:
        role = item.get("role", "user")
        content = item.get("content", "")
        if role in ("user", "assistant") and content:
            messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": message})

    raw = await _chat_completion_with_fallback(
        client,
        messages=messages,
        temperature=0.45,
        max_tokens=950,
        prefer_json=False,
    )

    reply = raw.strip()
    followups = [
        "How can I strengthen my CV bullet points?",
        "What interview questions should I prepare for?",
        "Which skills should I prioritize next?",
    ]
    if "---FOLLOWUPS---" in reply:
        parts = reply.split("---FOLLOWUPS---", 1)
        reply = parts[0].strip()
        parsed_q = [q.strip("-* \n\t") for q in parts[1].split("|") if q.strip()]
        if parsed_q:
            followups = parsed_q[:3]

    return {"reply": reply, "suggested_followups": followups}


def _safe_hex(val: Any, fallback: str) -> str:
    s = str(val or "").strip()
    if re.match(r"^#[0-9a-fA-F]{6}$", s):
        return s
    return fallback


async def generate_custom_template_and_cv(
    prompt: str,
    include_cv_content: bool = True,
    current_cv: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Generate a custom CV template theme/layout config and optional tailored CV data via Groq."""
    client = _get_groq_client()

    existing_cv_snippet = ""
    if current_cv:
        existing_txt = cv_data_to_text(current_cv)
        if existing_txt:
            existing_cv_snippet = f"\nCandidate's Existing CV Info (preserve real name/email/history if present):\n\"\"\"{existing_txt[:3000]}\"\"\"\n"

    cv_instruction = ""
    if include_cv_content:
        cv_instruction = """
2. ALSO generate or tailor a complete `cv_data` JSON object matching the target role or industry implied by the prompt (if the candidate already provided real experience/details, keep their real facts and sharpen/tailor the summary, bullets, projects, and categorized skills; if empty, create a strong realistic draft for the prompted role).
`cv_data` schema:
{
  "personalInfo": { "fullName": "", "jobTitle": "", "email": "", "phone": "", "location": "", "linkedin": "", "github": "", "website": "" },
  "summary": "2-3 sentence high-impact ATS summary",
  "experience": [{ "role": "", "company": "", "location": "", "startDate": "", "endDate": "", "current": false, "bullets": ["...", "..."] }],
  "projects": [{ "name": "", "techStack": "", "link": "", "description": "", "bullets": ["..."] }],
  "education": [{ "degree": "", "school": "", "location": "", "startDate": "", "graduationYear": "", "gpa": "" }],
  "skills": [{ "category": "Core Stack", "items": [{ "name": "Skill", "level": 5 }] }],
  "languages": [{ "name": "English", "level": "Fluent" }],
  "certifications": [{ "name": "", "issuer": "", "year": "" }],
  "highlights": ["Key achievement or award"]
}"""

    llm_prompt = f"""You are a Principal Resume Designer & Executive Career Strategist.
Design a bespoke CV template configuration tailored strictly to this user request:

User Prompt: "{prompt.strip()}"
{existing_cv_snippet}

1. Choose the best matching layout & styling config (`template_config`):
- `archetype`: choose exact one from ["editorial-split", "dark-left-sidebar", "right-sidebar-exec", "top-hero-banner", "swiss-grid", "classic-ats", "bento-cards", "timeline-track", "geometric-diagonal", "tech-dev-spec"]
  (Use "classic-ats" for single-column/ATS/finance/conservative, "dark-left-sidebar" or "right-sidebar-exec" for 2-column sidebars, "top-hero-banner" or "bento-cards" for modern product/tech, "tech-dev-spec" for developer/engineering/monospace, "editorial-split" for creative/photo split, "swiss-grid" for minimalist numbered grid, "timeline-track" for milestone spine.)
- `hasPhoto`: true/false (false for ATS/conservative single-column unless photo requested)
- `photoShape`: "circle" or "rounded"
- `font`: "sans", "serif", "display", or "mono"
- `bulletStyle`: "plus", "arrow", "diamond", "square", or "disc"
- `skillMeter`: "tags", "segmented-pills", "dots", "bars", "radial", or "segmented-squares"
- `dividerStyle`: "brush", "double", "dashed", "gradient", "solid", or "thick"
- `sectionHeaderStyle`: "plain", "underline", "pill", "left-bar", or "bracket"
- `layoutVariant`: "standard", "framed", "tinted", "top-stripe", or "compact"
- `sectionOrder`: ordered list using ["summary", "experience", "projects", "skills", "education", "certifications", "highlights"]
- `palette`: valid 6-digit hex colors with dark readable text `#0f172a` and light subtle tint `#f8fafc` or similar:
  {{"primary": "#...", "accent": "#...", "light": "#...", "dark": "#...", "border": "#...", "text": "#0f172a"}}
{cv_instruction}

Return ONLY valid JSON:
{{
  "template_config": {{
    "name": "Creative Name for Template",
    "tagline": "Short 6-10 word description of this layout",
    "archetype": "bento-cards",
    "hasPhoto": true,
    "photoShape": "rounded",
    "font": "display",
    "bulletStyle": "arrow",
    "skillMeter": "tags",
    "dividerStyle": "gradient",
    "sectionHeaderStyle": "left-bar",
    "layoutVariant": "standard",
    "sectionOrder": ["summary", "skills", "experience", "projects", "education", "certifications", "highlights"],
    "palette": {{
      "primary": "#10b981",
      "accent": "#06b6d4",
      "light": "#ecfdf5",
      "dark": "#090d16",
      "border": "#a7f3d0",
      "text": "#0f172a"
    }}
  }},
  "cv_data": { "null" if not include_cv_content else "{ ... }" },
  "assistant_note": "1-sentence explanation of the generated template and tailoring choices."
}}"""

    raw = await _chat_completion_with_fallback(
        client,
        messages=[
            {"role": "system", "content": "Output strictly valid JSON matching the requested schema."},
            {"role": "user", "content": llm_prompt},
        ],
        temperature=0.35,
        max_tokens=2200,
        prefer_json=True,
    )

    try:
        parsed = _safe_json_loads(raw)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"AI template generation returned invalid JSON: {str(exc)}")

    cfg = parsed.get("template_config") or {}
    valid_archetypes = {
        "editorial-split", "dark-left-sidebar", "right-sidebar-exec", "top-hero-banner",
        "swiss-grid", "classic-ats", "bento-cards", "timeline-track",
        "geometric-diagonal", "tech-dev-spec",
    }
    archetype = cfg.get("archetype") if cfg.get("archetype") in valid_archetypes else "editorial-split"

    pal_raw = cfg.get("palette") or {}
    palette = {
        "primary": _safe_hex(pal_raw.get("primary"), "#10b981"),
        "accent": _safe_hex(pal_raw.get("accent"), "#06b6d4"),
        "light": _safe_hex(pal_raw.get("light"), "#ecfdf5"),
        "dark": _safe_hex(pal_raw.get("dark"), "#090d16"),
        "border": _safe_hex(pal_raw.get("border"), "#a7f3d0"),
        "text": _safe_hex(pal_raw.get("text"), "#0f172a"),
    }

    tpl_id = f"custom-ai-{re.sub(r'[^a-z0-9]+', '-', str(cfg.get('name') or 'design').lower()).strip('-')[:24] or 'design'}"
    valid_sections = {"summary", "experience", "projects", "skills", "education", "certifications", "highlights"}
    raw_order = [str(s).strip().lower() for s in (cfg.get("sectionOrder") or []) if str(s).strip().lower() in valid_sections]
    for sec in ["summary", "experience", "projects", "skills", "education", "certifications", "highlights"]:
        if sec not in raw_order:
            raw_order.append(sec)

    template_config = {
        "id": tpl_id,
        "name": str(cfg.get("name") or "AI Custom Design")[:60],
        "tagline": str(cfg.get("tagline") or "Generated from your custom AI prompt")[:120],
        "archetype": archetype,
        "category": "AI Generated",
        "hasPhoto": bool(cfg.get("hasPhoto", archetype != "classic-ats")),
        "photoShape": cfg.get("photoShape") if cfg.get("photoShape") in ("circle", "rounded") else "circle",
        "font": cfg.get("font") if cfg.get("font") in ("sans", "serif", "display", "mono") else "display",
        "bulletStyle": cfg.get("bulletStyle") if cfg.get("bulletStyle") in ("plus", "arrow", "diamond", "square", "disc") else "plus",
        "skillMeter": cfg.get("skillMeter") if cfg.get("skillMeter") in ("segmented-pills", "dots", "bars", "radial", "tags", "segmented-squares") else "tags",
        "dividerStyle": cfg.get("dividerStyle") if cfg.get("dividerStyle") in ("brush", "double", "dashed", "gradient", "solid", "thick") else "gradient",
        "sectionHeaderStyle": cfg.get("sectionHeaderStyle") if cfg.get("sectionHeaderStyle") in ("plain", "underline", "pill", "left-bar", "bracket") else "underline",
        "layoutVariant": cfg.get("layoutVariant") if cfg.get("layoutVariant") in ("standard", "framed", "tinted", "top-stripe", "compact") else "standard",
        "sectionOrder": raw_order,
        "palette": palette,
    }

    normalized_cv = None
    if include_cv_content and isinstance(parsed.get("cv_data"), dict):
        gen_cv = parsed["cv_data"]
        base_personal = dict((current_cv or {}).get("personalInfo") or {})
        gen_personal = dict(gen_cv.get("personalInfo") or {})
        merged_personal = {
            "fullName": base_personal.get("fullName") or gen_personal.get("fullName") or "",
            "jobTitle": gen_personal.get("jobTitle") or base_personal.get("jobTitle") or "",
            "email": base_personal.get("email") or gen_personal.get("email") or "",
            "phone": base_personal.get("phone") or gen_personal.get("phone") or "",
            "location": base_personal.get("location") or gen_personal.get("location") or "",
            "linkedin": base_personal.get("linkedin") or gen_personal.get("linkedin") or "",
            "github": base_personal.get("github") or gen_personal.get("github") or "",
            "website": base_personal.get("website") or gen_personal.get("website") or "",
            "behance": base_personal.get("behance") or "",
            "dateOfBirth": base_personal.get("dateOfBirth") or "",
            "placeOfBirth": base_personal.get("placeOfBirth") or "",
            "nationality": base_personal.get("nationality") or "",
            "drivingLicense": base_personal.get("drivingLicense") or "",
            "photoUrl": base_personal.get("photoUrl") or "",
        }
        normalized_cv = {
            "personalInfo": merged_personal,
            "summary": str(gen_cv.get("summary") or (current_cv or {}).get("summary") or ""),
            "experience": gen_cv.get("experience") if isinstance(gen_cv.get("experience"), list) else ((current_cv or {}).get("experience") or []),
            "projects": gen_cv.get("projects") if isinstance(gen_cv.get("projects"), list) else ((current_cv or {}).get("projects") or []),
            "education": gen_cv.get("education") if isinstance(gen_cv.get("education"), list) else ((current_cv or {}).get("education") or []),
            "skills": gen_cv.get("skills") if isinstance(gen_cv.get("skills"), list) else ((current_cv or {}).get("skills") or []),
            "languages": gen_cv.get("languages") if isinstance(gen_cv.get("languages"), list) else ((current_cv or {}).get("languages") or []),
            "certifications": gen_cv.get("certifications") if isinstance(gen_cv.get("certifications"), list) else ((current_cv or {}).get("certifications") or []),
            "highlights": gen_cv.get("highlights") if isinstance(gen_cv.get("highlights"), list) else ((current_cv or {}).get("highlights") or []),
        }

    return {
        "template_config": template_config,
        "cv_data": normalized_cv,
        "assistant_note": str(parsed.get("assistant_note") or "Generated custom AI layout and tailored CV structure.").strip(),
    }


async def extract_skills_from_cv_text(cv_text: str) -> Dict[str, Any]:
    """Extract candidate role and clean list of technical/domain skills from uploaded CV text."""
    client = _get_groq_client()
    prompt = f"""Extract the candidate's primary role/title and up to 16 distinct skills/technologies from this resume text.

Resume Text:
\"\"\"{cv_text[:5500]}\"\"\"

Return ONLY valid JSON:
{{
  "detected_role": "Full-Stack AI Engineer",
  "skills": ["Python", "React", "FastAPI"]
}}"""

    try:
        raw = await _chat_completion_with_fallback(
            client,
            messages=[
                {"role": "system", "content": "You output strictly valid JSON."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.15,
            max_tokens=450,
            prefer_json=True,
        )
        data = _safe_json_loads(raw)
        skills = [str(s).strip() for s in (data.get("skills") or []) if str(s).strip()]
        seen = set()
        unique_skills: List[str] = []
        for s in skills:
            if s.lower() not in seen:
                seen.add(s.lower())
                unique_skills.append(s)
        return {
            "detected_role": str(data.get("detected_role") or "").strip(),
            "skills": unique_skills[:18],
        }
    except Exception:
        # Lightweight deterministic fallback if LLM call fails
        role_match = re.search(
            r"(?:Target Role|Job Title|Role|Title)\s*[:\-]\s*([^\n,|]{2,45})",
            cv_text,
            flags=re.IGNORECASE,
        )
        return {
            "detected_role": role_match.group(1).strip() if role_match else "",
            "skills": [],
        }
