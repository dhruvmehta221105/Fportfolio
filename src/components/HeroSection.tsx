import { useRef } from 'react';
import type { portfolioData } from '../portfolioData';
import DotField from './DotField';
import Lanyard from './hero/Lanyard';
import RotatingText from './hero/RotatingText';
import './hero/hero.css';

const HERO_ROTATING_WORDS = [
  'backends',
  'AI gateways',
  'guardrails',
  'pipelines',
  'LLM systems',
];

type HeroSectionProps = {
  person: typeof portfolioData.person;
  onScrollTo: (id: string) => void;
};

export default function HeroSection({ person }: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);

  return (
    <section
      ref={heroRef}
      id="home"
      className="hero-section hero-rebuilt"
      style={{ position: 'relative', overflow: 'hidden', contain: 'layout style paint' }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
          opacity: 0.85,
        }}
      >
        <DotField
          dotRadius={2.2}
          dotSpacing={15}
          cursorRadius={240}
          bulgeStrength={45}
          glowRadius={160}
          sparkle={false}
          waveAmplitude={0}
          gradientFrom="rgba(11, 11, 12, 0.35)"
          gradientTo="rgba(11, 11, 12, 0.20)"
          glowColor="rgba(0, 0, 0, 0.04)"
        />
      </div>

      <div className="container hero-rebuilt-container" style={{ position: 'relative', zIndex: 1 }}>
        <div className="hero-layout">
          <div className="hero-copy">
            <h1 className="hero-copy-heading">
              <span>Hi, I&apos;m Dhruv.</span>
              <span className="hero-copy-line-nowrap whitespace-nowrap">
                I build{' '}
                <RotatingText words={HERO_ROTATING_WORDS} interval={2500} />
              </span>
              <span className="hero-copy-muted text-zinc-400">for AI in production.</span>
            </h1>
            <p className="hero-copy-subline">
              Backend architect and forward deployed engineer, based in Delhi NCR.
            </p>
            <a
              className="btn-header-email hero-resume-button"
              href={person.resume.url}
              download={person.resume.filename}
            >
              View résumé <span aria-hidden="true">↗</span>
            </a>
          </div>

          <Lanyard
            heroRef={heroRef}
            name={person.name}
            photo={person.avatar}
            fallbackPhoto={person.fallbackAvatar}
          />
        </div>
      </div>
    </section>
  );
}
