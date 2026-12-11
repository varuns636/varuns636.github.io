// SINGLE source of truth for every word on the site.
// Edit text here, then run `npm run dev` or `npm run build`.
// Do not invent achievements, numbers or links. Leave a TODO instead.

export interface Link {
  label: string;
  href: string;
}

export interface Hackathon {
  date: string;
  event: string;
  note?: string;
  place: string;
  result?: string;
  /** Short tag shown on wins: '1ST', 'WIN', '2ND'. Undefined = participation. */
  tag?: string;
}

export interface CaseFile {
  id: string;
  title: string;
  badge?: string;
  /** The first sentence, used as the one-line description. */
  summary: string;
  /** The rest of the write-up. */
  detail: string;
  stack: string[];
  links: Link[];
  /** Shown in mono when there are no links yet. */
  linksNote?: string;
  /** Description of the 3D object on the workbench (used for alt text). */
  object: string;
}

export interface Drawer {
  id: string;
  label: string;
  items: string[];
}

export const identity = {
  name: 'Varun S',
  firstName: 'VARUN',
  roleLine: 'AI engineer in training · CSE student',
  label: 'AI engineer in training — Bengaluru',
  headline: 'I build AI voice agents, RAG systems and privacy-first apps that run on local LLMs.',
  location: 'Bengaluru, India',
  education:
    'B.E. Computer Science & Engineering, Acharya Institute of Technology (VTU), 2024–2028, currently 5th semester',
  languages: ['English', 'Kannada', 'Hindi', 'Tamil'],
  status: 'Seeking internships',
  statusLong:
    'Seeking internships to ship real products with a team. Open to internships, research and collaborations in AI and software engineering.',
};

export const site = {
  title: 'Varun S — AI Engineer & CSE Student, Bengaluru',
  description: identity.headline,
  url: 'https://varuns636.github.io/',
  ogImage: 'https://varuns636.github.io/og-image.png',
  themeColor: '#0A0A0B',
};

export const nav = [
  { id: 'index', num: '01', label: 'Index' },
  { id: 'about', num: '02', label: 'About' },
  { id: 'case-files', num: '03', label: 'Case Files' },
  { id: 'stack', num: '04', label: 'Stack' },
  { id: 'contact', num: '05', label: 'Contact' },
];

export const about = {
  text:
    'CSE student at Acharya Institute of Technology (VTU), Bengaluru. I build where AI meets real constraints — phone memory, hackathon deadlines, food-safety rules. I care about privacy, so I prefer small local models, honest answers and interfaces that stay out of the way.',
  facts: ['B.E. CSE · 2024–2028 · 5th sem', 'Languages: EN · KN · HI · TA', 'Open to: internships · research · collabs'],
  stats: [
    { value: 10, label: 'hackathons & competitions' },
    { value: 7, label: 'case files' },
    { value: 2, label: 'podium finishes', extra: '+ Best Innovation' },
  ],
};

export const ribbons = {
  a: [
    'Voice Agents',
    'RAG',
    'Local LLMs',
    'llama.cpp',
    'Ollama',
    'LangChain',
    'ChromaDB',
    'Hybrid BM25 + Vector Search',
    'Sarvam AI',
    'On-device AI',
  ],
  b: ['Kotlin', 'Jetpack Compose', 'FastAPI', 'TypeScript', 'Next.js', 'React', 'Python', 'SQL', 'Git', 'Privacy-first'],
};

// Newest first.
export const hackathons: Hackathon[] = [
  {
    date: 'Nov 2026',
    event: 'Build With Sarvam',
    note: '24-hour AI hackathon',
    place: 'REVA University',
    result: '1st place with Jodi — prize: ₹13,000 in Sarvam API credits',
    tag: '1ST',
  },
  {
    date: 'Nov 2026',
    event: "Code for INNOVEX '26",
    note: '24-hour national hackathon',
    place: 'Nitte University',
    result: 'Jan Setu track — built SETUNEX',
  },
  { date: 'Oct 2026', event: 'National Level Hackathon 3.0', place: 'R R Institute of Technology, Bengaluru' },
  { date: 'Oct 2026', event: 'Cyber Sante', note: 'Cybersecurity week', place: 'AIT CSE department' },
  {
    date: 'Sep 2026',
    event: 'Smart India Hackathon 2026',
    note: 'Internal round',
    place: 'AIT',
    result: 'Best Team / Best Innovation with BIS Assistant',
    tag: 'WIN',
  },
  {
    date: 'Jun 2025',
    event: 'Ctrl + Alt + Compete',
    place: 'RV College of Engineering',
    note: 'With IETE & IEEE chapters; lead sponsor Synaptics',
  },
  { date: 'May 2025', event: 'Quantum Qriosity quiz', place: 'AIT Physics department', result: '2nd place', tag: '2ND' },
  {
    date: 'Mar 2025',
    event: 'Promptathon 2025 (Simba GPT)',
    place: 'Acharya AI Fest',
    note: 'With IVIS Labs',
  },
  {
    date: 'Mar 2025',
    event: 'Build for Bengaluru',
    note: '12-hour hackathon, with IEEE Bangalore Section',
    place: 'Sri Krishna Institute of Technology',
  },
  { date: '2025', event: 'Ignite O(1) competition', place: 'AIT AI & ML department' },
];

