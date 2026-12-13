import asyncio
from typing import Any, Dict, List
import httpx

from app.config import settings


def _classify_resource(url: str, title: str) -> str:
    low = f"{url} {title}".lower()
    if "youtube.com" in low or "youtu.be" in low:
        return "video"
    if any(k in low for k in ["docs.", "developer.", "learn.microsoft", "react.dev", "python.org", "fastapi.tiangolo", "documentation"]):
        return "docs"
    if any(k in low for k in ["coursera", "udemy", "edx", "freecodecamp", "codecademy", "khanacademy", "pluralsight"]):
        return "course"
    return "article"


async def fetch_learning_resources_for_skill(skill: str, target_role: str = "") -> List[Dict[str, Any]]:
    """Fetch 2-3 real, clickable learning resources for a skill using SerpApi."""
    if not settings.SERPAPI_API_KEY:
        return []

    query = f"{skill} tutorial course documentation {target_role}".strip()
    params = {
        "engine": "google",
        "q": query,
        "num": 6,
        "api_key": settings.SERPAPI_API_KEY,
        "hl": "en",
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get("https://serpapi.com/search.json", params=params)
            resp.raise_for_status()
            payload = resp.json()

        resources: List[Dict[str, Any]] = []
        seen_urls = set()

        # Check video_results first if SerpApi returned any
        for vid in payload.get("video_results") or []:
            link = vid.get("link")
            if not link or link in seen_urls:
                continue
            seen_urls.add(link)
            resources.append(
                {
                    "title": vid.get("title") or f"{skill} Video Tutorial",
                    "url": link,
                    "source": vid.get("platform") or "YouTube",
                    "type": "video",
                    "snippet": vid.get("snippet") or "",
                }
            )
            if len(resources) >= 1:
                break

        for org in payload.get("organic_results") or []:
            link = org.get("link")
            if not link or link in seen_urls:
                continue
            seen_urls.add(link)
            title = org.get("title") or skill
            source = org.get("displayed_link") or org.get("source") or "Web"
            if len(source) > 38:
                source = source.split("/")[2] if "://" in source else source[:35]
            resources.append(
                {
                    "title": title,
                    "url": link,
                    "source": source,
                    "type": _classify_resource(link, title),
                    "snippet": org.get("snippet") or "",
                }
            )
            if len(resources) >= 3:
                break

        return resources[:3]
    except Exception:
        return []


async def fetch_resources_batch(skills: List[str], target_role: str = "") -> Dict[str, List[Dict[str, Any]]]:
    """Fetch SerpApi learning resources concurrently for a list of missing skills."""
    unique_skills = []
    seen = set()
    for s in skills[:8]:
        k = s.strip()
        if k and k.lower() not in seen:
            seen.add(k.lower())
            unique_skills.append(k)

    tasks = [fetch_learning_resources_for_skill(skill, target_role) for skill in unique_skills]
    results = await asyncio.gather(*tasks, return_exceptions=True)

    mapping: Dict[str, List[Dict[str, Any]]] = {}
    for skill, res in zip(unique_skills, results):
        mapping[skill] = res if isinstance(res, list) else []
    return mapping
