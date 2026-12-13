import asyncio
import hashlib
import logging
import os
import re
from typing import Any, Dict, List, Optional, Tuple
import httpx

from app.config import settings

logger = logging.getLogger("careerpilot.jobs")


def _format_exc(exc: Exception) -> str:
    msg = str(exc).strip()
    return f"{type(exc).__name__}: {msg}" if msg else repr(exc)


def _make_job_id(title: str, company: str, url: str) -> str:
    raw = f"{title}|{company}|{url}".lower().encode("utf-8")
    return hashlib.sha1(raw).hexdigest()[:14]


def _format_jsearch_salary(item: Dict[str, Any]) -> Optional[str]:
    min_sal = item.get("job_min_salary")
    max_sal = item.get("job_max_salary")
    currency = item.get("job_salary_currency") or "USD"
    period = item.get("job_salary_period") or ""
    if min_sal and max_sal:
        return f"{currency} {int(min_sal):,} - {int(max_sal):,} {period}".strip()
    if min_sal:
        return f"{currency} {int(min_sal):,}+ {period}".strip()
    if max_sal:
        return f"Up to {currency} {int(max_sal):,} {period}".strip()
    return None


def _detect_platform(publisher: Optional[str], url: Optional[str]) -> str:
    text = f"{publisher or ''} {url or ''}".lower()
    if "linkedin.com" in text or "linkedin" in text:
        return "LinkedIn"
    if "indeed" in text:
        return "Indeed"
    if "glassdoor" in text:
        return "Glassdoor"
    if "ziprecruiter" in text:
        return "ZipRecruiter"
    if "greenhouse" in text:
        return "Greenhouse"
    if "lever.co" in text or "apply.lever" in text:
        return "Lever"
    if "workday" in text:
        return "Workday"
    if "wellfound" in text or "angel.co" in text:
        return "Wellfound"
    if publisher:
        cleaned = re.sub(r"^(Apply on|via)\s+", "", publisher.strip(), flags=re.IGNORECASE)
        if cleaned:
            return cleaned
    return "Company Site"


def _parse_linkedin_organic_title(raw_title: str, snippet: str = "") -> Tuple[str, str]:
    """Parse LinkedIn job post titles like 'Company hiring Role in Loc | LinkedIn' or 'Role - Company | LinkedIn'."""
    cleaned = re.sub(r"\s*\|\s*LinkedIn.*$", "", raw_title or "", flags=re.IGNORECASE).strip()
    cleaned = re.sub(r"^(Jobs\s*[-–|:]\s*|\s*[-–|:]\s*Jobs$)", "", cleaned, flags=re.IGNORECASE).strip()

    # Pattern 1: "Acme Corp hiring Senior Engineer in San Francisco, CA"
    hiring_match = re.match(r"^(.+?)\s+hiring\s+(.+?)(?:\s+in\s+(.+))?$", cleaned, flags=re.IGNORECASE)
    if hiring_match:
        company = hiring_match.group(1).strip()
        role = hiring_match.group(2).strip()
        return role or cleaned, company or "LinkedIn Employer"

    # Pattern 2: "Senior Engineer at Acme Corp"
    at_match = re.match(r"^(.+?)\s+at\s+(.+?)(?:\s+-\s+.*)?$", cleaned, flags=re.IGNORECASE)
    if at_match:
        return at_match.group(1).strip(), at_match.group(2).strip()

    # Pattern 3: "Senior Engineer - Acme Corp"
    if " - " in cleaned:
        parts = [p.strip() for p in cleaned.split(" - ") if p.strip() and p.strip().lower() != "jobs"]
        if len(parts) >= 2:
            return parts[0], parts[1]

    return cleaned or "LinkedIn Job Opening", "LinkedIn Employer"


