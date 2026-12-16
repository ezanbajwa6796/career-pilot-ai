import {
  Mail,
  Phone,
  MapPin,
  Linkedin,
  Github,
  Globe,
  Link2,
} from 'lucide-react';
import { CV_TEMPLATES, getTemplateById } from './templateCatalog';
import { normalizeSkillItem } from '../../lib/defaultCV';

export { CV_TEMPLATES, getTemplateById };

function hasContent(arr, keys) {
  if (!Array.isArray(arr) || arr.length === 0) return false;
  return arr.some((item) =>
    keys.some((k) => {
      const val = item?.[k];
      if (Array.isArray(val)) return val.some((x) => String(x || '').trim().length > 0);
      return String(val || '').trim().length > 0;
    })
  );
}

function getFontClass(font) {
  if (font === 'serif') return 'font-serif';
  if (font === 'display') return 'font-display';
  if (font === 'mono') return 'font-mono';
  return 'font-sans';
}

function flattenSkills(cvData) {
  const out = [];
  for (const grp of cvData?.skills || []) {
    for (const raw of grp?.items || []) {
      const norm = normalizeSkillItem(raw);
      if (norm.name) out.push(norm);
    }
  }
  return out;
}

function ProfileAvatar({ p, tpl, size = 'md', onDark = false, ring = false }) {
  if (!tpl.hasPhoto) return null;
  const shapeClass = tpl.photoShape === 'rounded' ? 'rounded-2xl' : 'rounded-full';
  const sizeClass =
    size === 'xl'
      ? 'w-28 h-28 text-2xl'
      : size === 'lg'
      ? 'w-24 h-24 text-xl'
      : size === 'sm'
      ? 'w-16 h-16 text-base'
      : 'w-20 h-20 text-xl';

  const initials = (p.fullName || 'CV')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const borderStyle = ring
    ? { borderWidth: '4px', borderColor: tpl.palette.primary }
    : { borderWidth: '2px', borderColor: onDark ? 'rgba(255,255,255,0.35)' : tpl.palette.primary };

  if (p.photoUrl) {
    return (
      <img
        src={p.photoUrl}
        alt={p.fullName || 'Profile'}
        className={`${sizeClass} ${shapeClass} object-cover shrink-0 shadow-sm`}
        style={borderStyle}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${shapeClass} shrink-0 flex items-center justify-center font-bold shadow-sm`}
      style={{
        ...borderStyle,
        backgroundColor: onDark ? 'rgba(255,255,255,0.14)' : tpl.palette.light,
        color: onDark ? '#ffffff' : tpl.palette.primary,
      }}
    >
      {initials || 'CV'}
    </div>
  );
}

function BulletGlyph({ style, color }) {
  if (style === 'plus') {
    return (
      <span className="font-bold mr-2 shrink-0 select-none" style={{ color }}>
        +
      </span>
    );
  }
  if (style === 'arrow') {
    return (
      <span className="font-bold mr-2 shrink-0 select-none" style={{ color }}>
        ▸
      </span>
    );
  }
  if (style === 'diamond') {
    return (
      <span className="mr-2 shrink-0 select-none text-[10px] mt-[3px]" style={{ color }}>
        ◆
      </span>
    );
  }
  if (style === 'square') {
    return (
      <span className="mr-2 shrink-0 select-none text-[10px] mt-[3px]" style={{ color }}>
        ▪
      </span>
    );
  }
  return (
    <span className="mr-2 shrink-0 select-none font-bold" style={{ color }}>
      •
    </span>
  );
}

function BulletList({ bullets, tpl }) {
  const valid = (bullets || []).filter((b) => String(b || '').trim());
  if (!valid.length) return null;
  return (
    <ul className="mt-1.5 space-y-1 text-[10.5pt] text-slate-700 leading-[1.45]">
      {valid.map((b, i) => (
        <li key={i} className="flex items-start">
          <BulletGlyph style={tpl.bulletStyle} color={tpl.palette.primary} />
          <span>{b}</span>
        </li>
      ))}
    </ul>
  );
}

function CategorizedSkillsBlock({ cvData, tpl, onDark = false }) {
  const groups = (cvData?.skills || []).filter((g) => (g.items || []).some((it) => normalizeSkillItem(it).name));
  if (!groups.length) {
    return (
      <p className={`text-[11px] italic ${onDark ? 'text-white/60' : 'text-slate-400'}`}>
        Add your skills in the editor to display them here.
      </p>
    );
  }

  const meter = tpl.skillMeter || 'segmented-pills';
  const flat = flattenSkills(cvData);

  if (meter === 'radial') {
    return (
      <div className="grid grid-cols-2 gap-2.5">
        {flat.slice(0, 8).map((sk, i) => {
          const pct = (sk.level / 5) * 100;
          const r = 14;
          const c = 2 * Math.PI * r;
          const off = c - (pct / 100) * c;
          return (
            <div key={i} className="flex items-center gap-2">
              <svg className="w-9 h-9 -rotate-90 shrink-0" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r={r} fill="none" stroke={onDark ? 'rgba(255,255,255,0.15)' : '#e2e8f0'} strokeWidth="3.5" />
                <circle
                  cx="18"
                  cy="18"
                  r={r}
                  fill="none"
                  stroke={onDark ? tpl.palette.accent : tpl.palette.primary}
                  strokeWidth="3.5"
                  strokeDasharray={c}
                  strokeDashoffset={off}
                  strokeLinecap="round"
                />
              </svg>
              <span className={`text-[11px] font-medium leading-tight ${onDark ? 'text-white/95' : 'text-slate-800'}`}>
                {sk.name}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  if (meter === 'tags') {
    return (
      <div className="space-y-2.5">
        {groups.map((grp, gi) => (
          <div key={gi}>
            {grp.category && (
              <div className={`text-[10.5px] font-bold uppercase tracking-wider mb-1 ${onDark ? 'text-white/75' : 'text-slate-500'}`}>
                {grp.category}
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              {grp.items.map((raw, i) => {
                const sk = normalizeSkillItem(raw);
                if (!sk.name) return null;
                return (
                  <span
                    key={i}
                    className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold border"
                    style={{
                      backgroundColor: onDark ? 'rgba(255,255,255,0.1)' : tpl.palette.light,
                      borderColor: onDark ? 'rgba(255,255,255,0.18)' : tpl.palette.border,
                      color: onDark ? '#ffffff' : tpl.palette.primary,
                    }}
                  >
                    {sk.name}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {groups.map((grp, gi) => (
        <div key={gi} className="space-y-2">
          {grp.category && groups.length > 1 && (
            <div className={`text-[10.5px] font-bold uppercase tracking-wider ${onDark ? 'text-white/70' : 'text-slate-500'}`}>
              {grp.category}
            </div>
          )}
          {grp.items.slice(0, 8).map((raw, i) => {
            const sk = normalizeSkillItem(raw);
            if (!sk.name) return null;
            return (
              <div key={i}>
                <div className={`text-[11.5px] font-medium mb-1 ${onDark ? 'text-white/95' : 'text-slate-800'}`}>
                  {sk.name}
                </div>
                {meter === 'dots' && (
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            n <= sk.level
                              ? onDark
                                ? tpl.palette.accent
                                : tpl.palette.primary
                              : onDark
                              ? 'rgba(255,255,255,0.15)'
                              : '#e2e8f0',
                        }}
                      />
                    ))}
                  </div>
                )}
                {meter === 'segmented-squares' && (
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className="h-2 rounded-[2px]"
                        style={{
                          backgroundColor:
                            n <= sk.level
                              ? onDark
                                ? tpl.palette.accent
                                : tpl.palette.primary
                              : onDark
                              ? 'rgba(255,255,255,0.15)'
                              : '#e2e8f0',
                        }}
                      />
                    ))}
                  </div>
                )}
                {meter === 'bars' && (
                  <div className={`h-2 rounded-full overflow-hidden ${onDark ? 'bg-white/15' : 'bg-slate-200'}`}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(sk.level / 5) * 100}%`,
                        backgroundColor: onDark ? tpl.palette.accent : tpl.palette.primary,
                      }}
                    />
                  </div>
                )}
                {(meter === 'segmented-pills' || meter === 'pills' || !['dots', 'segmented-squares', 'bars'].includes(meter)) && (
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className="h-1.5 rounded-full"
                        style={{
                          backgroundColor:
                            n <= sk.level
                              ? onDark
                                ? tpl.palette.accent
                                : tpl.palette.primary
                              : onDark
                              ? 'rgba(255,255,255,0.15)'
                              : '#e2e8f0',
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function EditorialDivider({ tpl }) {
  if (tpl.dividerStyle === 'brush') {
    return (
      <svg className="w-full h-3 mt-2.5" viewBox="0 0 400 12" preserveAspectRatio="none">
        <path d="M2 7 C90 2, 220 9, 398 5" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  if (tpl.dividerStyle === 'double') {
    return (
      <div className="mt-2.5 space-y-1">
        <div className="h-[2px] w-full" style={{ backgroundColor: tpl.palette.primary }} />
        <div className="h-[1px] w-full" style={{ backgroundColor: tpl.palette.border }} />
      </div>
    );
  }
  if (tpl.dividerStyle === 'dashed') {
    return <div className="mt-2.5 border-b-2 border-dashed" style={{ borderColor: tpl.palette.primary }} />;
  }
  if (tpl.dividerStyle === 'gradient') {
    return (
      <div
        className="mt-2.5 h-1 rounded-full"
        style={{ background: `linear-gradient(90deg, ${tpl.palette.primary}, ${tpl.palette.accent}, transparent)` }}
      />
    );
  }
  return <div className="mt-2.5 h-[3px] w-full" style={{ backgroundColor: '#0f172a' }} />;
}

function ContactInline({ p, dark = false }) {
  const items = [
    { icon: Mail, val: p.email },
    { icon: Phone, val: p.phone },
    { icon: MapPin, val: p.location },
    { icon: Linkedin, val: p.linkedin },
    { icon: Github, val: p.github },
    { icon: Globe, val: p.website },
  ].filter((x) => x.val && x.val.trim());

  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11.5px]">
      {items.map(({ icon: Icon, val }, idx) => (
        <span key={idx} className={`inline-flex items-center gap-1.5 ${dark ? 'text-white/95' : 'text-slate-600'}`}>
          <Icon className={`w-3.5 h-3.5 shrink-0 ${dark ? 'text-white/75' : 'text-slate-400'}`} />
          <span className="break-all">{val}</span>
        </span>
      ))}
    </div>
  );
}

function ExperienceBlock({ cvData, tpl, timeline = false }) {
  if (!hasContent(cvData.experience, ['role', 'company', 'bullets'])) return null;
  return (
    <div
      className={timeline ? 'space-y-4 border-l-2 pl-4 ml-1.5' : 'space-y-4'}
      style={timeline ? { borderColor: tpl.palette.border } : undefined}
    >
      {cvData.experience.map((exp, i) => {
        if (!exp.role && !exp.company && !exp.bullets?.some(Boolean)) return null;
        return (
          <div key={exp.id || i} className="relative">
            {timeline && (
              <span
                className="w-2.5 h-2.5 rounded-full absolute -left-[22px] top-1.5 border-2 border-white"
                style={{ backgroundColor: tpl.palette.primary }}
              />
            )}
            <div className="flex justify-between items-baseline text-[11px] text-slate-500 font-medium">
              <span>{[exp.startDate, exp.current ? 'Present' : exp.endDate].filter(Boolean).join(' – ')}</span>
              {exp.location && <span>{exp.location}</span>}
            </div>
            <div className="text-[12pt] font-bold mt-0.5" style={{ color: tpl.palette.primary }}>
              {exp.role || 'Role'}
              {exp.company && <span className="text-slate-900"> — {exp.company}</span>}
            </div>
            <BulletList bullets={exp.bullets} tpl={tpl} />
          </div>
        );
      })}
    </div>
  );
}

function ProjectsBlock({ cvData, tpl, cards = false }) {
  if (!hasContent(cvData.projects, ['name', 'description', 'bullets'])) return null;
  const items = cvData.projects.filter((p) => p.name || p.description);
  if (cards) {
    return (
      <div className="grid grid-cols-2 gap-3">
        {items.map((proj, i) => (
          <div
            key={proj.id || i}
            className="rounded-xl border p-3"
            style={{ backgroundColor: tpl.palette.light, borderColor: tpl.palette.border }}
          >
            <div className="font-bold text-[12.5px] text-slate-900">{proj.name}</div>
            {proj.techStack && (
              <div className="text-[10.5px] font-semibold mt-0.5" style={{ color: tpl.palette.primary }}>
                {proj.techStack}
              </div>
            )}
            {proj.description && <p className="text-[11px] text-slate-700 mt-1 leading-[1.45]">{proj.description}</p>}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-2.5">
      {items.map((proj, i) => (
        <div key={proj.id || i}>
          <div className="flex justify-between items-baseline gap-2">
            <span className="font-bold text-[12.5px] text-slate-900">
              {proj.name}
              {proj.techStack && <span className="font-normal text-slate-500"> | {proj.techStack}</span>}
            </span>
            {proj.link && <span className="text-[10.5px] text-slate-500">{proj.link}</span>}
          </div>
          {proj.description && <p className="text-[11.5px] text-slate-700 mt-0.5 leading-[1.45]">{proj.description}</p>}
          <BulletList bullets={proj.bullets} tpl={tpl} />
        </div>
      ))}
    </div>
  );
}

function HighlightsBlock({ cvData, tpl }) {
  const list = (cvData?.highlights || []).filter((h) => String(h || '').trim());
  if (!list.length) return null;
  return (
    <ul className="space-y-1 text-[10.5pt] text-slate-700 leading-[1.45]">
      {list.map((h, i) => (
        <li key={i} className="flex items-start">
          <BulletGlyph style={tpl.bulletStyle} color={tpl.palette.primary} />
          <span>{h}</span>
        </li>
      ))}
    </ul>
  );
}

function SectionHeading({ title, tpl, className = '' }) {
  const styleType = tpl.sectionHeaderStyle || 'underline';
  if (styleType === 'pill') {
    return (
      <div className={`mb-2 ${className}`}>
        <span
          className="inline-block px-3 py-0.5 rounded-full text-[11pt] font-bold uppercase tracking-wider"
          style={{
            backgroundColor: tpl.palette.light,
            color: tpl.palette.primary,
            border: `1px solid ${tpl.palette.border}`,
          }}
        >
          {title}
        </span>
      </div>
    );
  }
  if (styleType === 'left-bar') {
    return (
      <h2
        className={`text-[13pt] font-bold uppercase tracking-wider pl-2.5 border-l-4 mb-2 ${className}`}
        style={{ color: tpl.palette.primary, borderColor: tpl.palette.primary }}
      >
        {title}
      </h2>
    );
  }
  if (styleType === 'bracket') {
    return (
      <h2
        className={`text-[13pt] font-bold uppercase tracking-wider mb-2 ${className}`}
        style={{ color: tpl.palette.primary }}
      >
        <span className="opacity-60 mr-1">[</span>
        {title}
        <span className="opacity-60 ml-1">]</span>
      </h2>
    );
  }
  if (styleType === 'plain') {
    return (
      <h2
        className={`text-[13pt] font-extrabold tracking-tight mb-1.5 ${className}`}
        style={{ color: tpl.palette.primary }}
      >
        {title}
      </h2>
    );
  }
  return (
    <h2
      className={`text-[13pt] font-bold uppercase tracking-wider border-b-2 pb-0.5 mb-2 ${className}`}
      style={{ color: tpl.palette.primary, borderColor: tpl.palette.border }}
    >
      {title}
    </h2>
  );
}

function getOrderedKeys(tpl, availableKeys) {
  const order = Array.isArray(tpl?.sectionOrder) ? tpl.sectionOrder : [];
  const seen = new Set();
  const out = [];
  for (const k of order) {
    if (availableKeys.includes(k) && !seen.has(k)) {
      seen.add(k);
      out.push(k);
    }
  }
  for (const k of availableKeys) {
    if (!seen.has(k)) out.push(k);
  }
  return out;
}

/* ========================================================================== */
/* ARCHETYPE 0: MODERN ACCENT HEADER (Soft-Teal Top Header + 2-Col Body)      */
/* ========================================================================== */
function ModernAccentHeaderTemplate({ cvData, tpl }) {
  const p = cvData.personalInfo || {};

  return (
    <div className={`min-h-[295mm] bg-white text-[#111827] ${getFontClass(tpl.font)} text-[11pt] leading-[1.45] flex flex-col justify-start`}>
      {/* Soft-Teal Top Header Area */}
      <div
        className="px-9 py-7 border-b"
        style={{ backgroundColor: tpl.palette.light || '#F0FDFA', borderColor: tpl.palette.border || '#CCFBF1' }}
      >
        <div className="flex items-center justify-between gap-5">
          <div className="min-w-0 flex-1 break-words">
            <h1 className="text-[22pt] font-extrabold tracking-tight leading-[1.12] uppercase" style={{ color: '#111827' }}>
              {p.fullName || 'YOUR NAME'}
            </h1>
            <div className="text-[12.5pt] font-semibold mt-1" style={{ color: tpl.palette.primary }}>
              {p.jobTitle || 'Full-Stack AI Engineer'}
            </div>
            <div className="mt-2.5">
              <ContactInline p={p} />
            </div>
          </div>
          {tpl.hasPhoto && <ProfileAvatar p={p} tpl={tpl} size="md" ring />}
        </div>
      </div>

      {/* Two-Column Body: Skills & Education Left, Summary / Experience / Projects Right */}
      <div className="px-9 py-7 grid grid-cols-12 gap-7">
        {/* Left Column: Skills & Education */}
        <div className="col-span-4 min-w-0 flex flex-col justify-start space-y-5 break-words">
          <section>
            <SectionHeading title="Skills" tpl={tpl} />
            <CategorizedSkillsBlock cvData={cvData} tpl={tpl} />
          </section>

          {hasContent(cvData.education, ['degree', 'school']) && (
            <section>
              <SectionHeading title="Education" tpl={tpl} />
              <div className="space-y-2.5">
                {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                  <div key={edu.id || i}>
                    <div className="text-[11.5px] font-bold text-[#111827]">{edu.degree}</div>
                    <div className="text-[11px] text-[#4B5563]">
                      {[edu.school, edu.location].filter(Boolean).join(', ')}
                    </div>
                    {(edu.startDate || edu.graduationYear) && (
                      <div className="text-[10.5px] text-[#6B7280] mt-0.5">
                        {[edu.startDate, edu.graduationYear].filter(Boolean).join(' – ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {hasContent(cvData.languages, ['name']) && (
            <section>
              <SectionHeading title="Languages" tpl={tpl} />
              <div className="space-y-1 text-[11px] text-[#4B5563]">
                {cvData.languages.filter((l) => l.name).map((l, i) => (
                  <div key={i}>
                    <span className="font-semibold text-[#111827]">{l.name}</span>
                    {l.level ? ` — ${l.level}` : ''}
                  </div>
                ))}
              </div>
            </section>
          )}

          {hasContent(cvData.certifications, ['name']) && (
            <section>
              <SectionHeading title="Certifications" tpl={tpl} />
              <div className="space-y-1.5 text-[11px]">
                {cvData.certifications.filter((c) => c.name).map((c, i) => (
                  <div key={i}>
                    <div className="font-semibold text-[#111827]">{c.name}</div>
                    <div className="text-[#6B7280]">{[c.issuer, c.year].filter(Boolean).join(' • ')}</div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Summary, Experience, Projects */}
        <div className="col-span-8 min-w-0 flex flex-col justify-start space-y-5 break-words">
          {getOrderedKeys(tpl, ['summary', 'experience', 'projects', 'highlights']).map((secKey) => {
            if (secKey === 'summary' && cvData.summary?.trim()) {
              return (
                <section key="summary">
                  <SectionHeading title="Professional Summary" tpl={tpl} />
                  <p className="text-[11pt] text-[#4B5563] whitespace-pre-line leading-[1.48]">{cvData.summary}</p>
                </section>
              );
            }
            if (secKey === 'experience' && hasContent(cvData.experience, ['role', 'company', 'bullets'])) {
              return (
                <section key="experience">
                  <SectionHeading title="Work Experience" tpl={tpl} />
                  <ExperienceBlock cvData={cvData} tpl={tpl} />
                </section>
              );
            }
            if (secKey === 'projects' && hasContent(cvData.projects, ['name', 'description', 'bullets'])) {
              return (
                <section key="projects">
                  <SectionHeading title="Key Projects" tpl={tpl} />
                  <ProjectsBlock cvData={cvData} tpl={tpl} />
                </section>
              );
            }
            if (secKey === 'highlights' && (cvData.highlights || []).some((h) => String(h || '').trim())) {
              return (
                <section key="highlights">
                  <SectionHeading title="Highlights" tpl={tpl} />
                  <HighlightsBlock cvData={cvData} tpl={tpl} />
                </section>
              );
            }
            return null;
          })}
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 1: EDITORIAL SPLIT (Natural top-to-bottom spacing)               */
/* ========================================================================== */
function EditorialSplitTemplate({ cvData, tpl }) {
  const p = cvData.personalInfo || {};
  const socialLinks = [p.behance, p.website, p.github, p.linkedin].filter(Boolean);

  return (
    <div className={`min-h-[295mm] p-9 text-slate-900 ${getFontClass(tpl.font)} text-[11pt] leading-[1.45] flex flex-col justify-start space-y-5`}>
      <div className="grid grid-cols-12 gap-6 items-start">
        <div className="col-span-4 min-w-0 flex justify-center pt-1">
          <ProfileAvatar p={p} tpl={tpl} size="xl" ring />
        </div>
        <div className="col-span-8 min-w-0 break-words">
          <h1 className="text-[22pt] font-extrabold tracking-tight leading-[1.12] break-words" style={{ color: tpl.palette.primary }}>
            {p.fullName || 'YOUR NAME'}
          </h1>
          {p.jobTitle && <div className="text-[12.5pt] font-bold text-slate-900 mt-1 break-words">{p.jobTitle}</div>}
          <div className="mt-2 space-y-0.5 text-[10.5pt] text-slate-600 break-words">
            {p.location && <div>{p.location}</div>}
            <div className="flex flex-wrap gap-x-3">
              {p.phone && <span>{p.phone}</span>}
              {p.email && <span className="underline break-all">{p.email}</span>}
            </div>
            {p.linkedin && <div className="underline break-all">{p.linkedin}</div>}
          </div>
          <EditorialDivider tpl={tpl} />
        </div>
      </div>

      <div className="grid grid-cols-12 gap-7">
        {/* Left Sidebar */}
        <div className="col-span-4 min-w-0 space-y-4 break-words">
          {socialLinks.length > 0 && (
            <div>
              <h3 className="text-[13px] font-bold text-slate-900 flex items-center gap-1.5 mb-1">
                <Link2 className="w-3.5 h-3.5 text-slate-600" />
                Websites &amp; Social Links
              </h3>
              <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-slate-700 underline">
                {socialLinks.map((l, i) => (
                  <span key={i} className="break-all">{l}</span>
                ))}
              </div>
            </div>
          )}

          {(p.dateOfBirth || p.placeOfBirth || p.nationality || p.drivingLicense) && (
            <div className="space-y-2">
              {(p.dateOfBirth || p.placeOfBirth) && (
                <div>
                  <div className="text-[12px] font-bold text-slate-900">Date &bull; Place of birth</div>
                  <div className="text-[11px] text-slate-600">
                    {[p.dateOfBirth, p.placeOfBirth].filter(Boolean).join(' • ')}
                  </div>
                </div>
              )}
              {p.nationality && (
                <div>
                  <div className="text-[12px] font-bold text-slate-900">Nationality</div>
                  <div className="text-[11px] text-slate-600">{p.nationality}</div>
                </div>
              )}
              {p.drivingLicense && (
                <div>
                  <div className="text-[12px] font-bold text-slate-900">Driving License</div>
                  <div className="text-[11px] text-slate-600">{p.drivingLicense}</div>
                </div>
              )}
            </div>
          )}

          {hasContent(cvData.education, ['degree', 'school']) && (
            <div>
              <div className="text-[14px] font-bold text-slate-900 mb-1.5">Education</div>
              <div className="space-y-2">
                {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                  <div key={edu.id || i}>
                    <div className="text-[10.5px] text-slate-500">
                      {[edu.startDate, edu.graduationYear].filter(Boolean).join(' – ')}
                    </div>
                    <div className="text-[12px] font-bold text-slate-900">{edu.degree}</div>
                    <div className="text-[11px] text-slate-600">
                      {[edu.school, edu.location].filter(Boolean).join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="text-[14px] font-bold text-slate-900 mb-2">Core Competencies</div>
            <CategorizedSkillsBlock cvData={cvData} tpl={tpl} />
          </div>

          {hasContent(cvData.languages, ['name']) && (
            <div>
              <div className="text-[14px] font-bold text-slate-900 mb-1">Languages</div>
              <div className="space-y-0.5 text-[11px] text-slate-700">
                {cvData.languages.filter((l) => l.name).map((l, i) => (
                  <div key={i}>
                    <span className="font-semibold">{l.name}</span>
                    {l.level ? ` — ${l.level}` : ''}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Main Content */}
        <div className="col-span-8 min-w-0 flex flex-col justify-start space-y-4 break-words">
          {getOrderedKeys(tpl, ['summary', 'experience', 'projects', 'certifications', 'highlights']).map((secKey) => {
            if (secKey === 'summary' && cvData.summary?.trim()) {
              return (
                <section key="summary">
                  <SectionHeading title="Profile" tpl={tpl} />
                  <p className="text-[11pt] text-slate-700 whitespace-pre-line leading-[1.45]">{cvData.summary}</p>
                </section>
              );
            }
            if (secKey === 'experience' && hasContent(cvData.experience, ['role', 'company', 'bullets'])) {
              return (
                <section key="experience">
                  <SectionHeading title="Employment History" tpl={tpl} />
                  <ExperienceBlock cvData={cvData} tpl={tpl} />
                </section>
              );
            }
            if (secKey === 'projects' && hasContent(cvData.projects, ['name', 'description', 'bullets'])) {
              return (
                <section key="projects">
                  <SectionHeading title="Key Projects & Achievements" tpl={tpl} />
                  <ProjectsBlock cvData={cvData} tpl={tpl} />
                </section>
              );
            }
            if (secKey === 'certifications' && hasContent(cvData.certifications, ['name'])) {
              return (
                <section key="certifications">
                  <SectionHeading title="Certifications & Courses" tpl={tpl} />
                  <div className="grid grid-cols-2 gap-2">
                    {cvData.certifications.filter((c) => c.name).map((c, i) => (
                      <div key={i} className="text-[11px] rounded-lg px-2.5 py-1.5 border" style={{ borderColor: tpl.palette.border, backgroundColor: tpl.palette.light }}>
                        <div className="font-bold text-slate-900">{c.name}</div>
                        <div className="text-slate-600">{[c.issuer, c.year].filter(Boolean).join(' • ')}</div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            }
            if (secKey === 'highlights' && (cvData.highlights || []).some((h) => String(h || '').trim())) {
              return (
                <section key="highlights">
                  <SectionHeading title="Professional Highlights" tpl={tpl} />
                  <HighlightsBlock cvData={cvData} tpl={tpl} />
                </section>
              );
            }
            return null;
          })}
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 2 & 3: LEFT OR RIGHT COLORED SIDEBAR                             */
/* ========================================================================== */
function SidebarArchetype({ cvData, tpl, side = 'left' }) {
  const p = cvData.personalInfo || {};

  const Rail = (
    <div
      className="col-span-4 min-w-0 p-7 text-white flex flex-col justify-start space-y-5 break-words"
      style={{ backgroundColor: tpl.palette.dark }}
    >
      <div className="flex flex-col items-start gap-3 min-w-0">
        <ProfileAvatar p={p} tpl={tpl} size="md" onDark />
        <div className="min-w-0 w-full">
          <h1 className="text-[22pt] font-extrabold tracking-tight leading-[1.12] text-white break-words">
            {p.fullName || 'YOUR NAME'}
          </h1>
          {p.jobTitle && (
            <div className="text-[11.5pt] font-semibold mt-1 break-words" style={{ color: tpl.palette.accent }}>
              {p.jobTitle}
            </div>
          )}
        </div>
      </div>

      <div>
        <h3 className="text-[12px] font-bold uppercase tracking-widest border-b border-white/20 pb-1 mb-2 text-white/85">
          Contact
        </h3>
        <div className="space-y-1 text-[11px] text-white/90">
          {p.email && <div className="break-all">{p.email}</div>}
          {p.phone && <div>{p.phone}</div>}
          {p.location && <div>{p.location}</div>}
          {p.linkedin && <div className="break-all text-white/80">{p.linkedin}</div>}
          {p.github && <div className="break-all text-white/80">{p.github}</div>}
          {p.website && <div className="break-all text-white/80">{p.website}</div>}
        </div>
      </div>

      <div>
        <h3 className="text-[12px] font-bold uppercase tracking-widest border-b border-white/20 pb-1 mb-2 text-white/85">
          Technical Skills
        </h3>
        <CategorizedSkillsBlock cvData={cvData} tpl={tpl} onDark />
      </div>

      {hasContent(cvData.education, ['degree', 'school']) && (
        <div>
          <h3 className="text-[12px] font-bold uppercase tracking-widest border-b border-white/20 pb-1 mb-2 text-white/85">
            Education
          </h3>
          <div className="space-y-2 text-[11px]">
            {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
              <div key={i}>
                <div className="font-bold text-[12px] text-white">{edu.degree}</div>
                <div className="text-white/85">{edu.school}</div>
                <div className="text-white/65">{edu.graduationYear}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {hasContent(cvData.languages, ['name']) && (
        <div>
          <h3 className="text-[12px] font-bold uppercase tracking-widest border-b border-white/20 pb-1 mb-1.5 text-white/85">
            Languages
          </h3>
          <div className="space-y-0.5 text-[11px] text-white/90">
            {cvData.languages.filter((l) => l.name).map((l, i) => (
              <div key={i}>
                {l.name} {l.level ? `• ${l.level}` : ''}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const Main = (
    <div className="col-span-8 min-w-0 p-8 bg-white text-slate-800 flex flex-col justify-start space-y-4 break-words">
      {getOrderedKeys(tpl, ['summary', 'experience', 'projects', 'certifications', 'highlights']).map((secKey) => {
        if (secKey === 'summary' && cvData.summary?.trim()) {
          return (
            <section key="summary">
              <SectionHeading title="Executive Profile" tpl={tpl} />
              <p className="text-[11pt] text-slate-700 whitespace-pre-line leading-[1.45]">{cvData.summary}</p>
            </section>
          );
        }
        if (secKey === 'experience' && hasContent(cvData.experience, ['role', 'company', 'bullets'])) {
          return (
            <section key="experience">
              <SectionHeading title="Experience" tpl={tpl} />
              <ExperienceBlock cvData={cvData} tpl={tpl} timeline={side === 'right'} />
            </section>
          );
        }
        if (secKey === 'projects' && hasContent(cvData.projects, ['name', 'description', 'bullets'])) {
          return (
            <section key="projects">
              <SectionHeading title="Key Projects & Achievements" tpl={tpl} />
              <ProjectsBlock cvData={cvData} tpl={tpl} />
            </section>
          );
        }
        if (secKey === 'certifications' && hasContent(cvData.certifications, ['name'])) {
          return (
            <section key="certifications">
              <SectionHeading title="Certifications & Courses" tpl={tpl} />
              <div className="grid grid-cols-2 gap-2">
                {cvData.certifications.filter((c) => c.name).map((c, i) => (
                  <div key={i} className="text-[11px]">
                    <span className="font-bold text-slate-900">{c.name}</span>
                    <div className="text-slate-600">{[c.issuer, c.year].filter(Boolean).join(' • ')}</div>
                  </div>
                ))}
              </div>
            </section>
          );
        }
        if (secKey === 'highlights' && (cvData.highlights || []).some((h) => String(h || '').trim())) {
          return (
            <section key="highlights">
              <SectionHeading title="Highlights" tpl={tpl} />
              <HighlightsBlock cvData={cvData} tpl={tpl} />
            </section>
          );
        }
        return null;
      })}
    </div>
  );

  return (
    <div className={`min-h-[295mm] grid grid-cols-12 ${getFontClass(tpl.font)} text-[11pt] leading-[1.45]`}>
      {side === 'left' ? (
        <>
          {Rail}
          {Main}
        </>
      ) : (
        <>
          {Main}
          {Rail}
        </>
      )}
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 4 & 9: TOP HERO BANNER / GEOMETRIC DIAGONAL HEADER               */
/* ========================================================================== */
function HeroOrDiagonalTemplate({ cvData, tpl, diagonal = false }) {
  const p = cvData.personalInfo || {};

  return (
    <div className={`min-h-[295mm] flex flex-col justify-start ${getFontClass(tpl.font)} text-slate-800 text-[11pt] leading-[1.45]`}>
      <div className="relative text-white px-9 py-7 overflow-hidden" style={{ backgroundColor: tpl.palette.dark }}>
        {diagonal && (
          <svg
            className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
            viewBox="0 0 800 200"
            preserveAspectRatio="none"
          >
            <polygon points="520,0 800,0 800,200 400,200" fill={tpl.palette.primary} />
            <polygon points="640,0 800,0 800,200 560,200" fill={tpl.palette.accent} />
          </svg>
        )}
        <div className="relative z-10 flex items-center gap-5">
          <ProfileAvatar p={p} tpl={tpl} size="lg" onDark />
          <div className="min-w-0 flex-1">
            <h1 className="text-[22pt] font-extrabold tracking-tight text-white leading-[1.12]">
              {p.fullName || 'YOUR NAME'}
            </h1>
            {p.jobTitle && (
              <div className="text-[12pt] font-bold uppercase tracking-widest mt-1" style={{ color: tpl.palette.accent }}>
                {p.jobTitle}
              </div>
            )}
            <div className="mt-2">
              <ContactInline p={p} dark />
            </div>
          </div>
        </div>
      </div>

      <div className="p-8 flex flex-col justify-start space-y-4">
        {cvData.summary?.trim() && (
          <div className="rounded-xl p-3.5 border-l-4" style={{ backgroundColor: tpl.palette.light, borderColor: tpl.palette.primary }}>
            <p className="text-[11pt] text-slate-700 whitespace-pre-line leading-[1.45]">{cvData.summary}</p>
          </div>
        )}

        <div className="grid grid-cols-12 gap-7">
          <div className="col-span-8 min-w-0 flex flex-col justify-start space-y-4 break-words">
            {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
              <section>
                <h2 className="text-[13pt] font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
                  Experience
                </h2>
                <ExperienceBlock cvData={cvData} tpl={tpl} />
              </section>
            )}
            {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
              <section>
                <h2 className="text-[13pt] font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
                  Key Projects
                </h2>
                <ProjectsBlock cvData={cvData} tpl={tpl} cards />
              </section>
            )}
          </div>

          <div className="col-span-4 min-w-0 flex flex-col justify-start space-y-4 break-words">
            <section>
              <h2 className="text-[13pt] font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
                Core Skills
              </h2>
              <CategorizedSkillsBlock cvData={cvData} tpl={tpl} />
            </section>

            {hasContent(cvData.education, ['degree', 'school']) && (
              <section>
                <h2 className="text-[14px] font-bold uppercase tracking-wider mb-1.5" style={{ color: tpl.palette.primary }}>
                  Education
                </h2>
                {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                  <div key={i} className="mb-2">
                    <div className="font-bold text-[12px] text-slate-900">{edu.degree}</div>
                    <div className="text-[11px] text-slate-600">{edu.school}</div>
                    <div className="text-[10.5px] text-slate-500">{edu.graduationYear}</div>
                  </div>
                ))}
              </section>
            )}

            {hasContent(cvData.languages, ['name']) && (
              <section>
                <h2 className="text-[14px] font-bold uppercase tracking-wider mb-1" style={{ color: tpl.palette.primary }}>
                  Languages
                </h2>
                {cvData.languages.filter((l) => l.name).map((l, i) => (
                  <div key={i} className="text-[11px] text-slate-700">
                    <span className="font-semibold">{l.name}</span> {l.level ? `(${l.level})` : ''}
                  </div>
                ))}
              </section>
            )}

            {hasContent(cvData.certifications, ['name']) && (
              <section>
                <h2 className="text-[14px] font-bold uppercase tracking-wider mb-1" style={{ color: tpl.palette.primary }}>
                  Certifications
                </h2>
                {cvData.certifications.filter((c) => c.name).map((c, i) => (
                  <div key={i} className="text-[11px] text-slate-700 mb-1">
                    <span className="font-bold">{c.name}</span> {c.year ? `(${c.year})` : ''}
                  </div>
                ))}
              </section>
            )}
          </div>
        </div>

        {(cvData.highlights || []).some((h) => String(h || '').trim()) && (
          <div className="pt-3 border-t border-slate-200">
            <h2 className="text-[13.5px] font-bold uppercase tracking-wider mb-1" style={{ color: tpl.palette.primary }}>
              Professional Highlights
            </h2>
            <HighlightsBlock cvData={cvData} tpl={tpl} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 5: SWISS MINIMALIST TYPOGRAPHIC GRID (01-06)                     */
/* ========================================================================== */
function SwissGridTemplate({ cvData, tpl }) {
  const p = cvData.personalInfo || {};

  return (
    <div className={`min-h-[295mm] p-9 text-slate-900 ${getFontClass(tpl.font)} text-[11pt] leading-[1.45] flex flex-col justify-start space-y-4`}>
      <div className="flex items-start justify-between gap-5 border-b-4 pb-4" style={{ borderColor: tpl.palette.border }}>
        <div className="min-w-0 flex-1 break-words">
          <h1 className="text-[22pt] font-extrabold tracking-tight uppercase leading-[1.12] break-words">
            {p.fullName || 'YOUR NAME'}
          </h1>
          {p.jobTitle && (
            <div className="text-[12pt] font-bold mt-1" style={{ color: tpl.palette.primary }}>
              {p.jobTitle}
            </div>
          )}
          <div className="mt-2">
            <ContactInline p={p} />
          </div>
        </div>
        <ProfileAvatar p={p} tpl={tpl} size="md" />
      </div>

      <div className="space-y-4 divide-y divide-slate-200">
        {cvData.summary?.trim() && (
          <div className="grid grid-cols-12 gap-4 pt-1">
            <div className="col-span-3">
              <span className="text-[14px] font-black" style={{ color: tpl.palette.accent }}>01</span>
              <div className="text-[12px] font-bold uppercase tracking-widest text-slate-600">Profile</div>
            </div>
            <div className="col-span-9 text-[11.5px] text-slate-700 whitespace-pre-line leading-[1.48]">{cvData.summary}</div>
          </div>
        )}

        {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
          <div className="grid grid-cols-12 gap-4 pt-3.5">
            <div className="col-span-3">
              <span className="text-[14px] font-black" style={{ color: tpl.palette.accent }}>02</span>
              <div className="text-[12px] font-bold uppercase tracking-widest text-slate-600">Experience</div>
            </div>
            <div className="col-span-9">
              <ExperienceBlock cvData={cvData} tpl={tpl} />
            </div>
          </div>
        )}

        {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
          <div className="grid grid-cols-12 gap-4 pt-3.5">
            <div className="col-span-3">
              <span className="text-[14px] font-black" style={{ color: tpl.palette.accent }}>03</span>
              <div className="text-[12px] font-bold uppercase tracking-widest text-slate-600">Projects</div>
            </div>
            <div className="col-span-9">
              <ProjectsBlock cvData={cvData} tpl={tpl} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-12 gap-4 pt-3.5">
          <div className="col-span-3">
            <span className="text-[14px] font-black" style={{ color: tpl.palette.accent }}>04</span>
            <div className="text-[12px] font-bold uppercase tracking-widest text-slate-600">Skills</div>
          </div>
          <div className="col-span-9">
            <CategorizedSkillsBlock cvData={cvData} tpl={tpl} />
          </div>
        </div>

        {hasContent(cvData.education, ['degree', 'school']) && (
          <div className="grid grid-cols-12 gap-4 pt-3.5">
            <div className="col-span-3">
              <span className="text-[14px] font-black" style={{ color: tpl.palette.accent }}>05</span>
              <div className="text-[12px] font-bold uppercase tracking-widest text-slate-600">Education</div>
            </div>
            <div className="col-span-9 space-y-1.5 text-[11.5px]">
              {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                <div key={i} className="flex justify-between">
                  <div>
                    <span className="font-bold text-[12px]">{edu.degree}</span> — {edu.school}
                  </div>
                  <span className="text-slate-500">{edu.graduationYear}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {(hasContent(cvData.certifications, ['name']) || hasContent(cvData.languages, ['name'])) && (
          <div className="grid grid-cols-12 gap-4 pt-3.5">
            <div className="col-span-3">
              <span className="text-[14px] font-black" style={{ color: tpl.palette.accent }}>06</span>
              <div className="text-[12px] font-bold uppercase tracking-widest text-slate-600">Credentials</div>
            </div>
            <div className="col-span-9 grid grid-cols-2 gap-3 text-[11px]">
              <div>
                {cvData.certifications.filter((c) => c.name).map((c, i) => (
                  <div key={i} className="mb-1">
                    <span className="font-bold">{c.name}</span> {c.year ? `(${c.year})` : ''}
                  </div>
                ))}
              </div>
              <div>
                {cvData.languages.filter((l) => l.name).map((l, i) => (
                  <div key={i} className="mb-1">
                    <span className="font-semibold">{l.name}</span> — {l.level}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 6: CLASSIC ATS SINGLE-COLUMN                                     */
/* ========================================================================== */
function ClassicATSTemplate({ cvData, tpl }) {
  const p = cvData.personalInfo || {};
  const centered = tpl.id === 'executive' || tpl.id === 'ats-wallstreet-navy';
  const skillGroups = (cvData.skills || []).filter((grp) =>
    (grp.items || []).some((x) => normalizeSkillItem(x).name)
  );

  return (
    <div className={`min-h-[295mm] p-9 text-slate-900 ${getFontClass(tpl.font)} text-[11pt] leading-[1.45] flex flex-col justify-start space-y-4`}>
      <div className={`${centered ? 'text-center' : ''} pb-3.5 border-b-2`} style={{ borderColor: tpl.palette.border }}>
        <h1 className="text-[22pt] font-bold uppercase tracking-tight leading-[1.12]" style={{ color: tpl.palette.primary }}>
          {p.fullName || 'YOUR NAME'}
        </h1>
        {p.jobTitle && <div className="text-[12pt] font-semibold text-slate-700 mt-1">{p.jobTitle}</div>}
        <div className={`mt-2 ${centered ? 'flex justify-center' : ''}`}>
          <ContactInline p={p} />
        </div>
      </div>

      {getOrderedKeys(tpl, ['summary', 'experience', 'projects', 'skills', 'education']).map((secKey) => {
        if (secKey === 'summary' && cvData.summary?.trim()) {
          return (
            <section key="summary">
              <SectionHeading title="Executive Summary" tpl={tpl} />
              <p className="text-[11pt] text-slate-800 whitespace-pre-line leading-[1.45]">{cvData.summary}</p>
            </section>
          );
        }
        if (secKey === 'experience' && hasContent(cvData.experience, ['role', 'company', 'bullets'])) {
          return (
            <section key="experience">
              <SectionHeading title="Professional Experience" tpl={tpl} />
              <ExperienceBlock cvData={cvData} tpl={tpl} />
            </section>
          );
        }
        if (secKey === 'projects' && hasContent(cvData.projects, ['name', 'description', 'bullets'])) {
          return (
            <section key="projects">
              <SectionHeading title="Key Projects & Initiatives" tpl={tpl} />
              <ProjectsBlock cvData={cvData} tpl={tpl} />
            </section>
          );
        }
        if (secKey === 'skills') {
          return (
            <section key="skills">
              <SectionHeading title="Core Competencies & Technical Skills" tpl={tpl} />
              {skillGroups.length > 0 ? (
                <div className="space-y-1">
                  {skillGroups.map((grp, i) => {
                    const names = (grp.items || []).map((x) => normalizeSkillItem(x).name).filter(Boolean);
                    return (
                      <div key={i} className="text-[11.5px] text-slate-800">
                        {grp.category && <span className="font-bold">{grp.category}: </span>}
                        <span>{names.join(' • ')}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] italic text-slate-400">
                  Add your skills in the editor to display them here.
                </p>
              )}
            </section>
          );
        }
        if (secKey === 'education' && (hasContent(cvData.education, ['degree', 'school']) || hasContent(cvData.certifications, ['name']) || hasContent(cvData.languages, ['name']))) {
          return (
            <div key="education" className="grid grid-cols-2 gap-6">
              {hasContent(cvData.education, ['degree', 'school']) && (
                <section>
                  <SectionHeading title="Education" tpl={tpl} />
                  {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                    <div key={i} className="text-[11.5px] mb-1">
                      <div className="font-bold text-[12px]">{edu.degree}</div>
                      <div className="text-slate-600">{edu.school} ({edu.graduationYear})</div>
                    </div>
                  ))}
                </section>
              )}

              {(hasContent(cvData.certifications, ['name']) || hasContent(cvData.languages, ['name'])) && (
                <section>
                  <SectionHeading title="Certifications & Languages" tpl={tpl} />
                  {cvData.certifications.filter((c) => c.name).map((c, i) => (
                    <div key={i} className="text-[11px] mb-0.5">
                      <span className="font-semibold">{c.name}</span> {c.year ? `(${c.year})` : ''}
                    </div>
                  ))}
                  {hasContent(cvData.languages, ['name']) && (
                    <div className="text-[11px] text-slate-700 mt-1">
                      <span className="font-semibold">Languages: </span>
                      {cvData.languages.filter((l) => l.name).map((l) => `${l.name} (${l.level})`).join(', ')}
                    </div>
                  )}
                </section>
              )}
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 7: BENTO CARDS MODULAR                                           */
/* ========================================================================== */
function BentoCardsTemplate({ cvData, tpl }) {
  const p = cvData.personalInfo || {};

  return (
    <div className={`min-h-[295mm] p-7 bg-slate-50 text-slate-900 ${getFontClass(tpl.font)} text-[11pt] leading-[1.45] flex flex-col justify-start space-y-4`}>
      <div className="rounded-2xl p-5 text-white flex items-center justify-between gap-4" style={{ backgroundColor: tpl.palette.dark }}>
        <div>
          <h1 className="text-[22pt] font-extrabold tracking-tight leading-[1.12]">{p.fullName || 'YOUR NAME'}</h1>
          {p.jobTitle && <div className="text-[12pt] font-bold mt-0.5" style={{ color: tpl.palette.accent }}>{p.jobTitle}</div>}
          <div className="mt-2">
            <ContactInline p={p} dark />
          </div>
        </div>
        <ProfileAvatar p={p} tpl={tpl} size="md" onDark />
      </div>

      {cvData.summary?.trim() && (
        <div className="rounded-2xl bg-white border p-4 shadow-sm" style={{ borderColor: tpl.palette.border }}>
          <div className="text-[13px] font-bold uppercase tracking-wider mb-1" style={{ color: tpl.palette.primary }}>
            Summary
          </div>
          <p className="text-[11.5px] text-slate-700 leading-[1.48]">{cvData.summary}</p>
        </div>
      )}

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-8 min-w-0 space-y-4 break-words">
          {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
            <div className="rounded-2xl bg-white border p-4 shadow-sm" style={{ borderColor: tpl.palette.border }}>
              <div className="text-[14px] font-bold uppercase tracking-wider mb-2.5" style={{ color: tpl.palette.primary }}>
                Experience
              </div>
              <ExperienceBlock cvData={cvData} tpl={tpl} />
            </div>
          )}

          {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
            <div className="rounded-2xl bg-white border p-4 shadow-sm" style={{ borderColor: tpl.palette.border }}>
              <div className="text-[14px] font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
                Projects
              </div>
              <ProjectsBlock cvData={cvData} tpl={tpl} cards />
            </div>
          )}
        </div>

        <div className="col-span-4 min-w-0 space-y-4 break-words">
          <div className="rounded-2xl bg-white border p-4 shadow-sm" style={{ borderColor: tpl.palette.border }}>
            <div className="text-[13.5px] font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
              Skills
            </div>
            <CategorizedSkillsBlock cvData={cvData} tpl={tpl} />
          </div>

          {hasContent(cvData.education, ['degree', 'school']) && (
            <div className="rounded-2xl bg-white border p-4 shadow-sm" style={{ borderColor: tpl.palette.border }}>
              <div className="text-[13.5px] font-bold uppercase tracking-wider mb-1.5" style={{ color: tpl.palette.primary }}>
                Education
              </div>
              {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                <div key={i} className="mb-1.5">
                  <div className="font-bold text-[12px] text-slate-900">{edu.degree}</div>
                  <div className="text-[11px] text-slate-600">{edu.school}</div>
                  <div className="text-[10.5px] text-slate-400">{edu.graduationYear}</div>
                </div>
              ))}
            </div>
          )}

          {hasContent(cvData.certifications, ['name']) && (
            <div className="rounded-2xl bg-white border p-4 shadow-sm" style={{ borderColor: tpl.palette.border }}>
              <div className="text-[13.5px] font-bold uppercase tracking-wider mb-1.5" style={{ color: tpl.palette.primary }}>
                Certifications
              </div>
              {cvData.certifications.filter((c) => c.name).map((c, i) => (
                <div key={i} className="text-[11px] mb-1">
                  <div className="font-bold text-slate-900">{c.name}</div>
                  <div className="text-slate-500">{c.year}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {(cvData.highlights || []).some((h) => String(h || '').trim()) && (
        <div className="rounded-2xl bg-white border p-4 shadow-sm" style={{ borderColor: tpl.palette.border }}>
          <div className="text-[13px] font-bold uppercase tracking-wider mb-1" style={{ color: tpl.palette.primary }}>
            Professional Highlights
          </div>
          <HighlightsBlock cvData={cvData} tpl={tpl} />
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 8: TIMELINE & MILESTONE TRACK                                    */
/* ========================================================================== */
function TimelineTrackTemplate({ cvData, tpl }) {
  const p = cvData.personalInfo || {};

  return (
    <div className={`min-h-[295mm] p-9 text-slate-900 ${getFontClass(tpl.font)} text-[11pt] leading-[1.45] flex flex-col justify-start space-y-4`}>
      <div className="flex items-center justify-between gap-4 pb-4 border-b-2" style={{ borderColor: tpl.palette.primary }}>
        <div className="flex items-center gap-4">
          <ProfileAvatar p={p} tpl={tpl} size="md" ring />
          <div>
            <h1 className="text-[22pt] font-extrabold tracking-tight leading-[1.12]">{p.fullName || 'YOUR NAME'}</h1>
            {p.jobTitle && <div className="text-[12pt] font-bold uppercase tracking-widest mt-1" style={{ color: tpl.palette.primary }}>{p.jobTitle}</div>}
          </div>
        </div>
        <div className="text-right text-[11px] text-slate-600 space-y-0.5">
          {p.email && <div>{p.email}</div>}
          {p.phone && <div>{p.phone}</div>}
          {p.location && <div>{p.location}</div>}
        </div>
      </div>

      {cvData.summary?.trim() && (
        <p className="text-[11.5px] text-slate-700 leading-[1.48]">{cvData.summary}</p>
      )}

      {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
        <section>
          <h2 className="text-[14.5px] font-bold uppercase tracking-wider mb-2.5" style={{ color: tpl.palette.primary }}>
            Career Milestones
          </h2>
          <ExperienceBlock cvData={cvData} tpl={tpl} timeline />
        </section>
      )}

      <div className="grid grid-cols-12 gap-6 pt-3 border-t border-slate-200">
        <div className="col-span-7 min-w-0 space-y-4 break-words">
          {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
            <section>
              <h2 className="text-[14px] font-bold uppercase tracking-wider mb-1.5" style={{ color: tpl.palette.primary }}>
                Projects
              </h2>
              <ProjectsBlock cvData={cvData} tpl={tpl} />
            </section>
          )}
          {hasContent(cvData.education, ['degree', 'school']) && (
            <section>
              <h2 className="text-[14px] font-bold uppercase tracking-wider mb-1" style={{ color: tpl.palette.primary }}>
                Education &amp; Certifications
              </h2>
              {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                <div key={i} className="text-[11.5px] mb-1">
                  <span className="font-bold">{edu.degree}</span> — {edu.school} ({edu.graduationYear})
                </div>
              ))}
              {cvData.certifications.filter((c) => c.name).map((c, i) => (
                <div key={i} className="text-[11px] text-slate-600">
                  {c.name} ({c.year})
                </div>
              ))}
            </section>
          )}
        </div>
        <div className="col-span-5 min-w-0 break-words">
          <section>
            <h2 className="text-[14px] font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
              Technical Proficiency
            </h2>
            <CategorizedSkillsBlock cvData={cvData} tpl={tpl} />
          </section>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 10: TECH DEVELOPER SPEC                                          */
/* ========================================================================== */
function TechDevSpecTemplate({ cvData, tpl }) {
  const p = cvData.personalInfo || {};

  return (
    <div className="min-h-[295mm] p-8 font-mono text-slate-900 text-[11pt] leading-[1.45] flex flex-col justify-start space-y-4">
      <div className="rounded-xl p-5 text-white flex items-center justify-between gap-4" style={{ backgroundColor: tpl.palette.dark }}>
        <div>
          <div className="text-[11px] opacity-75" style={{ color: tpl.palette.accent }}>
            $ whoami --resume-spec
          </div>
          <h1 className="text-[22pt] font-bold mt-0.5 leading-[1.12]">{p.fullName || 'YOUR NAME'}</h1>
          {p.jobTitle && <div className="text-[12pt] opacity-90 mt-0.5">{p.jobTitle}</div>}
          <div className="mt-2">
            <ContactInline p={p} dark />
          </div>
        </div>
        <ProfileAvatar p={p} tpl={tpl} size="md" onDark />
      </div>

      {cvData.summary?.trim() && (
        <section>
          <div className="text-[13.5px] font-bold mb-1" style={{ color: tpl.palette.primary }}>
            // PROFILE
          </div>
          <p className="font-sans text-[11.5px] text-slate-700 leading-[1.48]">{cvData.summary}</p>
        </section>
      )}

      <section>
        <div className="text-[13.5px] font-bold mb-1.5" style={{ color: tpl.palette.primary }}>
          // TECH_STACK
        </div>
        <CategorizedSkillsBlock cvData={cvData} tpl={tpl} />
      </section>

      {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
        <section>
          <div className="text-[13.5px] font-bold mb-2" style={{ color: tpl.palette.primary }}>
            // EXPERIENCE
          </div>
          <div className="font-sans">
            <ExperienceBlock cvData={cvData} tpl={tpl} />
          </div>
        </section>
      )}

      {(hasContent(cvData.projects, ['name', 'description', 'bullets']) || hasContent(cvData.education, ['degree', 'school']) || hasContent(cvData.certifications, ['name'])) && (
        <div className="grid grid-cols-12 gap-5 pt-3 border-t border-slate-200">
          {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
            <section className="col-span-7">
              <div className="text-[13.5px] font-bold mb-1.5" style={{ color: tpl.palette.primary }}>
                // PROJECTS
              </div>
              <div className="font-sans">
                <ProjectsBlock cvData={cvData} tpl={tpl} cards />
              </div>
            </section>
          )}

          <div className="col-span-5 space-y-3">
            {hasContent(cvData.education, ['degree', 'school']) && (
              <section>
                <div className="text-[13.5px] font-bold mb-1" style={{ color: tpl.palette.primary }}>
                  // EDUCATION
                </div>
                {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                  <div key={i} className="font-sans text-[11.5px] mb-1">
                    <div className="font-bold">{edu.degree}</div>
                    <div className="text-slate-600">{edu.school} ({edu.graduationYear})</div>
                  </div>
                ))}
              </section>
            )}

            {hasContent(cvData.certifications, ['name']) && (
              <section>
                <div className="text-[13.5px] font-bold mb-1" style={{ color: tpl.palette.primary }}>
                  // CERTIFICATIONS
                </div>
                {cvData.certifications.filter((c) => c.name).map((c, i) => (
                  <div key={i} className="font-sans text-[11px]">
                    <span className="font-semibold">{c.name}</span> ({c.year})
                  </div>
                ))}
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CVPreviewRenderer({
  template,
  customTemplate = null,
  cvData,
  id = 'cv-print-area',
}) {
  const safeData = cvData || {};
  const tpl = getTemplateById(template, customTemplate || safeData?._customTemplate);
  const variant = tpl.layoutVariant || 'standard';

  const variantStyle = {
    backgroundColor: variant === 'tinted' ? tpl.palette.light : '#ffffff',
    borderColor: variant === 'framed' ? tpl.palette.primary : undefined,
    borderWidth: variant === 'framed' ? '3px' : undefined,
    borderTopWidth: variant === 'top-stripe' ? '8px' : undefined,
    borderTopColor: variant === 'top-stripe' ? tpl.palette.primary : undefined,
  };

  return (
    <div
      id={id}
      style={variantStyle}
      className="w-[210mm] min-h-[295mm] bg-white shadow-2xl border border-slate-200/80 rounded-sm overflow-x-clip text-left"
    >
      {tpl.archetype === 'modern-accent-header' && <ModernAccentHeaderTemplate cvData={safeData} tpl={tpl} />}
      {tpl.archetype === 'editorial-split' && <EditorialSplitTemplate cvData={safeData} tpl={tpl} />}
      {tpl.archetype === 'dark-left-sidebar' && <SidebarArchetype cvData={safeData} tpl={tpl} side="left" />}
      {tpl.archetype === 'right-sidebar-exec' && <SidebarArchetype cvData={safeData} tpl={tpl} side="right" />}
      {tpl.archetype === 'top-hero-banner' && <HeroOrDiagonalTemplate cvData={safeData} tpl={tpl} />}
      {tpl.archetype === 'geometric-diagonal' && <HeroOrDiagonalTemplate cvData={safeData} tpl={tpl} diagonal />}
      {tpl.archetype === 'swiss-grid' && <SwissGridTemplate cvData={safeData} tpl={tpl} />}
      {tpl.archetype === 'classic-ats' && <ClassicATSTemplate cvData={safeData} tpl={tpl} />}
      {tpl.archetype === 'bento-cards' && <BentoCardsTemplate cvData={safeData} tpl={tpl} />}
      {tpl.archetype === 'timeline-track' && <TimelineTrackTemplate cvData={safeData} tpl={tpl} />}
      {tpl.archetype === 'tech-dev-spec' && <TechDevSpecTemplate cvData={safeData} tpl={tpl} />}
    </div>
  );
}
