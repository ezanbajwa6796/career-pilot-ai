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
      ? 'w-14 h-14 text-sm'
      : 'w-20 h-20 text-lg';

  const initials = (p.fullName || 'CP')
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
      <span className="mr-2 shrink-0 select-none text-[9px] mt-0.5" style={{ color }}>
        ◆
      </span>
    );
  }
  if (style === 'square') {
    return (
      <span className="mr-2 shrink-0 select-none text-[9px] mt-0.5" style={{ color }}>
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
    <ul className="mt-1.5 space-y-1 text-[10.5px] text-slate-700">
      {valid.map((b, i) => (
        <li key={i} className="flex items-start leading-snug">
          <BulletGlyph style={tpl.bulletStyle} color={tpl.palette.primary} />
          <span>{b}</span>
        </li>
      ))}
    </ul>
  );
}

function SkillVisualizer({ skills, tpl, onDark = false }) {
  if (!skills.length) return null;
  const meter = tpl.skillMeter || 'segmented-pills';

  if (meter === 'radial') {
    return (
      <div className="grid grid-cols-2 gap-2.5">
        {skills.slice(0, 8).map((sk, i) => {
          const pct = (sk.level / 5) * 100;
          const r = 14;
          const c = 2 * Math.PI * r;
          const off = c - (pct / 100) * c;
          return (
            <div key={i} className="flex items-center gap-2">
              <svg className="w-9 h-9 -rotate-90 shrink-0" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r={r}
                  fill="none"
                  stroke={onDark ? 'rgba(255,255,255,0.15)' : '#e2e8f0'}
                  strokeWidth="3.5"
                />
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
              <span className={`text-[9.5px] font-medium leading-tight ${onDark ? 'text-white/90' : 'text-slate-800'}`}>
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
      <div className="flex flex-wrap gap-1.5">
        {skills.map((sk, i) => (
          <span
            key={i}
            className="px-2 py-0.5 rounded-md text-[9.5px] font-semibold border"
            style={{
              backgroundColor: onDark ? 'rgba(255,255,255,0.1)' : tpl.palette.light,
              borderColor: onDark ? 'rgba(255,255,255,0.18)' : tpl.palette.border,
              color: onDark ? '#ffffff' : tpl.palette.primary,
            }}
          >
            {sk.name}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {skills.slice(0, 10).map((sk, i) => (
        <div key={i}>
          <div className={`text-[10px] font-medium mb-1 ${onDark ? 'text-white/90' : 'text-slate-800'}`}>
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
            <div className={`h-1.5 rounded-full overflow-hidden ${onDark ? 'bg-white/15' : 'bg-slate-200'}`}>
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
      ))}
    </div>
  );
}

function EditorialDivider({ tpl }) {
  if (tpl.dividerStyle === 'brush') {
    return (
      <svg className="w-full h-3 mt-3" viewBox="0 0 400 12" preserveAspectRatio="none">
        <path
          d="M2 7 C90 2, 220 9, 398 5"
          stroke="#0f172a"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }
  if (tpl.dividerStyle === 'double') {
    return (
      <div className="mt-3 space-y-1">
        <div className="h-[2px] w-full" style={{ backgroundColor: tpl.palette.primary }} />
        <div className="h-[1px] w-full" style={{ backgroundColor: tpl.palette.border }} />
      </div>
    );
  }
  if (tpl.dividerStyle === 'dashed') {
    return <div className="mt-3 border-b-2 border-dashed" style={{ borderColor: tpl.palette.primary }} />;
  }
  if (tpl.dividerStyle === 'gradient') {
    return (
      <div
        className="mt-3 h-1 rounded-full"
        style={{ background: `linear-gradient(90deg, ${tpl.palette.primary}, ${tpl.palette.accent}, transparent)` }}
      />
    );
  }
  return <div className="mt-3 h-[3px] w-full" style={{ backgroundColor: '#0f172a' }} />;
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
    <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-[10px]">
      {items.map(({ icon: Icon, val }, idx) => (
        <span key={idx} className={`inline-flex items-center gap-1 ${dark ? 'text-white/90' : 'text-slate-600'}`}>
          <Icon className={`w-3 h-3 shrink-0 ${dark ? 'text-white/70' : 'text-slate-400'}`} />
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
                className="w-2.5 h-2.5 rounded-full absolute -left-[22px] top-1 border-2 border-white"
                style={{ backgroundColor: tpl.palette.primary }}
              />
            )}
            <div className="flex justify-between items-baseline text-[10px] text-slate-500">
              <span>{[exp.startDate, exp.current ? 'Present' : exp.endDate].filter(Boolean).join(' – ')}</span>
              {exp.location && <span>{exp.location}</span>}
            </div>
            <div className="text-[11.5px] font-bold mt-0.5" style={{ color: tpl.palette.primary }}>
              {exp.role || 'Role'}
            </div>
            {exp.company && <div className="text-[11px] font-bold text-slate-900">{exp.company}</div>}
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
      <div className="grid grid-cols-2 gap-2.5">
        {items.map((proj, i) => (
          <div
            key={proj.id || i}
            className="rounded-xl border p-3"
            style={{ backgroundColor: tpl.palette.light, borderColor: tpl.palette.border }}
          >
            <div className="font-bold text-[11px] text-slate-900">{proj.name}</div>
            {proj.techStack && (
              <div className="text-[9.5px] font-semibold mt-0.5" style={{ color: tpl.palette.primary }}>
                {proj.techStack}
              </div>
            )}
            {proj.description && <p className="text-[10px] text-slate-700 mt-1">{proj.description}</p>}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-2.5">
      {items.map((proj, i) => (
        <div key={proj.id || i}>
          <div className="flex justify-between items-baseline">
            <span className="font-bold text-[11px] text-slate-900">
              {proj.name}
              {proj.techStack && <span className="font-normal text-slate-500"> | {proj.techStack}</span>}
            </span>
            {proj.link && <span className="text-[9.5px] text-slate-500">{proj.link}</span>}
          </div>
          {proj.description && <p className="text-[10.5px] text-slate-700 mt-0.5">{proj.description}</p>}
          <BulletList bullets={proj.bullets} tpl={tpl} />
        </div>
      ))}
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 1: EDITORIAL SPLIT (Chioma Okafor inspired)                      */
/* ========================================================================== */
function EditorialSplitTemplate({ cvData, tpl }) {
  const p = cvData.personalInfo || {};
  const skills = flattenSkills(cvData);
  const socialLinks = [p.behance, p.website, p.github, p.linkedin].filter(Boolean);

  return (
    <div className={`p-9 text-slate-900 ${getFontClass(tpl.font)} text-[10.5px] leading-relaxed`}>
      {/* Top Row: Ringed Photo Left + Giant Colored Name & Divider Right */}
      <div className="grid grid-cols-12 gap-6 items-start mb-6">
        <div className="col-span-4 flex justify-center pt-1">
          <ProfileAvatar p={p} tpl={tpl} size="xl" ring />
        </div>
        <div className="col-span-8">
          <h1 className="text-3xl font-extrabold tracking-tight leading-none" style={{ color: tpl.palette.primary }}>
            {p.fullName || 'Your Name'}
          </h1>
          {p.jobTitle && <div className="text-base font-bold text-slate-900 mt-1.5">{p.jobTitle}</div>}
          <div className="mt-2.5 space-y-0.5 text-[10px] text-slate-600">
            {p.location && <div>{p.location}</div>}
            <div className="flex flex-wrap gap-x-3">
              {p.phone && <span>{p.phone}</span>}
              {p.email && <span className="underline">{p.email}</span>}
            </div>
            {p.linkedin && <div className="underline">{p.linkedin}</div>}
          </div>
          <EditorialDivider tpl={tpl} />
        </div>
      </div>

      {/* Body Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* Left Sidebar */}
        <div className="col-span-4 space-y-4">
          {socialLinks.length > 0 && (
            <div>
              <h3 className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5 mb-1.5">
                <Link2 className="w-3.5 h-3.5 text-slate-600" />
                Websites &amp; Social Links
              </h3>
              <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-slate-700 underline">
                {socialLinks.map((l, i) => (
                  <span key={i} className="break-all">{l}</span>
                ))}
              </div>
            </div>
          )}

          {(p.dateOfBirth || p.placeOfBirth) && (
            <div>
              <div className="text-[10.5px] font-bold text-slate-900">Date &bull; Place of birth</div>
              <div className="text-[10px] text-slate-600 mt-0.5">
                {[p.dateOfBirth, p.placeOfBirth].filter(Boolean).join(' • ')}
              </div>
            </div>
          )}

          {p.nationality && (
            <div>
              <div className="text-[10.5px] font-bold text-slate-900">Nationality</div>
              <div className="text-[10px] text-slate-600 mt-0.5">{p.nationality}</div>
            </div>
          )}

          {p.drivingLicense && (
            <div>
              <div className="text-[10.5px] font-bold text-slate-900">Driving License</div>
              <div className="text-[10px] text-slate-600 mt-0.5">{p.drivingLicense}</div>
            </div>
          )}

          {hasContent(cvData.education, ['degree', 'school']) && (
            <div>
              <div className="text-[11px] font-bold text-slate-900 mb-1.5">Education</div>
              <div className="space-y-2">
                {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                  <div key={edu.id || i}>
                    <div className="text-[9.5px] text-slate-500">
                      {[edu.startDate, edu.graduationYear].filter(Boolean).join(' – ')}
                    </div>
                    <div className="text-[10.5px] font-bold text-slate-900">{edu.degree}</div>
                    <div className="text-[10px] text-slate-600">
                      {[edu.school, edu.location].filter(Boolean).join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hasContent(cvData.languages, ['name']) && (
            <div>
              <div className="text-[11px] font-bold text-slate-900 mb-1">Languages</div>
              <div className="space-y-0.5 text-[10px] text-slate-700">
                {cvData.languages.filter((l) => l.name).map((l, i) => (
                  <div key={i}>
                    <span className="font-semibold">{l.name}</span>
                    {l.level ? ` — ${l.level}` : ''}
                  </div>
                ))}
              </div>
            </div>
          )}

          {skills.length > 0 && (
            <div>
              <div className="text-[11px] font-bold text-slate-900 mb-2">Skills</div>
              <SkillVisualizer skills={skills} tpl={tpl} />
            </div>
          )}
        </div>

        {/* Right Main Content */}
        <div className="col-span-8 space-y-5">
          {cvData.summary?.trim() && (
            <section>
              <h2 className="text-xs font-bold text-slate-900 mb-1.5">Profile</h2>
              <p className="text-slate-700 whitespace-pre-line">{cvData.summary}</p>
            </section>
          )}

          {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
            <section>
              <h2 className="text-xs font-bold text-slate-900 mb-2.5">Employment History</h2>
              <ExperienceBlock cvData={cvData} tpl={tpl} />
            </section>
          )}

          {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
            <section>
              <h2 className="text-xs font-bold text-slate-900 mb-2">Selected Projects</h2>
              <ProjectsBlock cvData={cvData} tpl={tpl} />
            </section>
          )}

          {hasContent(cvData.certifications, ['name']) && (
            <section>
              <h2 className="text-xs font-bold text-slate-900 mb-1.5">Certifications</h2>
              <div className="space-y-1">
                {cvData.certifications.filter((c) => c.name).map((c, i) => (
                  <div key={i} className="text-[10.5px]">
                    <span className="font-bold">{c.name}</span>
                    {c.issuer ? ` — ${c.issuer}` : ''}
                    {c.year ? ` (${c.year})` : ''}
                  </div>
                ))}
              </div>
            </section>
          )}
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
  const skills = flattenSkills(cvData);

  const Rail = (
    <div
      className="col-span-4 p-7 text-white flex flex-col gap-5"
      style={{ backgroundColor: tpl.palette.dark }}
    >
      <div className="flex flex-col items-start gap-3">
        <ProfileAvatar p={p} tpl={tpl} size="md" onDark />
        <div>
          <h1 className="text-xl font-bold tracking-tight leading-snug text-white">
            {p.fullName || 'Your Name'}
          </h1>
          {p.jobTitle && (
            <div className="text-xs font-semibold mt-1" style={{ color: tpl.palette.accent }}>
              {p.jobTitle}
            </div>
          )}
        </div>
      </div>

      <div>
        <h3 className="text-[10px] font-bold uppercase tracking-widest border-b border-white/20 pb-1 mb-2 text-white/80">
          Contact
        </h3>
        <div className="space-y-1 text-[10px] text-white/85">
          {p.email && <div className="break-all">{p.email}</div>}
          {p.phone && <div>{p.phone}</div>}
          {p.location && <div>{p.location}</div>}
          {p.linkedin && <div className="break-all text-white/75">{p.linkedin}</div>}
          {p.github && <div className="break-all text-white/75">{p.github}</div>}
          {p.website && <div className="break-all text-white/75">{p.website}</div>}
        </div>
      </div>

      {skills.length > 0 && (
        <div>
          <h3 className="text-[10px] font-bold uppercase tracking-widest border-b border-white/20 pb-1 mb-2.5 text-white/80">
            Skills
          </h3>
          <SkillVisualizer skills={skills} tpl={tpl} onDark />
        </div>
      )}

      {hasContent(cvData.education, ['degree', 'school']) && (
        <div>
          <h3 className="text-[10px] font-bold uppercase tracking-widest border-b border-white/20 pb-1 mb-2 text-white/80">
            Education
          </h3>
          <div className="space-y-2 text-[10px]">
            {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
              <div key={i}>
                <div className="font-bold text-white">{edu.degree}</div>
                <div className="text-white/80">{edu.school}</div>
                <div className="text-white/60">{edu.graduationYear}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {hasContent(cvData.languages, ['name']) && (
        <div>
          <h3 className="text-[10px] font-bold uppercase tracking-widest border-b border-white/20 pb-1 mb-2 text-white/80">
            Languages
          </h3>
          <div className="space-y-1 text-[10px] text-white/85">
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
    <div className="col-span-8 p-8 bg-white text-slate-800 space-y-5">
      {cvData.summary?.trim() && (
        <section>
          <h2
            className="text-xs font-bold uppercase tracking-widest border-b-2 pb-1 mb-2"
            style={{ color: tpl.palette.primary, borderColor: tpl.palette.border }}
          >
            Executive Profile
          </h2>
          <p className="text-[10.5px] text-slate-700 whitespace-pre-line">{cvData.summary}</p>
        </section>
      )}
      {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
        <section>
          <h2
            className="text-xs font-bold uppercase tracking-widest border-b-2 pb-1 mb-3"
            style={{ color: tpl.palette.primary, borderColor: tpl.palette.border }}
          >
            Experience
          </h2>
          <ExperienceBlock cvData={cvData} tpl={tpl} timeline={side === 'right'} />
        </section>
      )}
      {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
        <section>
          <h2
            className="text-xs font-bold uppercase tracking-widest border-b-2 pb-1 mb-2.5"
            style={{ color: tpl.palette.primary, borderColor: tpl.palette.border }}
          >
            Projects
          </h2>
          <ProjectsBlock cvData={cvData} tpl={tpl} />
        </section>
      )}
      {hasContent(cvData.certifications, ['name']) && (
        <section>
          <h2
            className="text-xs font-bold uppercase tracking-widest border-b-2 pb-1 mb-2"
            style={{ color: tpl.palette.primary, borderColor: tpl.palette.border }}
          >
            Certifications
          </h2>
          {cvData.certifications.filter((c) => c.name).map((c, i) => (
            <div key={i} className="text-[10.5px]">
              <span className="font-bold">{c.name}</span>
              {c.issuer ? ` — ${c.issuer}` : ''}
              {c.year ? ` (${c.year})` : ''}
            </div>
          ))}
        </section>
      )}
    </div>
  );

  return (
    <div className={`min-h-[297mm] grid grid-cols-12 ${getFontClass(tpl.font)} text-[10.5px] leading-relaxed`}>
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
  const skills = flattenSkills(cvData);

  return (
    <div className={`${getFontClass(tpl.font)} text-slate-800 text-[10.5px] leading-relaxed`}>
      <div className="relative text-white px-9 py-8 overflow-hidden" style={{ backgroundColor: tpl.palette.dark }}>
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
            <h1 className="text-2xl font-extrabold tracking-tight text-white">{p.fullName || 'Your Name'}</h1>
            {p.jobTitle && (
              <div className="text-xs font-bold uppercase tracking-widest mt-1" style={{ color: tpl.palette.accent }}>
                {p.jobTitle}
              </div>
            )}
            <div className="mt-2.5">
              <ContactInline p={p} dark />
            </div>
          </div>
        </div>
      </div>

      <div className="p-8 space-y-5">
        {cvData.summary?.trim() && (
          <div className="rounded-xl p-4 border-l-4" style={{ backgroundColor: tpl.palette.light, borderColor: tpl.palette.primary }}>
            <p className="text-slate-700 whitespace-pre-line">{cvData.summary}</p>
          </div>
        )}

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-8 space-y-5">
            {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
              <section>
                <h2 className="text-xs font-bold uppercase tracking-wider mb-2.5" style={{ color: tpl.palette.primary }}>
                  Experience
                </h2>
                <ExperienceBlock cvData={cvData} tpl={tpl} />
              </section>
            )}
            {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
              <section>
                <h2 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
                  Projects
                </h2>
                <ProjectsBlock cvData={cvData} tpl={tpl} cards />
              </section>
            )}
          </div>

          <div className="col-span-4 space-y-4">
            {skills.length > 0 && (
              <section>
                <h2 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
                  Skills
                </h2>
                <SkillVisualizer skills={skills} tpl={tpl} />
              </section>
            )}

            {hasContent(cvData.education, ['degree', 'school']) && (
              <section>
                <h2 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
                  Education
                </h2>
                {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                  <div key={i} className="mb-2">
                    <div className="font-bold text-slate-900">{edu.degree}</div>
                    <div className="text-[10px] text-slate-600">{edu.school}</div>
                    <div className="text-[9.5px] text-slate-500">{edu.graduationYear}</div>
                  </div>
                ))}
              </section>
            )}

            {hasContent(cvData.certifications, ['name']) && (
              <section>
                <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: tpl.palette.primary }}>
                  Certifications
                </h2>
                {cvData.certifications.filter((c) => c.name).map((c, i) => (
                  <div key={i} className="text-[10px] text-slate-700 mb-1">
                    <span className="font-bold">{c.name}</span> {c.year ? `(${c.year})` : ''}
                  </div>
                ))}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 5: SWISS MINIMALIST TYPOGRAPHIC GRID (01, 02, 03)                */
/* ========================================================================== */
function SwissGridTemplate({ cvData, tpl }) {
  const p = cvData.personalInfo || {};
  const skills = flattenSkills(cvData);

  return (
    <div className={`p-10 text-slate-900 ${getFontClass(tpl.font)} text-[10.5px] leading-relaxed`}>
      <div className="flex items-start justify-between gap-5 border-b-4 pb-5 mb-6" style={{ borderColor: tpl.palette.border }}>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight uppercase">{p.fullName || 'Your Name'}</h1>
          {p.jobTitle && (
            <div className="text-sm font-bold mt-1" style={{ color: tpl.palette.primary }}>
              {p.jobTitle}
            </div>
          )}
          <div className="mt-2.5">
            <ContactInline p={p} />
          </div>
        </div>
        <ProfileAvatar p={p} tpl={tpl} size="md" />
      </div>

      <div className="space-y-5 divide-y divide-slate-200">
        {cvData.summary?.trim() && (
          <div className="grid grid-cols-12 gap-4 pt-1">
            <div className="col-span-3">
              <span className="text-xs font-black" style={{ color: tpl.palette.accent }}>01</span>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Profile</div>
            </div>
            <div className="col-span-9 text-slate-700 whitespace-pre-line">{cvData.summary}</div>
          </div>
        )}

        {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
          <div className="grid grid-cols-12 gap-4 pt-4">
            <div className="col-span-3">
              <span className="text-xs font-black" style={{ color: tpl.palette.accent }}>02</span>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Experience</div>
            </div>
            <div className="col-span-9">
              <ExperienceBlock cvData={cvData} tpl={tpl} />
            </div>
          </div>
        )}

        {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
          <div className="grid grid-cols-12 gap-4 pt-4">
            <div className="col-span-3">
              <span className="text-xs font-black" style={{ color: tpl.palette.accent }}>03</span>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Projects</div>
            </div>
            <div className="col-span-9">
              <ProjectsBlock cvData={cvData} tpl={tpl} />
            </div>
          </div>
        )}

        {skills.length > 0 && (
          <div className="grid grid-cols-12 gap-4 pt-4">
            <div className="col-span-3">
              <span className="text-xs font-black" style={{ color: tpl.palette.accent }}>04</span>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Skills</div>
            </div>
            <div className="col-span-9">
              <SkillVisualizer skills={skills} tpl={tpl} />
            </div>
          </div>
        )}

        {hasContent(cvData.education, ['degree', 'school']) && (
          <div className="grid grid-cols-12 gap-4 pt-4">
            <div className="col-span-3">
              <span className="text-xs font-black" style={{ color: tpl.palette.accent }}>05</span>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Education</div>
            </div>
            <div className="col-span-9 space-y-1.5">
              {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                <div key={i} className="flex justify-between">
                  <div>
                    <span className="font-bold">{edu.degree}</span> — {edu.school}
                  </div>
                  <span className="text-slate-500">{edu.graduationYear}</span>
                </div>
              ))}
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
  const skills = flattenSkills(cvData);
  const centered = tpl.id === 'executive' || tpl.id === 'ats-wallstreet-navy';

  return (
    <div className={`p-10 text-slate-900 ${getFontClass(tpl.font)} text-[10.5px] leading-relaxed`}>
      <div className={`${centered ? 'text-center' : ''} pb-3.5 mb-4 border-b-2`} style={{ borderColor: tpl.palette.border }}>
        <h1 className="text-2xl font-bold uppercase tracking-tight" style={{ color: tpl.palette.primary }}>
          {p.fullName || 'Your Full Name'}
        </h1>
        {p.jobTitle && <div className="text-xs font-semibold text-slate-700 mt-0.5">{p.jobTitle}</div>}
        <div className={`mt-2 ${centered ? 'flex justify-center' : ''}`}>
          <ContactInline p={p} />
        </div>
      </div>

      {cvData.summary?.trim() && (
        <section className="mb-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5" style={{ color: tpl.palette.primary, borderColor: tpl.palette.border }}>
            Summary
          </h2>
          <p className="text-slate-800 whitespace-pre-line">{cvData.summary}</p>
        </section>
      )}

      {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
        <section className="mb-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider border-b pb-0.5 mb-2" style={{ color: tpl.palette.primary, borderColor: tpl.palette.border }}>
            Professional Experience
          </h2>
          <ExperienceBlock cvData={cvData} tpl={tpl} />
        </section>
      )}

      {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
        <section className="mb-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider border-b pb-0.5 mb-2" style={{ color: tpl.palette.primary, borderColor: tpl.palette.border }}>
            Projects
          </h2>
          <ProjectsBlock cvData={cvData} tpl={tpl} />
        </section>
      )}

      {hasContent(cvData.education, ['degree', 'school']) && (
        <section className="mb-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5" style={{ color: tpl.palette.primary, borderColor: tpl.palette.border }}>
            Education
          </h2>
          {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
            <div key={i} className="flex justify-between">
              <div>
                <span className="font-bold">{edu.degree}</span> — {edu.school}
                {edu.gpa ? ` (GPA: ${edu.gpa})` : ''}
              </div>
              <span className="text-slate-600">{edu.graduationYear}</span>
            </div>
          ))}
        </section>
      )}

      {skills.length > 0 && (
        <section className="mb-4">
          <h2 className="text-[11px] font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5" style={{ color: tpl.palette.primary, borderColor: tpl.palette.border }}>
            Core Competencies
          </h2>
          <p className="text-slate-800">{skills.map((s) => s.name).join(' • ')}</p>
        </section>
      )}

      {hasContent(cvData.certifications, ['name']) && (
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5" style={{ color: tpl.palette.primary, borderColor: tpl.palette.border }}>
            Certifications
          </h2>
          {cvData.certifications.filter((c) => c.name).map((c, i) => (
            <div key={i}>
              <span className="font-semibold">{c.name}</span>
              {c.issuer ? ` — ${c.issuer}` : ''} {c.year ? `(${c.year})` : ''}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 7: BENTO CARDS MODULAR                                           */
/* ========================================================================== */
function BentoCardsTemplate({ cvData, tpl }) {
  const p = cvData.personalInfo || {};
  const skills = flattenSkills(cvData);

  return (
    <div className={`p-7 bg-slate-50 text-slate-900 ${getFontClass(tpl.font)} text-[10.5px] leading-relaxed min-h-[297mm] space-y-4`}>
      {/* Header Bento Card */}
      <div className="rounded-2xl p-6 text-white flex items-center justify-between gap-4" style={{ backgroundColor: tpl.palette.dark }}>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{p.fullName || 'Your Name'}</h1>
          {p.jobTitle && <div className="text-xs font-bold mt-1" style={{ color: tpl.palette.accent }}>{p.jobTitle}</div>}
          <div className="mt-2.5">
            <ContactInline p={p} dark />
          </div>
        </div>
        <ProfileAvatar p={p} tpl={tpl} size="md" onDark />
      </div>

      {cvData.summary?.trim() && (
        <div className="rounded-2xl bg-white border p-4 shadow-sm" style={{ borderColor: tpl.palette.border }}>
          <div className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: tpl.palette.primary }}>
            Summary
          </div>
          <p className="text-slate-700">{cvData.summary}</p>
        </div>
      )}

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-8 space-y-4">
          {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
            <div className="rounded-2xl bg-white border p-5 shadow-sm" style={{ borderColor: tpl.palette.border }}>
              <div className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: tpl.palette.primary }}>
                Experience
              </div>
              <ExperienceBlock cvData={cvData} tpl={tpl} />
            </div>
          )}

          {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
            <div className="rounded-2xl bg-white border p-5 shadow-sm" style={{ borderColor: tpl.palette.border }}>
              <div className="text-[10px] font-bold uppercase tracking-wider mb-2.5" style={{ color: tpl.palette.primary }}>
                Projects
              </div>
              <ProjectsBlock cvData={cvData} tpl={tpl} cards />
            </div>
          )}
        </div>

        <div className="col-span-4 space-y-4">
          {skills.length > 0 && (
            <div className="rounded-2xl bg-white border p-4 shadow-sm" style={{ borderColor: tpl.palette.border }}>
              <div className="text-[10px] font-bold uppercase tracking-wider mb-2.5" style={{ color: tpl.palette.primary }}>
                Skills
              </div>
              <SkillVisualizer skills={skills} tpl={tpl} />
            </div>
          )}

          {hasContent(cvData.education, ['degree', 'school']) && (
            <div className="rounded-2xl bg-white border p-4 shadow-sm" style={{ borderColor: tpl.palette.border }}>
              <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
                Education
              </div>
              {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                <div key={i} className="mb-2">
                  <div className="font-bold text-slate-900">{edu.degree}</div>
                  <div className="text-[10px] text-slate-600">{edu.school}</div>
                  <div className="text-[9.5px] text-slate-400">{edu.graduationYear}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* ARCHETYPE 8: TIMELINE & MILESTONE TRACK                                    */
/* ========================================================================== */
function TimelineTrackTemplate({ cvData, tpl }) {
  const p = cvData.personalInfo || {};
  const skills = flattenSkills(cvData);

  return (
    <div className={`p-9 text-slate-900 ${getFontClass(tpl.font)} text-[10.5px] leading-relaxed`}>
      <div className="flex items-center justify-between gap-4 pb-5 mb-5 border-b-2" style={{ borderColor: tpl.palette.primary }}>
        <div className="flex items-center gap-4">
          <ProfileAvatar p={p} tpl={tpl} size="md" ring />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{p.fullName || 'Your Name'}</h1>
            {p.jobTitle && <div className="text-xs font-bold uppercase tracking-widest mt-0.5" style={{ color: tpl.palette.primary }}>{p.jobTitle}</div>}
          </div>
        </div>
        <div className="text-right text-[10px] text-slate-600 space-y-0.5">
          {p.email && <div>{p.email}</div>}
          {p.phone && <div>{p.phone}</div>}
          {p.location && <div>{p.location}</div>}
        </div>
      </div>

      {cvData.summary?.trim() && (
        <p className="text-slate-700 mb-5">{cvData.summary}</p>
      )}

      {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
        <section className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: tpl.palette.primary }}>
            Career Milestones
          </h2>
          <ExperienceBlock cvData={cvData} tpl={tpl} timeline />
        </section>
      )}

      <div className="grid grid-cols-12 gap-6 pt-3 border-t border-slate-200">
        <div className="col-span-6 space-y-3">
          {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
                Projects
              </h2>
              <ProjectsBlock cvData={cvData} tpl={tpl} />
            </section>
          )}
          {hasContent(cvData.education, ['degree', 'school']) && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: tpl.palette.primary }}>
                Education
              </h2>
              {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                <div key={i}>
                  <span className="font-bold">{edu.degree}</span> — {edu.school} ({edu.graduationYear})
                </div>
              ))}
            </section>
          )}
        </div>
        <div className="col-span-6">
          {skills.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: tpl.palette.primary }}>
                Technical Proficiency
              </h2>
              <SkillVisualizer skills={skills} tpl={tpl} />
            </section>
          )}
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
  const skills = flattenSkills(cvData);

  return (
    <div className="p-8 font-mono text-slate-900 text-[10px] leading-relaxed">
      <div className="rounded-xl p-5 text-white mb-5 flex items-center justify-between gap-4" style={{ backgroundColor: tpl.palette.dark }}>
        <div>
          <div className="text-[9.5px] opacity-70" style={{ color: tpl.palette.accent }}>
            $ whoami --resume-spec
          </div>
          <h1 className="text-xl font-bold mt-0.5">{p.fullName || 'Developer Name'}</h1>
          {p.jobTitle && <div className="text-xs opacity-90">{p.jobTitle}</div>}
          <div className="mt-2">
            <ContactInline p={p} dark />
          </div>
        </div>
        <ProfileAvatar p={p} tpl={tpl} size="md" onDark />
      </div>

      {cvData.summary?.trim() && (
        <section className="mb-4">
          <div className="text-[10.5px] font-bold mb-1" style={{ color: tpl.palette.primary }}>
            // PROFILE
          </div>
          <p className="font-sans text-[10.5px] text-slate-700">{cvData.summary}</p>
        </section>
      )}

      {skills.length > 0 && (
        <section className="mb-4">
          <div className="text-[10.5px] font-bold mb-1.5" style={{ color: tpl.palette.primary }}>
            // TECH_STACK
          </div>
          <SkillVisualizer skills={skills} tpl={tpl} />
        </section>
      )}

      {hasContent(cvData.experience, ['role', 'company', 'bullets']) && (
        <section className="mb-4">
          <div className="text-[10.5px] font-bold mb-2" style={{ color: tpl.palette.primary }}>
            // EXPERIENCE
          </div>
          <div className="font-sans">
            <ExperienceBlock cvData={cvData} tpl={tpl} />
          </div>
        </section>
      )}

      <div className="grid grid-cols-12 gap-5 pt-2 border-t border-slate-200">
        {hasContent(cvData.projects, ['name', 'description', 'bullets']) && (
          <section className="col-span-7">
            <div className="text-[10.5px] font-bold mb-1.5" style={{ color: tpl.palette.primary }}>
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
              <div className="text-[10.5px] font-bold mb-1" style={{ color: tpl.palette.primary }}>
                // EDUCATION
              </div>
              {cvData.education.filter((e) => e.degree || e.school).map((edu, i) => (
                <div key={i} className="font-sans text-[10px] mb-1">
                  <div className="font-bold">{edu.degree}</div>
                  <div className="text-slate-600">{edu.school} ({edu.graduationYear})</div>
                </div>
              ))}
            </section>
          )}

          {hasContent(cvData.certifications, ['name']) && (
            <section>
              <div className="text-[10.5px] font-bold mb-1" style={{ color: tpl.palette.primary }}>
                // CERTS
              </div>
              {cvData.certifications.filter((c) => c.name).map((c, i) => (
                <div key={i} className="font-sans text-[10px]">
                  <span className="font-semibold">{c.name}</span> ({c.year})
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CVPreviewRenderer({ template, cvData, id = 'cv-print-area' }) {
  const tpl = getTemplateById(template);

  return (
    <div
      id={id}
      className="w-[210mm] min-h-[297mm] bg-white shadow-2xl border border-slate-200/80 rounded-sm overflow-hidden text-left"
    >
      {tpl.archetype === 'editorial-split' && <EditorialSplitTemplate cvData={cvData} tpl={tpl} />}
      {tpl.archetype === 'dark-left-sidebar' && <SidebarArchetype cvData={cvData} tpl={tpl} side="left" />}
      {tpl.archetype === 'right-sidebar-exec' && <SidebarArchetype cvData={cvData} tpl={tpl} side="right" />}
      {tpl.archetype === 'top-hero-banner' && <HeroOrDiagonalTemplate cvData={cvData} tpl={tpl} />}
      {tpl.archetype === 'geometric-diagonal' && <HeroOrDiagonalTemplate cvData={cvData} tpl={tpl} diagonal />}
      {tpl.archetype === 'swiss-grid' && <SwissGridTemplate cvData={cvData} tpl={tpl} />}
      {tpl.archetype === 'classic-ats' && <ClassicATSTemplate cvData={cvData} tpl={tpl} />}
      {tpl.archetype === 'bento-cards' && <BentoCardsTemplate cvData={cvData} tpl={tpl} />}
      {tpl.archetype === 'timeline-track' && <TimelineTrackTemplate cvData={cvData} tpl={tpl} />}
      {tpl.archetype === 'tech-dev-spec' && <TechDevSpecTemplate cvData={cvData} tpl={tpl} />}
    </div>
  );
}
