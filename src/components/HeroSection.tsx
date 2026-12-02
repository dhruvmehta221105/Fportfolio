import { useRef } from 'react';
import type { portfolioData } from '../portfolioData';
import DotField from './DotField';
import Lanyard from './hero/Lanyard';
import './hero/hero.css';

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
      style={{ position: 'relative', overflow: 'hidden' }}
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
          dotSpacing={14}
          bulgeStrength={60}
          glowRadius={180}
          sparkle={false}
          waveAmplitude={0.4}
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
              <span>I build the backends</span>
              <span className="hero-copy-muted">AI runs on.</span>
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
