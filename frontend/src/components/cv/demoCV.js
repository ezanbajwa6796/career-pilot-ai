export const DEMO_AVATAR_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#065f46"/>
      <stop offset="100%" stop-color="#0f766e"/>
    </linearGradient>
  </defs>
  <rect width="180" height="180" fill="url(#bg)"/>
  <circle cx="90" cy="66" r="30" fill="#d1fae5"/>
  <path d="M36 168c5-32 25-49 54-49s49 17 54 49" fill="#d1fae5"/>
</svg>`);

export const DEMO_CV_DATA = {
  personalInfo: {
    fullName: 'Chioma Okafor',
    jobTitle: 'Creative & Product Director',
    email: 'chioma.okafor@careerpilot.ai',
    phone: '+234 801 234 5678',
    location: '14 Admiralty Way, Lekki Phase 1, Lagos',
    linkedin: 'linkedin.com/in/chioma-okafor',
    github: 'github.com/chioma-okafor',
    website: 'chiomaokafor.design',
    behance: 'behance.net/chiomaokafor',
    dateOfBirth: '28/02/1991',
    placeOfBirth: 'Enugu, Nigeria',
    nationality: 'Nigerian',
    drivingLicense: 'Class B',
    photoUrl: DEMO_AVATAR_SVG,
  },
  summary:
    'Award-winning Creative & Product Director with 9+ years leading brand identity, scalable design systems, and high-conversion digital product experiences. Directed cross-functional teams of 15+ designers and engineers across fintech and SaaS to reach 1M+ users and support $250M+ growth milestones.',
  experience: [
    {
      id: 'demo-exp-1',
      role: 'Creative Director',
      company: 'Flutterwave',
      location: 'Lagos',
      startDate: 'May 2022',
      endDate: 'Present',
      current: true,
      bullets: [
        'Lead creative team of 8 designers across brand, product UX, and growth marketing.',
        'Directed global brand refresh reaching 1M+ merchants across 30+ countries.',
        'Designed executive campaign assets for $250M Series D funding announcement.',
      ],
    },
    {
      id: 'demo-exp-2',
      role: 'Senior Product Designer',
      company: 'Andela',
      location: 'Lagos',
      startDate: 'Jan 2019',
      endDate: 'Apr 2022',
      current: false,
      bullets: [
        'Created unified visual identity system for global developer talent marketplace.',
        'Produced 50+ multi-channel campaigns driving 300% increase in user engagement.',
        'Partnered with product engineering to cut checkout drop-off by 28%.',
      ],
    },
    {
      id: 'demo-exp-3',
      role: 'Lead Visual Designer',
      company: 'Paystack Studio',
      location: 'Lagos',
      startDate: 'Jul 2016',
      endDate: 'Dec 2018',
      current: false,
      bullets: [
        'Spearheaded merchant onboarding UI redesign, boosting activation rates by 41%.',
        'Established motion & typography guidelines adopted across 12 product squads.',
      ],
    },
  ],
  projects: [
    {
      id: 'demo-proj-1',
      name: 'AfroPay Design System',
      techStack: 'Figma, React, Tailwind Tokens',
      link: 'chiomaokafor.design/afropay',
      description: 'Unified 140+ accessible UI components across web & mobile checkout flows, cutting dev handoff time by 45%.',
      bullets: [],
    },
    {
      id: 'demo-proj-2',
      name: 'Motion Brand Kit',
      techStack: 'After Effects, Lottie, Blender',
      link: 'behance.net/chiomaokafor',
      description: 'Interactive 3D motion guideline library adopted by 30+ regional product and marketing teams.',
      bullets: [],
    },
  ],
  education: [
    {
      id: 'demo-edu-1',
      degree: 'B.A. Visual Arts & Design',
      school: 'University of Lagos',
      location: 'Lagos',
      startDate: 'Sep 2010',
      graduationYear: 'Jun 2014',
      gpa: '3.9',
    },
  ],
  skills: [
    {
      id: 'demo-sk-1',
      category: 'Design & Product',
      items: [
        { name: 'Figma & Design Systems', level: 5 },
        { name: 'Adobe Creative Suite', level: 5 },
        { name: 'Brand Strategy', level: 5 },
        { name: 'Motion Design', level: 4 },
      ],
    },
    {
      id: 'demo-sk-2',
      category: 'Frontend & Prototyping',
      items: [
        { name: 'React & Design Tokens', level: 4 },
        { name: '3D Design (Blender)', level: 4 },
      ],
    },
  ],
  languages: [
    { id: 'demo-lang-1', name: 'English', level: 'Native' },
    { id: 'demo-lang-2', name: 'French', level: 'Conversational' },
  ],
  certifications: [
    {
      id: 'demo-cert-1',
      name: 'Google UX Design Leadership',
      issuer: 'Coursera / Google',
      year: '2023',
    },
    {
      id: 'demo-cert-2',
      name: 'Design Systems Architecture',
      issuer: 'Figma Academy',
      year: '2024',
    },
  ],
  highlights: [
    'Featured Speaker at Africa Design Summit 2024 (2,500+ attendees)',
    'Winner — Best FinTech Brand Identity Award 2023',
  ],
};
