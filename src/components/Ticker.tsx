import type { portfolioData } from '../portfolioData';

type TickerProps = { person: typeof portfolioData.person };

export default function Ticker({ person }: TickerProps) {
  const items = [
    person.name,
    'Backend Architecture',
    'AI Integration',
    'LLM Security',
    'Voice & Transcription',
    'Forward Deployed',
    'Node.js & Python',
    'FastAPI',
    'PostgreSQL & MongoDB'
  ];

  return (
    <div className="ticker-wrap">
      <div className="ticker">
        {[false, true].map((hidden) => (
          <div key={String(hidden)} className="ticker-item-group" aria-hidden={hidden || undefined}>
            {items.map((item, index) => (
              <span key={`${item}-${index}`} className="ticker-item">{index === 2 ? <span className="accent">{item}</span> : item}{index < items.length - 1 && <span className="ticker-dot">✦</span>}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