async def _fetch_serpapi_linkedin_jobs(
    query: str,
    location: str = "",
    remote_only: bool = False,
) -> List[Dict[str, Any]]:
    """Parallel SerpApi Google search targeting direct LinkedIn job posts (linkedin.com/jobs/view)."""
    api_key = (os.getenv("SERPAPI_API_KEY") or settings.SERPAPI_API_KEY or "").strip()
    if not api_key:
        return []

    clean_query = " ".join(query.strip().split())
    clean_loc = location.strip()
    is_remote = remote_only or clean_loc.lower() == "remote"

    q_parts = [f'site:linkedin.com/jobs/view "{clean_query}"']
    if is_remote:
        q_parts.append("remote")
    elif clean_loc:
        q_parts.append(clean_loc)

    params: Dict[str, Any] = {
        "engine": "google",
        "q": " ".join(q_parts),
        "tbs": "qdr:m",
        "num": 10,
        "api_key": api_key,
        "hl": "en",
    }

    async with httpx.AsyncClient(timeout=18.0) as client:
        resp = await client.get("https://serpapi.com/search.json", params=params)
        resp.raise_for_status()
        data = resp.json()

    if data.get("error"):
        logger.warning("SerpApi LinkedIn search error: %s", data["error"])
        return []

    results: List[Dict[str, Any]] = []
    for item in data.get("organic_results") or []:
        link = item.get("link") or ""
        if "linkedin.com/jobs" not in link.lower():
            continue

        raw_title = item.get("title") or ""
        snippet = (item.get("snippet") or "").replace("\n", " ").strip()
        role_title, company = _parse_linkedin_organic_title(raw_title, snippet)

        loc_str = "Remote" if is_remote else (clean_loc or "See LinkedIn Post")
        loc_in_title = re.search(r"\s+in\s+([A-Za-z0-9,\s]+)$", re.sub(r"\s*\|\s*LinkedIn.*$", "", raw_title, flags=re.IGNORECASE))
        if loc_in_title and not is_remote:
            loc_str = loc_in_title.group(1).strip()

        results.append(
            {
                "id": _make_job_id(role_title, company, link),
                "title": role_title,
                "company": company,
                "company_logo": None,
                "location": loc_str,
                "is_remote": is_remote or ("remote" in f"{raw_title} {snippet}".lower()),
                "employment_type": "Full-time",
                "salary": None,
                "posted_at": item.get("date") or "Recent",
                "platform": "LinkedIn",
                "source": "LinkedIn",
                "is_linkedin": True,
                "post_url": link,
                "apply_url": link,
                "description_snippet": (snippet[:240] + "...") if len(snippet) > 240 else snippet,
                "match_score": None,
                "match_reason": None,
                "provider": "serpapi_linkedin",
            }
        )
    return results


async def _fetch_jsearch_jobs(
    query: str,
    location: str = "",
    remote_only: bool = False,
    employment_type: str = "",
) -> List[Dict[str, Any]]:
    api_key = (os.getenv("RAPIDAPI_KEY") or settings.RAPIDAPI_KEY or "").strip()
    if not api_key:
        return []

    clean_loc = location.strip()
    full_query = f"{query.strip()} in {clean_loc}".strip() if clean_loc and clean_loc.lower() != "remote" else query.strip()
    params: Dict[str, Any] = {
        "query": full_query,
        "page": "1",
        "num_pages": "1",
    }
    if remote_only or clean_loc.lower() == "remote":
        params["remote_jobs_only"] = "true"
    if employment_type:
        emp_map = {
            "full-time": "FULLTIME",
            "fulltime": "FULLTIME",
            "part-time": "PARTTIME",
            "parttime": "PARTTIME",
            "contract": "CONTRACTOR",
            "contractor": "CONTRACTOR",
            "internship": "INTERN",
            "intern": "INTERN",
        }
        mapped = emp_map.get(employment_type.lower().strip())
        if mapped:
            params["employment_types"] = mapped

    headers = {
        "x-rapidapi-key": api_key,
        "x-rapidapi-host": "jsearch.p.rapidapi.com",
    }

    async with httpx.AsyncClient(timeout=8.0) as client:
        resp = await client.get("https://jsearch.p.rapidapi.com/search", params=params, headers=headers)
        if resp.status_code in (401, 403, 404, 429) or resp.status_code >= 400:
            logger.info("JSearch skipped (HTTP %s); using active job providers.", resp.status_code)
            return []
        payload = resp.json()

    results: List[Dict[str, Any]] = []
    for item in payload.get("data") or []:
        title = item.get("job_title") or "Untitled Role"
        company = item.get("employer_name") or "Unknown Company"
        city = item.get("job_city") or ""
        state = item.get("job_state") or ""
        country = item.get("job_country") or ""
        loc_parts = [p for p in [city, state, country] if p]
        is_remote = bool(item.get("job_is_remote"))
        loc_str = ", ".join(loc_parts) if loc_parts else ("Remote" if is_remote else "Location unspecified")
        post_url = item.get("job_apply_link") or item.get("job_google_link") or "#"
        platform = _detect_platform(item.get("job_publisher"), post_url)
        is_linkedin = platform == "LinkedIn" or "linkedin.com" in post_url.lower()
        desc = (item.get("job_description") or "").replace("\n", " ").strip()
        snippet = (desc[:240] + "...") if len(desc) > 240 else desc

        results.append(
            {
                "id": item.get("job_id") or _make_job_id(title, company, post_url),
                "title": title,
                "company": company,
                "company_logo": item.get("employer_logo"),
                "location": loc_str,
                "is_remote": is_remote,
                "employment_type": (item.get("job_employment_type") or "FULLTIME").title().replace("Fulltime", "Full-time"),
                "salary": _format_jsearch_salary(item),
                "posted_at": item.get("job_posted_at_datetime_utc") or "Recent",
                "platform": platform,
                "source": platform,
                "is_linkedin": is_linkedin,
                "post_url": post_url,
                "apply_url": post_url,
                "description_snippet": snippet,
                "match_score": None,
                "match_reason": None,
                "provider": "jsearch",
            }
        )
    return results