export const caseFiles: CaseFile[] = [
  {
    id: 'jodi',
    title: 'Jodi',
    badge: '1st — Build With Sarvam',
    summary: 'A 42-day voice care companion for mothers and newborns after childbirth.',
    detail:
      'Calls families in Kannada, even on basic phones. Fixed clinical rules — not AI — set green / amber / red flags, and red flags stay open until a human confirms contact. Built in 24 hours with team Return 0.',
    stack: ['Python', 'FastAPI', 'SQL', 'SQLModel', 'APScheduler', 'React', 'TypeScript', 'Sarvam AI'],
    links: [{ label: 'Source', href: 'https://github.com/varuns636/jodi' }],
    object: 'A basic feature phone ringing in Kannada next to a 42-day calendar strip',
  },
  {
    id: 'setunex',
    title: 'SETUNEX',
    badge: "Code for INNOVEX '26",
    summary: 'A guided path through Karnataka government services, in Kannada or English.',
    detail:
      'Rules decide eligibility and cite official sources; AI only explains. Tap-based screening, OCR document checks, a dependency graph that orders the steps, Kannada voice, and grievance filing with reference IDs.',
    stack: ['Python', 'FastAPI', 'React', 'Vite', 'SQLite', 'NetworkX', 'Tesseract OCR', 'Sarvam AI', 'Gemini API'],
    links: [
      { label: 'Live', href: 'https://setunex.vercel.app' },
      { label: 'Source', href: 'https://github.com/varuns636/SETUNEX' },
    ],
    object: 'A government file folder with a stamp and a string tie',
  },
  {
    id: 'annarelay',
    title: 'AnnaRelay',
    summary: 'Routes restaurant surplus food to shelters.',
    detail:
      'An LLM turns mixed-language voice notes into structured offers; a Bayesian reliability model with Thompson sampling picks collectors, and a risk model arranges backups early. Deadlines and food-safety rules are plain, tested code.',
    stack: ['TypeScript', 'Next.js', 'Express', 'SQLite', 'LLMs', 'Telegram bot'],
    links: [{ label: 'Source', href: 'https://github.com/varuns636/AnnaRelay' }],
    object: 'A food crate with a hanging tag and a paper plane on top',
  },
  {
    id: 'bis',
    title: 'BIS Standards Assistant',
    badge: 'Best Innovation — SIH 2026 (internal)',
    summary: 'A RAG chatbot over Bureau of Indian Standards documents that cites the document name and page.',
    detail:
      'Runs fully locally with Gemma 3 4B via Ollama, using hybrid BM25 + vector search over ChromaDB, with a Streamlit front end and FastAPI backend.',
    stack: ['Python', 'FastAPI', 'Streamlit', 'LangChain', 'ChromaDB', 'Ollama', 'Gemma 3 4B'],
    links: [{ label: 'Source', href: 'https://github.com/varuns636/bis-chatbot' }],
    object: 'A stack of thick standard books with a magnifying glass',
  },
  {
    id: 'vamb',
    title: 'Vamb',
    badge: 'In development',
    summary: 'A privacy-first Android voice assistant running Qwen3-1.7B on-device via llama.cpp.',
    detail:
      'Deterministic logic handles common intents first, with the local model as a fallback behind a strict-JSON safety gate. Calls and messages need spoken confirmation; sensitive data like passwords or card details is never stored.',
    stack: ['Kotlin', 'Jetpack Compose', 'llama.cpp', 'Qwen3-1.7B', 'Room', 'Android Speech'],
    links: [],
    linksNote: 'Source: classified — coming soon',
    object: 'A smartphone lying face-up with a pulsing microphone ring',
  },
  {
    id: 'audiosync',
    title: 'AudioSync',
    badge: 'v1.0.0',
    summary: 'A system-wide 10-band equaliser (31 Hz–16 kHz, ±12 dB) for all apps — no root, no internet permission.',
    detail:
      "Switches profiles for speaker, Bluetooth and wired output, and doesn't guess when the audio route is ambiguous.",
    stack: ['Kotlin', 'Jetpack Compose', 'MVVM', 'StateFlow', 'Android Audio APIs'],
    links: [
      { label: 'Download APK', href: 'https://github.com/varuns636/AudioSync/releases/latest' },
      { label: 'Source', href: 'https://github.com/varuns636/AudioSync' },
    ],
    object: 'A small 10-fader mixing console',
  },
  {
    id: 'cinebook',
    title: 'CineBook',
    badge: 'DBMS mini project',
    summary: 'A movie ticket booking system covering shows, seats, customers and bookings.',
    detail: '',
    stack: ['PHP', 'MySQL'],
    links: [{ label: 'Source', href: 'https://github.com/varuns636/dbms-project' }],
    object: 'Two movie ticket stubs and a seat-map card',
  },
];

export const drawers: Drawer[] = [
  {
    id: 'ai',
    label: 'AI/ML',
    items: ['llama.cpp', 'Ollama', 'LangChain', 'ChromaDB', 'Sentence-Transformers', 'LLM APIs'],
  },
  { id: 'mobile', label: 'Mobile', items: ['Kotlin', 'Jetpack Compose', 'Material 3', 'Coroutines', 'Room'] },
  {
    id: 'web',
    label: 'Web',
    items: ['TypeScript', 'Next.js', 'React', 'Node.js', 'Express', 'FastAPI', 'Streamlit', 'Tailwind CSS'],
  },
  { id: 'core', label: 'Core', items: ['Python', 'C', 'C++', 'Java', 'SQL', 'PHP', 'Git'] },
];

export const contact = {
  label: 'Ready to collaborate?',
  heading: "Let's build AI that runs where people are.",
  text: 'Open to internships, research and collaborations in AI & software engineering.',
  email: 'varunsit01@gmail.com',
  github: 'https://github.com/varuns636',
  linkedin: 'https://www.linkedin.com/in/varuns636',
  // Keep this exact path so old links still work.
  resume: '/varun-s-resume.pdf',
};

export const loaderLines = [
  '> boot lab.varun --mode=night',
  '> loading case files ........ 7',
  '> loading service record .... 10',
  '> calibrating voice orb ..... ok',
];
