export type Project = {
  id: number;
  title: string;
  shortTitle: string;
  image: string;
  description: string;
  github: string;
  tech: string[];
  highlights: string[];
};

export type Experience = {
  role: string;
  date: string;
  company: string;
  employmentType?: string;
  location?: string;
  description?: string;
  bullets: string[];
};

export type Research = {
  venue: string;
  title: string;
  description: string;
  recognition: string;
  url: string;
};

export type Certification = {
  name: string;
  issuer: string;
  date: string;
  credentialId: string;
  url: string;
};

export const portfolioData = {
  person: {
    name: 'Dhruv Mehta',
    firstName: 'Dhruv',
    logoName: 'Dhruv Mehta',
    headline: ['BACKEND', 'ARCHITECT', 'FOR AI.'],
    greeting: "Hi, I'm Dhruv.",
    avatar: '/avatar.webp',
    fallbackAvatar: '/avatar.png',
    location: 'Backend systems for AI in production. Forward deployed.',
    specialties: ['Node.js', 'Python', 'PostgreSQL', 'LLM & Voice'],
    intro: "I design backend systems where AI is one component among many: request pipelines, security layers, evaluation, and the failure handling that decides whether an AI feature survives real users. I've worked with AI voice and transcription models backed by PostgreSQL, and I build close to the problem, inside the environment it lives in.",
    about: "I design backend systems where AI is one component among many: request pipelines, security layers, evaluation, and the failure handling that decides whether an AI feature survives real users. I've worked with AI voice and transcription models backed by PostgreSQL, and I build close to the problem, inside the environment it lives in.",
    availableForWork: true,
    resume: {
      url: '/dhruv-mehta-resume.pdf',
      filename: 'Dhruv_Mehta_Resume.pdf'
    }
  },
  navigation: {
    items: ['projects', 'skills', 'unscripted', 'about', 'contact'],
    aboutLabel: 'education & experience'
  },
  skills: [
    'Backend Architecture',
    'LLM Integration',
    'AI Security',
    'Voice & Transcription Models',
    'REST APIs',
    'Evaluation Pipelines',
    'Node.js',
    'Express.js',
    'Python',
    'FastAPI',
    'TypeScript',
    'PostgreSQL',
    'MongoDB',
    'JavaScript',
    'C++',
    'Git & GitHub',
    'React',
    'Next.js'
  ],
  projects: [
    {
      id: 1,
      title: 'Visor',
      shortTitle: 'Visor',
      image: '/visor.png',
      description: 'LLM security gateway. Visor sits between applications and language models and inspects every request on the way in and every response on the way out. It catches prompt injection, jailbreaks, malicious prompts, and sensitive-data leakage, then enforces security policy at both ends of the inference pipeline. Built as a REST service on Node.js and Express with MongoDB, Groq for LLM inference, asynchronous request processing, and automated security testing.',
      github: 'https://github.com/dhruvmehta221105/Visor',
      tech: ['LLM Security', 'AI Gateway', 'Prompt Injection', 'Jailbreak Detection', 'DLP', 'Policy Enforcement', 'Node.js', 'Express.js', 'MongoDB', 'Groq'],
      highlights: [
        '2-stage request inspection pipeline',
        '2-phase security policy enforcement'
      ]
    },
    {
      id: 0,
      title: 'GitHired',
      shortTitle: 'GitHired',
      image: '/githired.png',
      description: 'AI interview preparation platform. GitHired runs realistic mock technical interviews and gives candidates feedback they can act on. Questioning adapts to each answer, candidates can respond by voice or text, and company-wise DSA practice sits alongside it. KiKo, a personalised chatbot, guides preparation between sessions. Everything runs through a Node.js and Express REST API with MongoDB and a React front end, with OpenAI for orchestration and Whisper for speech-to-text.',
      github: 'https://github.com/dhruvmehta221105/GitHired',
      tech: ['AI Interviews', 'Evaluation Pipeline', 'OpenAI', 'Whisper STT', 'REST API', 'Node.js', 'MongoDB', 'React.js'],
      highlights: [
        'Company-specific DSA question practice',
        'KiKo personalised chatbot',
        'Voice + text interaction',
        'Adaptive questioning'
      ]
    }
  ] satisfies Project[],
  education: {
    degree: 'B.Tech in Computer Science and Engineering',
    university: 'Bennett University',
    status: 'Currently: 3rd Year',
    graduation: 'Class of 2028'
  },
  research: {
    venue: 'Springer ICCCN 2025',
    title: 'Building the Decentralized Future: Blockchain Innovation with Ethereum at the Core',
    description: 'Published and presented research on Ethereum and decentralized systems, work that shaped how I think about trust, consensus, and what a system can guarantee without a central authority.',
    recognition: 'Awarded First Prize among international research presentations at the Springer International Conference organized in collaboration with Manchester Metropolitan University, UK.',
    url: 'https://link.springer.com/chapter/10.1007/978-3-032-21499-7_27'
  } satisfies Research,
  certifications: [
    {
      name: 'Programming in Python',
      issuer: 'Meta',
      date: 'Issued Feb 2026',
      credentialId: 'OUT6MC6AEX30',
      url: 'https://www.coursera.org/account/accomplishments/verify/OUT6MC6AEX30'
    },
    {
      name: 'Introduction to Back-End Development',
      issuer: 'Meta',
      date: 'Issued Jan 2026',
      credentialId: '7GW0H2L9HF6U',
      url: 'https://www.coursera.org/account/accomplishments/verify/7GW0H2L9HF6U'
    }
  ] satisfies Certification[],
  experience: [
    {
      role: 'Vice President, Operations',
      company: 'E-Cell, Bennett University',
      date: 'Sep 2026 - Present',
      description: 'Run operations for entrepreneurship programs, coordinating teams, timelines, and execution across initiatives.',
      bullets: []
    },
    {
      role: 'Design Lead',
      company: 'GDG On Campus, Bennett University',
      date: 'Sep 2025 - May 2026',
      description: 'Led visual direction and communication for a developer community.',
      bullets: []
    },
    {
      role: 'Design Lead',
      company: 'E-Cell, Bennett University',
      date: 'Jan 2025 - Dec 2025',
      description: 'Directed design and brand communication for student entrepreneurship programs.',
      bullets: []
    }
  ] as Experience[],
  contact: {
    message: "I'm looking for internships in backend engineering, AI infrastructure, and forward deployed engineering, where I can work close to real problems and real users. If you're building something where AI has to hold up in production, I'd like to hear about it.",
    email: 'dhruv.mehta3141@gmail.com',
    phone: '+91 7986692577',
    phoneHref: 'tel:7986692577',
    github: 'https://github.com/dhruvmehta221105',
    linkedin: 'https://www.linkedin.com/in/dhruv-mehta22'
  }
};