async def _fetch_serpapi_jobs(
    query: str,
    location: str = "",
    remote_only: bool = False,
) -> List[Dict[str, Any]]:
    api_key = (os.getenv("SERPAPI_API_KEY") or settings.SERPAPI_API_KEY or "").strip()
    if not api_key:
        raise RuntimeError("SERPAPI_API_KEY is missing in backend/.env")

    clean_query = " ".join(query.strip().split())
    clean_loc = location.strip()
    is_remote_req = remote_only or clean_loc.lower() == "remote"

    if is_remote_req and "remote" not in clean_query.lower():
        clean_query = f"{clean_query} remote".strip()

    params: Dict[str, Any] = {
        "engine": "google_jobs",
        "q": clean_query,
        "api_key": api_key,
        "hl": "en",
    }
    if clean_loc and clean_loc.lower() != "remote":
        params["location"] = clean_loc

    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.get("https://serpapi.com/search.json", params=params)
        resp.raise_for_status()
        data = resp.json()

    if data.get("error"):
        err_msg = str(data["error"]).strip()
        logger.error("SerpApi Google Jobs error for q=%r: %s", clean_query, err_msg)
        if "location" in params and "location" in err_msg.lower():
            params.pop("location", None)
            params["q"] = f"{clean_query} {clean_loc}".strip()
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp2 = await client.get("https://serpapi.com/search.json", params=params)
                resp2.raise_for_status()
                data = resp2.json()
            if data.get("error"):
                raise RuntimeError(f"SerpApi error: {data['error']}")
        else:
            raise RuntimeError(f"SerpApi error: {err_msg}")

    jobs_raw = data.get("jobs_results") or []
    results: List[Dict[str, Any]] = []
    for item in jobs_raw:
        title = item.get("title") or "Untitled Role"
        company = item.get("company_name") or "Unknown Company"
        loc_str = item.get("location") or ("Remote" if is_remote_req else "Unspecified")
        is_remote = "remote" in loc_str.lower() or "work from home" in str(item.get("extensions", "")).lower()

        apply_options = item.get("apply_options") or []
        post_url = "#"
        publisher = item.get("via") or ""
        is_linkedin = False

        # Prioritize LinkedIn direct URL if present anywhere in apply_options
        if isinstance(apply_options, list) and apply_options:
            linkedin_opt = next(
                (
                    opt
                    for opt in apply_options
                    if isinstance(opt, dict) and "linkedin.com" in str(opt.get("link") or "").lower()
                ),
                None,
            )
            if linkedin_opt:
                post_url = linkedin_opt.get("link") or "#"
                publisher = "LinkedIn"
                is_linkedin = True
            elif isinstance(apply_options[0], dict):
                post_url = apply_options[0].get("link") or "#"
                publisher = apply_options[0].get("title") or publisher

        if post_url == "#" and item.get("share_link"):
            post_url = item.get("share_link")

        platform = "LinkedIn" if is_linkedin else _detect_platform(publisher, post_url)
        if platform == "LinkedIn":
            is_linkedin = True

        detected_ext = item.get("detected_extensions") or {}
        emp_type = detected_ext.get("schedule_type") or "Full-time"
        salary = detected_ext.get("salary")
        posted = detected_ext.get("posted_at") or "Recent"

        desc = (item.get("description") or "").replace("\n", " ").strip()
        snippet = (desc[:240] + "...") if len(desc) > 240 else desc

        results.append(
            {
                "id": item.get("job_id") or _make_job_id(title, company, post_url),
                "title": title,
                "company": company,
                "company_logo": item.get("thumbnail"),
                "location": loc_str,
                "is_remote": is_remote,
                "employment_type": emp_type,
                "salary": salary,
                "posted_at": posted,
                "platform": platform,
                "source": platform,
                "is_linkedin": is_linkedin,
                "post_url": post_url,
                "apply_url": post_url,
                "description_snippet": snippet,
                "match_score": None,
                "match_reason": None,
                "provider": "serpapi",
            }
        )
    return results


