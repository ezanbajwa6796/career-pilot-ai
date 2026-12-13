export function createEmptyCV(userEmail = '', userName = '') {
  return {
    personalInfo: {
      fullName: userName || '',
      jobTitle: '',
      email: userEmail || '',
      phone: '',
      location: '',
      linkedin: '',
      github: '',
      website: '',
      behance: '',
      dateOfBirth: '',
      placeOfBirth: '',
      nationality: '',
      drivingLicense: '',
      photoUrl: '',
    },
    summary: '',
    experience: [
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        role: '',
        company: '',
        location: '',
        startDate: '',
        endDate: '',
        current: false,
        bullets: [''],
      },
    ],
    projects: [
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + 1),
        name: '',
        techStack: '',
        link: '',
        description: '',
        bullets: [''],
      },
    ],
    education: [
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + 2),
        degree: '',
        school: '',
        location: '',
        startDate: '',
        graduationYear: '',
        gpa: '',
      },
    ],
    skills: [
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + 3),
        category: 'Core Skills',
        items: [], // Can contain strings OR { name, level: 1..5 }
      },
    ],
    languages: [
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + 4),
        name: '',
        level: 'Fluent',
      },
    ],
    certifications: [
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + 5),
        name: '',
        issuer: '',
        year: '',
      },
    ],
  };
}

export function normalizeSkillItem(item) {
  if (typeof item === 'object' && item !== null) {
    return {
      name: String(item.name || item.skill || '').trim(),
      level: Math.max(1, Math.min(5, Number(item.level || 4))),
    };
  }
  return {
    name: String(item || '').trim(),
    level: 4,
  };
}

export function extractFlatSkills(cvData) {
  if (!cvData?.skills) return [];
  const out = [];
  const seen = new Set();
  for (const group of cvData.skills) {
    const items = Array.isArray(group?.items) ? group.items : [];
    for (const s of items) {
      const { name } = normalizeSkillItem(s);
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        out.push(name);
      }
    }
  }
  return out;
}
