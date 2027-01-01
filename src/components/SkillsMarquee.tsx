import React from 'react';
import './SkillsMarquee.css';

interface SkillRow {
  id: string;
  direction: 'left' | 'right';
  speed: number; // in seconds
  items: string[];
}

const SKILL_ROWS: SkillRow[] = [
  {
    id: 'row-1',
    direction: 'left',
    speed: 40,
    items: [
      'Python',
      'TypeScript',
      'Node.js',
      'Express.js',
      'FastAPI',
      'PostgreSQL',
      'MongoDB',
      'SQL',
      'REST APIs',
      'JavaScript',
    ],
  },
  {
    id: 'row-2',
    direction: 'right',
    speed: 42,
    items: [
      'OpenAI API',
      'Groq',
      'Whisper STT',
      'LLM Integration',
      'LLM Security',
      'Prompt Engineering',
      'Evaluation Pipelines',
      'LangChain',
    ],
  },
  {
    id: 'row-3',
    direction: 'left',
    speed: 38,
    items: [
      'React',
      'Next.js',
      'TailwindCSS',
      'Docker',
      'Git',
      'GitHub Actions',
      'Vercel',
      'Redis',
    ],
  },
];

export default function SkillsMarquee() {
  return (
    <div className="skills-index-wrapper">
      <p className="skills-index-caption">
        The tools I use to design backends, integrate AI, and ship full-stack systems. Hover to pause.
      </p>

      <div className="skills-marquee-board" aria-label="Technical skills interactive index">
        {SKILL_ROWS.map((row) => (
          <div
            key={row.id}
            className="skills-marquee-row"
            style={{ '--speed': `${row.speed}s` } as React.CSSProperties}
          >
            {/* We render 2 identical tracks per row to produce a seamless 100% loop */}
            {[0, 1].map((copyIndex) => (
              <div
                key={copyIndex}
                className={`skills-marquee-track ${
                  row.direction === 'left' ? 'scroll-left' : 'scroll-right'
                }`}
                aria-hidden={copyIndex > 0 ? true : undefined}
              >
                {row.items.map((skill, itemIndex) => (
                  <span
                    key={`${skill}-${itemIndex}`}
                    className="skills-marquee-item"
                    title={`Technology: ${skill}`}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
