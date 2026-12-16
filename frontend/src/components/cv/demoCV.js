export const DEMO_AVATAR_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4338CA"/>
      <stop offset="100%" stop-color="#3730A3"/>
    </linearGradient>
  </defs>
  <rect width="180" height="180" fill="url(#bg)"/>
  <circle cx="90" cy="66" r="30" fill="#EEF2FF"/>
  <path d="M36 168c5-32 25-49 54-49s49 17 54 49" fill="#EEF2FF"/>
</svg>`);

export const DEMO_CV_DATA = {
  personalInfo: {
    fullName: 'Your Name',
    jobTitle: 'Full-Stack AI Engineer',
    email: 'your.name@example.com',
    phone: '+1 (555) 234-5678',
    location: 'San Francisco, CA',
    linkedin: 'linkedin.com/in/yourname',
    github: 'github.com/yourname',
    website: 'yourname.dev',
    behance: '',
    dateOfBirth: '',
    placeOfBirth: '',
    nationality: '',
    drivingLicense: '',
    photoUrl: DEMO_AVATAR_SVG,
  },
  summary:
    'Full-Stack AI Engineer with 6+ years architecting production LLM pipelines, scalable React interfaces, and distributed FastAPI microservices. Delivered RAG retrieval systems and automated evaluation harnesses serving 500K+ monthly active users with 99.9% uptime.',
  experience: [
    {
      id: 'demo-exp-1',
      role: 'Senior Full-Stack AI Engineer',
      company: 'Nexus Tech',
      location: 'San Francisco, CA',
      startDate: 'May 2023',
      endDate: 'Present',
      current: true,
      bullets: [
        'Architected low-latency FastAPI inference gateway and hybrid vector search pipeline reducing p95 latency by 48%.',
        'Built real-time React + TypeScript AI workspace supporting streaming citations and automated ATS resume scoring.',
        'Mentored 5 engineers across backend API design, automated prompt regression testing, and CI/CD observability.',
      ],
    },
    {
      id: 'demo-exp-2',
      role: 'Full-Stack Software Engineer',
      company: 'Apex Cloud Systems',
      location: 'Remote',
      startDate: 'Jan 2020',
      endDate: 'Apr 2023',
      current: false,
      bullets: [
        'Led migration from monolithic REST services to modular Python microservices backed by PostgreSQL and Redis.',
        'Designed accessible React component library adopted across 8 product teams, cutting UI delivery time by 35%.',
      ],
    },
  ],
  projects: [
    {
      id: 'demo-proj-1',
      name: 'Semantic Career Retrieval Engine',
      techStack: 'Python, FastAPI, React, PostgreSQL',
      link: 'github.com/yourname/career-engine',
      description:
        'Built an end-to-end document parser and structured LLM scoring pipeline processing 10K+ resumes per day.',
      bullets: [],
    },
  ],
  education: [
    {
      id: 'demo-edu-1',
      degree: 'B.S. in Computer Science',
      school: 'State University of Technology',
      location: 'California',
      startDate: 'Sep 2016',
      graduationYear: 'May 2020',
      gpa: '3.9',
    },
  ],
  skills: [
    {
      id: 'demo-sk-1',
      category: 'Engineering & AI',
      items: [
        { name: 'Python & FastAPI', level: 5 },
        { name: 'React & TypeScript', level: 5 },
        { name: 'PostgreSQL & Supabase', level: 5 },
        { name: 'LLM Orchestration', level: 4 },
        { name: 'Tailwind CSS', level: 5 },
      ],
    },
  ],
  languages: [
    { id: 'demo-lang-1', name: 'English', level: 'Native' },
  ],
  certifications: [
    {
      id: 'demo-cert-1',
      name: 'AWS Certified Solutions Architect',
      issuer: 'Amazon Web Services',
      year: '2024',
    },
  ],
  highlights: [
    'Open-source contributor to Python async HTTP tooling (1.2K+ GitHub stars)',
  ],
};