async def _fetch_public_fallback_jobs(
    query: str,
    location: str = "",
    remote_only: bool = False,
) -> List[Dict[str, Any]]:
    """Free public live job feeds (Remotive + Arbeitnow) used only when primary APIs yield sparse results."""
    clean_query = " ".join(query.strip().split())
    if not clean_query:
        return []
    tokens = [t.lower() for t in re.findall(r"[a-zA-Z0-9+#]{2,}", clean_query)]
    results: List[Dict[str, Any]] = []

    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            rem_resp = await client.get(
                "https://remotive.com/api/remote-jobs",
                params={"search": clean_query, "limit": 10},
            )
            if rem_resp.status_code == 200:
                for item in (rem_resp.json().get("jobs") or [])[:10]:
                    title = item.get("title") or "Untitled Role"
                    company = item.get("company_name") or "Remote Employer"
                    url = item.get("url") or "#"
                    cand_loc = item.get("candidate_required_location") or "Remote"
                    if location and not remote_only and location.lower() not in cand_loc.lower() and "worldwide" not in cand_loc.lower():
                        continue
                    desc = re.sub(r"<[^>]+>", " ", item.get("description") or "").strip()
                    desc = " ".join(desc.split())
                    results.append(
                        {
                            "id": f"rem-{item.get('id') or _make_job_id(title, company, url)}",
                            "title": title,
                            "company": company,
                            "company_logo": item.get("company_logo"),
                            "location": cand_loc,
                            "is_remote": True,
                            "employment_type": (item.get("job_type") or "Full-time").replace("_", "-").title(),
                            "salary": item.get("salary") or None,
                            "posted_at": (item.get("publication_date") or "Recent")[:10],
                            "platform": "Remotive",
                            "source": "Remotive",
                            "is_linkedin": False,
                            "post_url": url,
                            "apply_url": url,
                            "description_snippet": (desc[:240] + "...") if len(desc) > 240 else desc,
                            "match_score": None,
                            "match_reason": None,
                            "provider": "remotive",
                        }
                    )
        except Exception as exc:
            logger.info("Remotive fallback skipped: %s", _format_exc(exc))

        if len(results) < 5:
            try:
                arb_resp = await client.get("https://www.arbeitnow.com/api/job-board-api")
                if arb_resp.status_code == 200:
                    for item in arb_resp.json().get("data") or []:
                        title = item.get("title") or ""
                        tags = " ".join(item.get("tags") or [])
                        haystack = f"{title} {tags}".lower()
                        if tokens and not any(tok in haystack for tok in tokens):
                            continue
                        if remote_only and not item.get("remote"):
                            continue
                        loc_str = item.get("location") or ("Remote" if item.get("remote") else "Europe")
                        if location and not remote_only and location.lower() not in loc_str.lower():
                            continue
                        url = item.get("url") or "#"
                        company = item.get("company_name") or "Employer"
                        desc = re.sub(r"<[^>]+>", " ", item.get("description") or "").strip()
                        desc = " ".join(desc.split())
                        results.append(
                            {
                                "id": f"arb-{item.get('slug') or _make_job_id(title, company, url)}",
                                "title": title,
                                "company": company,
                                "company_logo": None,
                                "location": loc_str,
                                "is_remote": bool(item.get("remote")),
                                "employment_type": ", ".join(item.get("job_types") or []) or "Full-time",
                                "salary": None,
                                "posted_at": "Recent",
                                "platform": "Arbeitnow",
                                "source": "Arbeitnow",
                                "is_linkedin": False,
                                "post_url": url,
                                "apply_url": url,
                                "description_snippet": (desc[:240] + "...") if len(desc) > 240 else desc,
                                "match_score": None,
                                "match_reason": None,
                                "provider": "arbeitnow",
                            }
                        )
                        if len(results) >= 12:
                            break
            except Exception as exc:
                logger.info("Arbeitnow fallback skipped: %s", _format_exc(exc))

    return results


