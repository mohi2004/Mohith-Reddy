export interface CaseFileLink {
  label: string;
  url: string;
}

export interface CaseFile {
  id: 'profile' | 'billboard' | 'vael' | 'ai' | 'skills' | 'edu';
  tag: string;
  title: string;
  subtitle?: string;
  lines: string[];
  links?: CaseFileLink[];
}

export interface RooftopDef {
  x: number;
  z: number;
  w: number;
  d: number;
  top: number;
  id: CaseFile['id'];
  mode: number;
  chapterName: string;
}

export interface BillboardStep {
  title: string;
  description: string;
}

export interface ProjectSlide {
  title: string;
  description: string;
  stack: string;
  lightX: string;
  lightY: string;
}

export interface ProcessStep {
  num: number;
  title: string;
  description: string;
}

export interface SkillGroup {
  category: string;
  items: string[];
  usedInIndices: number[];
  usedInSummary: string;
}

export const PROFILE = {
  name: 'Mohith Reddy',
  role: 'Software Engineer',
  email: 'mmohithreddy204@gmail.com',
  location: 'Hyderabad, India',
  education: 'B.Tech, Computer Science and Data Science, JBIET, 2022–2026',
  languages: 'English, Hindi, Telugu',
  billboardUrl: 'https://theworldsbiggestbillboard.com',
  aboutLead:
    'I’m Mohith, a computer science and data science graduate from Hyderabad. I build full-stack products from the interface to the database. My biggest is a live canvas of 100 million pixels, so I think a lot about rendering, queues, and what happens when two people click the same pixel.',
};

export const CASE_FILES: Record<CaseFile['id'], CaseFile> = {
  profile: {
    id: 'profile',
    tag: 'CHAPTER 1 · THE ROOFTOP',
    title: 'MOHITH REDDY',
    subtitle: 'Software Engineer · Full-Stack Developer · Product Builder',
    lines: [
      'Hyderabad, India. Computer Science and Data Science graduate with hands-on experience building and shipping full-stack products.',
      'Founder of The World’s Biggest Billboard, a live collaborative digital canvas with 100 million logical pixels.',
    ],
  },
  billboard: {
    id: 'billboard',
    tag: 'CASE FILE 01 · LIVE',
    title: 'THE WORLD’S BIGGEST BILLBOARD',
    subtitle: 'Founder & full-stack developer · Independent product',
    lines: [
      'Conceived, developed and launched a collaborative digital billboard on a 10,000 × 10,000 logical canvas (100 million pixels).',
      'Large-canvas rendering: the app navigates a massive pixel surface without rendering the entire canvas at once.',
      'Rate limiting and a queue-based booking flow to control request volume and manage bookings.',
      'Booking and checkout safeguards that prevent overlapping claims when several users reserve the same pixel area.',
      'Shareable placement cards for social platforms and other channels.',
      'More than 500,000 pixels occupied on the live canvas.',
    ],
    links: [{ label: 'theworldsbiggestbillboard.com', url: 'https://theworldsbiggestbillboard.com' }],
  },
  vael: {
    id: 'vael',
    tag: 'CASE FILE 02',
    title: 'VAEL & VAEL STUDIOS',
    subtitle: 'Next.js · TypeScript · React Native · Node.js · PostgreSQL · REST APIs',
    lines: [
      'A networking platform: PostgreSQL-backed application, REST APIs and real-time interactions.',
      'A restaurant-focused SaaS product for digital menus and AR food previews, across frontend, backend and application data structures.',
    ],
  },
  ai: {
    id: 'ai',
    tag: 'CASE FILE 03',
    title: 'AI-ASSISTED ENGINEERING',
    subtitle: 'Process, testing and smaller builds',
    lines: [
      'A structured workflow: decompose requirements, work through each implementation step, review generated code, test behaviour, diagnose errors and refine. Not one-shot prompts, not unverified code.',
      'Data testing: Azure Data Factory pipelines tested end to end, SQL source-to-target validation, results checked in Excel.',
      'Portable offline chatbot: llama.cpp, Dolphin LLM and a Windows batch launcher.',
      'Client website for Harsha Technologies (HTML, CSS), built from requirements gathered with a non-technical client.',
    ],
    links: [{ label: 'harshatechnologies.in', url: 'https://harshatechnologies.in' }],
  },
  skills: {
    id: 'skills',
    tag: 'THE LAB · SKILLS',
    title: 'TECHNICAL SKILLS',
    lines: [
      'Programming: Python, Java, JavaScript, TypeScript, C/C++',
      'Frontend: React, Next.js, React Native, HTML, CSS',
      'Backend & APIs: Node.js, REST APIs, client-server architecture',
      'Databases: PostgreSQL, SQL (joins, aggregations, DDL/DML), relational data modelling',
      'AI & engineering: AI-assisted workflows, code review, debugging, testing, validation, local LLM deployment',
      'Data & tools: Azure Data Factory, Excel, Tableau, Git/GitHub, Linux',
      'Systems: large-canvas rendering, rate limiting, queue-based workflows, concurrency safeguards',
    ],
  },
  edu: {
    id: 'edu',
    tag: 'FINAL ROOFTOP · EDUCATION & CONTACT',
    title: 'THE LAST PANEL',
    subtitle: 'B.Tech, Computer Science & Data Science · 2022–2026',
    lines: [
      'Joginpally Bhaskar Institute of Engineering & Technology (JBIET).',
      'Languages: English, Hindi, Telugu.',
    ],
    links: [
      { label: 'mmohithreddy204@gmail.com', url: 'mailto:mmohithreddy204@gmail.com' },
      { label: 'theworldsbiggestbillboard.com', url: 'https://theworldsbiggestbillboard.com' },
    ],
  },
};

