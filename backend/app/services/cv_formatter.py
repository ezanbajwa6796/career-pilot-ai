from typing import Any, Dict, List


def _skill_item_name(item: Any) -> str:
    if isinstance(item, dict):
        return str(item.get("name") or item.get("skill") or "").strip()
    return str(item or "").strip()


def cv_data_to_text(cv_data: Dict[str, Any]) -> str:
    """Convert structured CV JSON into a clean plain-text representation."""
    if not cv_data:
        return ""

    lines: List[str] = []
    personal = cv_data.get("personalInfo") or cv_data.get("personal_info") or {}
    if isinstance(personal, dict):
        name = personal.get("fullName") or personal.get("full_name") or ""
        title = personal.get("jobTitle") or personal.get("job_title") or ""
        contact_parts = [
            personal.get("email", ""),
            personal.get("phone", ""),
            personal.get("location", ""),
            personal.get("linkedin", ""),
            personal.get("github", ""),
            personal.get("website", ""),
            personal.get("behance", ""),
        ]
        contact = " | ".join([c for c in contact_parts if c])
        if name:
            lines.append(name)
        if title:
            lines.append(title)
        if contact:
            lines.append(contact)

    summary = cv_data.get("summary") or ""
    if summary:
        lines.append("\nPROFESSIONAL SUMMARY")
        lines.append(str(summary))

    experience = cv_data.get("experience") or []
    if experience:
        lines.append("\nWORK EXPERIENCE")
        for exp in experience:
            if not isinstance(exp, dict):
                continue
            header = " - ".join(
                [p for p in [exp.get("role"), exp.get("company"), exp.get("location")] if p]
            )
            dates = " to ".join(
                [p for p in [exp.get("startDate"), exp.get("endDate") or ("Present" if exp.get("current") else "")] if p]
            )
            if header:
                lines.append(f"{header} ({dates})" if dates else header)
            bullets = exp.get("bullets") or []
            if isinstance(bullets, str):
                bullets = [b.strip() for b in bullets.split("\n") if b.strip()]
            for b in bullets:
                if b:
                    lines.append(f"  - {b}")

    projects = cv_data.get("projects") or []
    if projects:
        lines.append("\nPROJECTS")
        for proj in projects:
            if not isinstance(proj, dict):
                continue
            name = proj.get("name", "")
            tech = proj.get("techStack") or proj.get("technologies") or ""
            if name:
                lines.append(f"{name} ({tech})" if tech else name)
            if proj.get("description"):
                lines.append(f"  - {proj.get('description')}")
            for b in proj.get("bullets") or []:
                if b:
                    lines.append(f"  - {b}")

    education = cv_data.get("education") or []
    if education:
        lines.append("\nEDUCATION")
        for edu in education:
            if not isinstance(edu, dict):
                continue
            deg = " - ".join([p for p in [edu.get("degree"), edu.get("school")] if p])
            year = edu.get("graduationYear") or edu.get("endDate") or ""
            gpa = f" | GPA: {edu.get('gpa')}" if edu.get("gpa") else ""
            if deg:
                lines.append(f"{deg} ({year}){gpa}" if year else f"{deg}{gpa}")

    skills = cv_data.get("skills") or []
    if skills:
        lines.append("\nSKILLS")
        if isinstance(skills, list):
            flat_skills: List[str] = []
            for s in skills:
                if isinstance(s, dict):
                    items = s.get("items") or s.get("skills") or []
                    cat = s.get("category") or ""
                    names = [_skill_item_name(it) for it in items if _skill_item_name(it)]
                    if names:
                        flat_skills.append(f"{cat}: {', '.join(names)}" if cat else ", ".join(names))
                    elif s.get("name"):
                        flat_skills.append(str(s["name"]))
                elif isinstance(s, str):
                    flat_skills.append(s)
            lines.append(" | ".join(flat_skills))
        elif isinstance(skills, str):
            lines.append(skills)

    languages = cv_data.get("languages") or []
    if languages:
        lang_strs = []
        for l in languages:
            if isinstance(l, dict) and l.get("name"):
                prof = f" ({l.get('level')})" if l.get("level") else ""
                lang_strs.append(f"{l['name']}{prof}")
            elif isinstance(l, str) and l.strip():
                lang_strs.append(l.strip())
        if lang_strs:
            lines.append("\nLANGUAGES")
            lines.append(", ".join(lang_strs))

    certs = cv_data.get("certifications") or []
    if certs:
        lines.append("\nCERTIFICATIONS")
        for c in certs:
            if isinstance(c, dict):
                title = " - ".join([p for p in [c.get("name"), c.get("issuer"), c.get("year")] if p])
                if title:
                    lines.append(f"  - {title}")
            elif isinstance(c, str) and c.strip():
                lines.append(f"  - {c.strip()}")

    return "\n".join(lines).strip()


def extract_skills_from_cv_data(cv_data: Dict[str, Any]) -> List[str]:
    """Extract a deduplicated flat list of skill strings from structured CV JSON."""
    if not cv_data:
        return []
    found: List[str] = []
    skills = cv_data.get("skills") or []
    if isinstance(skills, list):
        for s in skills:
            if isinstance(s, dict):
                items = s.get("items") or s.get("skills") or []
                if isinstance(items, str):
                    items = [x.strip() for x in items.split(",") if x.strip()]
                for item in items:
                    name = _skill_item_name(item)
                    if name:
                        found.append(name)
                if s.get("name"):
                    found.append(str(s["name"]).strip())
            elif isinstance(s, str) and s.strip():
                for part in s.split(","):
                    if part.strip():
                        found.append(part.strip())
    elif isinstance(skills, str):
        for part in skills.split(","):
            if part.strip():
                found.append(part.strip())

    seen = set()
    unique: List[str] = []
    for item in found:
        low = item.lower()
        if low not in seen:
            seen.add(low)
            unique.append(item)
    return unique