async def search_live_jobs(
    query: str,
    location: str = "",
    remote_only: bool = False,
    employment_type: str = "",
) -> Tuple[List[Dict[str, Any]], List[str]]:
    """Fetch live LinkedIn & multi-platform jobs via SerpApi (LinkedIn + Google Jobs), JSearch, and public feeds."""
    sources_used: List[str] = []
    errors: List[str] = []

    async def _run_linkedin() -> List[Dict[str, Any]]:
        try:
            return await _fetch_serpapi_linkedin_jobs(query, location, remote_only)
        except Exception as exc:
            logger.info("SerpApi LinkedIn search skipped: %s", _format_exc(exc))
            return []

    async def _run_jsearch() -> List[Dict[str, Any]]:
        try:
            return await _fetch_jsearch_jobs(query, location, remote_only, employment_type)
        except Exception as exc:
            logger.info("JSearch skipped (%s); using active job providers.", _format_exc(exc))
            return []

    async def _run_serpapi() -> List[Dict[str, Any]]:
        try:
            return await _fetch_serpapi_jobs(query, location, remote_only)
        except Exception as exc:
            msg = _format_exc(exc)
            logger.warning("SerpApi Google Jobs skipped (%s)", msg)
            errors.append(f"SerpApi: {msg}")
            return []

    linkedin_res, jsearch_res, serpapi_res = await asyncio.gather(
        _run_linkedin(), _run_jsearch(), _run_serpapi()
    )

    combined: List[Dict[str, Any]] = []
    if linkedin_res:
        sources_used.append("LinkedIn Direct")
        combined.extend(linkedin_res)
    if serpapi_res:
        sources_used.append("Google Jobs")
        combined.extend(serpapi_res)
    if jsearch_res:
        sources_used.append("JSearch")
        combined.extend(jsearch_res)

    if len(combined) < 3:
        fallback_res = await _fetch_public_fallback_jobs(query, location, remote_only)
        if fallback_res:
            sources_used.append("Public Job Feeds")
            combined.extend(fallback_res)

    # Deduplicate by post_url or normalized (title, company)
    seen_urls = set()
    seen_pairs = set()
    deduped: List[Dict[str, Any]] = []
    for job in combined:
        url_key = job["post_url"].strip().lower()
        pair_key = (job["title"].strip().lower(), job["company"].strip().lower())
        if (url_key != "#" and url_key in seen_urls) or pair_key in seen_pairs:
            continue
        if url_key != "#":
            seen_urls.add(url_key)
        seen_pairs.add(pair_key)
        deduped.append(job)

    if employment_type and deduped:
        emp_low = employment_type.lower().replace("-", "")
        filtered = [j for j in deduped if emp_low in j["employment_type"].lower().replace("-", "")]
        if filtered:
            deduped = filtered

    if not deduped and not sources_used and errors:
        raise RuntimeError(" | ".join(errors))

    return deduped[:20], sources_used