export const ROOFTOPS: RooftopDef[] = [
  { x: 0, z: 0, w: 16, d: 14, top: 12, id: 'profile', mode: 0, chapterName: 'CH.1 · THE ROOFTOP' },
  { x: 26, z: -2, w: 14, d: 12, top: 11, id: 'billboard', mode: 0, chapterName: 'CH.2 · THE BILLBOARD' },
  { x: 52, z: 3, w: 16, d: 12, top: 11, id: 'vael', mode: 1, chapterName: 'CH.3 · THE FLATLAND' },
  { x: 79, z: -1, w: 18, d: 14, top: 10, id: 'ai', mode: 1, chapterName: 'CH.4 · THE WORKSHOP' },
  { x: 105, z: 4, w: 14, d: 12, top: 10, id: 'skills', mode: 2, chapterName: 'CH.5 · THE GRID' },
  { x: 131, z: 0, w: 18, d: 16, top: 9, id: 'edu', mode: 0, chapterName: 'CH.6 · FINAL ROOFTOP' },
];

export const GAME_BEATS: [number, string][] = [
  [-1, 'Hyderabad. Rain on the rooftops. Below, a hundred million pixels wait to be claimed.'],
  [4, 'A gap ahead. Hold F, or click, near a glowing hook to swing. Let go to fly.'],
  [26, 'A case file glows on this roof. Stand close and press E.'],
  [30, 'A rift in the skyline. Step through and the world changes axis.'],
  [52, 'Flatland. The city lost a dimension: only left, right and up remain.'],
  [84, 'Another rift. Now the city is seen from above.'],
  [112, 'The last rooftop. You climbed this far, so read the final panel.'],
];

export const BILLBOARD_STEPS: BillboardStep[] = [
  {
    title: 'Draws only what you can see.',
    description: 'A 100-million-pixel surface stays fast because only the visible part is rendered.',
  },
  {
    title: 'Queues the rush.',
    description: 'A queue and rate limiting keep booking traffic under control.',
  },
  {
    title: 'One pixel, one owner.',
    description: 'Checkout safeguards stop two people from claiming the same pixels.',
  },
  {
    title: 'Share your spot.',
    description: 'Shareable placement cards let owners post their spot anywhere.',
  },
  {
    title: 'Try it yourself.',
    description:
      'More than 500,000 pixels are taken on the live canvas. Move over the demo, or tap, to claim some.',
  },
];

export const MORE_PROJECTS: ProjectSlide[] = [
  {
    title: 'VAEL',
    description: 'A networking platform with a PostgreSQL backend, REST APIs and real-time interactions.',
    stack: 'Next.js, TypeScript, PostgreSQL, REST APIs',
    lightX: '90%',
    lightY: '8%',
  },
  {
    title: 'VAEL Studios',
    description: 'Restaurant software for digital menus and AR food previews, built from front end to back end.',
    stack: 'Next.js, React Native, Node.js',
    lightX: '12%',
    lightY: '12%',
  },
  {
    title: 'Data pipeline testing',
    description:
      'End-to-end checks of ingestion and transformation, with SQL source-to-target validation and results verified in Excel.',
    stack: 'Azure Data Factory, SQL, Excel',
    lightX: '50%',
    lightY: '100%',
  },
  {
    title: 'Harsha Technologies',
    description: 'A responsive business website, built from the requirements of a non-technical client.',
    stack: 'HTML, CSS · harshatechnologies.in',
    lightX: '85%',
    lightY: '90%',
  },
  {
    title: 'Offline AI chatbot',
    description: 'A portable assistant that runs from a launcher on a laptop, with no conventional installation.',
    stack: 'llama.cpp, Windows Batch',
    lightX: '8%',
    lightY: '70%',
  },
];

export const PROCESS_STEPS: ProcessStep[] = [
  {
    num: 1,
    title: 'Break it down',
    description: 'Split the requirement into small tasks that I can check one at a time.',
  },
  {
    num: 2,
    title: 'Generate, then read',
    description: 'AI writes a first pass. I review the code before any of it stays.',
  },
  {
    num: 3,
    title: 'Test and break it',
    description: 'Run it, try to make it fail, and trace every error back to its cause.',
  },
  {
    num: 4,
    title: 'Validate the result',
    description: 'Confirm the final behavior matches the requirement before it ships.',
  },
];

export const SKILL_PROJECTS = [
  'The World’s Biggest Billboard',
  'VAEL',
  'VAEL Studios',
  'Data pipeline testing',
  'Harsha Technologies',
  'Offline AI chatbot',
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    category: 'Languages',
    items: ['Python', 'Java', 'JavaScript', 'TypeScript', 'C and C++'],
    usedInIndices: [1, 2],
    usedInSummary: 'TypeScript in VAEL and VAEL Studios',
  },
  {
    category: 'Frontend',
    items: ['React', 'Next.js', 'React Native', 'HTML', 'CSS'],
    usedInIndices: [1, 2, 4],
    usedInSummary: 'VAEL, VAEL Studios and Harsha Technologies',
  },
  {
    category: 'Backend',
    items: ['Node.js', 'REST APIs', 'Client-server architecture'],
    usedInIndices: [1, 2],
    usedInSummary: 'VAEL and VAEL Studios',
  },
  {
    category: 'Data',
    items: ['PostgreSQL', 'SQL', 'Azure Data Factory', 'Excel', 'Tableau'],
    usedInIndices: [1, 2, 3],
    usedInSummary: 'Data pipeline testing, and VAEL’s database',
  },
  {
    category: 'Systems',
    items: ['Large-canvas rendering', 'Rate limiting', 'Queue-based workflows', 'Concurrency safeguards'],
    usedInIndices: [0],
    usedInSummary: 'The World’s Biggest Billboard',
  },
  {
    category: 'Tools',
    items: ['Git and GitHub', 'Linux', 'Local LLM deployment'],
    usedInIndices: [5],
    usedInSummary: 'Offline AI chatbot',
  },
  {
    category: 'Beyond code',
    items: ['B.Tech, Computer Science and Data Science', 'JBIET, 2022–2026', 'Spoken: English, Hindi, Telugu'],
    usedInIndices: [],
    usedInSummary: 'JBIET, Hyderabad',
  },
];
