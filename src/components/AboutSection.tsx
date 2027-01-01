import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';
import type { portfolioData } from '../portfolioData';

gsap.registerPlugin(ScrollTrigger);

type AboutSectionProps = {
  education: typeof portfolioData.education;
  research: typeof portfolioData.research;
  certifications: typeof portfolioData.certifications;
  experience: typeof portfolioData.experience;
};

const chapters = [
  { id: 'education', label: 'Education', time: 2.2, mobileTime: 2.5 },
  { id: 'experience', label: 'Experience', time: 7.0, mobileTime: 7.2 },
  { id: 'research', label: 'Research & Honors', time: 11.6, mobileTime: 11.8 }
];

const roleCardThemes = [
  { bg: '#e2527f', fg: '#111112', tag: 'Operations' },
  { bg: '#b8e3c5', fg: '#111112', tag: 'Community' },
  { bg: '#fbf7ee', fg: '#111112', tag: 'Design' }
];

const fanAngles = [-8, 0, 8];
const fanOffsetsY = [22, -10, 22];

export default function AboutSection({
  education,
  research,
  certifications,
  experience
}: AboutSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const idCardInnerRef = useRef<HTMLDivElement>(null);
  const tiltXRef = useRef<((value: number) => void) | null>(null);
  const tiltYRef = useRef<((value: number) => void) | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const [activeChapter, setActiveChapter] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    const mm = gsap.matchMedia();

    if (document.fonts) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      if (idCardInnerRef.current) {
        gsap.set(idCardInnerRef.current, { rotationX: 0, rotationY: 0 });
        tiltXRef.current = gsap.quickTo(idCardInnerRef.current, 'rotationX', { duration: 0.65, ease: 'power3.out' });
        tiltYRef.current = gsap.quickTo(idCardInnerRef.current, 'rotationY', { duration: 0.65, ease: 'power3.out' });
      }

      const ctx = gsap.context(() => {
        const worlds = gsap.utils.toArray<HTMLElement>('.edu-world', stage);
        const [worldOne, worldTwo, worldThree] = worlds;
        const linesOf = (el: HTMLElement) => el.querySelectorAll('[data-line]');

        gsap.set(worlds, { transformPerspective: 1500, transformOrigin: '50% 50%' });
        gsap.set(worlds, { autoAlpha: 0 });
        gsap.set(worldOne, { autoAlpha: 1, rotationY: 0, rotationX: 0, xPercent: 0, yPercent: 0 });
        gsap.set(stage, { backgroundColor: '#f2c230' });
        gsap.set('.edu-paper-artifact', { transformPerspective: 1200 });
        gsap.set(linesOf(worldTwo), { yPercent: 120 });
        gsap.set('.edu-role-card-outer', { autoAlpha: 0 });
        gsap.set(linesOf(worldThree), { yPercent: 120 });
        gsap.set('.edu-paper-artifact, .edu-research-fade, .edu-seal-stamp', { autoAlpha: 0 });

        const intro = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 60%',
            toggleActions: 'play none none reverse'
          }
        });
        intro
          .fromTo(linesOf(worldOne), { yPercent: 120 }, { yPercent: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' }, 0)
          .fromTo(
            '.edu-id-card-wrap',
            { y: 110, rotationY: -24, rotationX: 20, autoAlpha: 0 },
            { y: 0, rotationY: 0, rotationX: 0, autoAlpha: 1, duration: 1.2, ease: 'power3.out' },
            0.15
          )
          .fromTo(
            '.edu-float-chip',
            { scale: 0, autoAlpha: 0 },
            { scale: 1, autoAlpha: 1, duration: 0.65, stagger: 0.1, ease: 'back.out(2.2)' },
            0.65
          )
          .fromTo(
            '.edu-intro-fade',
            { y: 26, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.1, ease: 'power2.out' },
            0.35
          );

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1.15,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (progressRef.current) {
                progressRef.current.style.transform = `scaleX(${self.progress})`;
              }
              const next = self.progress < 0.28 ? 0 : self.progress < 0.63 ? 1 : 2;
              setActiveChapter((prev) => (prev === next ? prev : next));
            }
          }
        });

        timelineRef.current = tl;

        gsap.to('.edu-id-card', {
          y: -8,
          duration: 2.8,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true
        });

        tl.to('.edu-prelude', { yPercent: -100, duration: 1.1, ease: 'power2.inOut' }, 0.35)
          .to('.edu-prelude-inner', { yPercent: -35, duration: 1.1, ease: 'power1.inOut' }, 0.35)
          .fromTo(
            '.edu-id-card',
            { rotationY: -16, rotationX: 8, rotationZ: 0 },
            { rotationY: 16, rotationX: -5, rotationZ: -2, duration: 3.4, ease: 'sine.inOut' },
            0
          )
          .to('.edu-bg-giant--one', { xPercent: -16, rotation: 6, duration: 3.4, ease: 'sine.inOut' }, 0)

          .to(worldOne, {
            rotationY: -88,
            xPercent: -52,
            scale: 0.92,
            duration: 1.05,
            ease: 'power2.in'
          }, 3.4)
          .to(worldOne, { autoAlpha: 0, duration: 0.28, ease: 'power1.out' }, 4.15)
          .to(stage, { backgroundColor: '#545388', duration: 1.2, ease: 'power1.inOut' }, 3.4)
          .to('.edu-exp-topbar, .edu-exp-nav-btn', { color: '#fbf7ee', duration: 0.9, ease: 'power1.inOut' }, 3.55)

          .set(worldTwo, { autoAlpha: 1 }, 3.92)
          .fromTo(
            worldTwo,
            { rotationY: 86, xPercent: 52, scale: 0.94 },
            { rotationY: 0, xPercent: 0, scale: 1, duration: 1.15, ease: 'power2.out', immediateRender: false },
            3.92
          )
          .fromTo(
            linesOf(worldTwo),
            { yPercent: 120 },
            { yPercent: 0, duration: 0.75, stagger: 0.1, ease: 'power3.out', immediateRender: false },
            4.35
          )
          .fromTo(
            '.edu-role-card-outer',
            {
              x: (_index: number, target: HTMLElement) => {
                const parent = target.parentElement;
                const cardWidth = target.offsetWidth;
                const center = parent ? (parent.clientWidth - cardWidth) / 2 - target.offsetLeft : 0;
                return center;
              },
              y: 150,
              rotation: 0,
              scale: 0.88,
              autoAlpha: 0
            },
            {
              x: 0,
              y: (index: number) => fanOffsetsY[index] ?? 0,
              rotation: (index: number) => fanAngles[index] ?? 0,
              scale: 1,
              autoAlpha: 1,
              duration: 1.25,
              stagger: 0.2,
              ease: 'back.out(1.15)',
              immediateRender: false
            },
            4.5
          )
          .to('.edu-bg-giant--two', { yPercent: -22, duration: 2.5, ease: 'none' }, 5.4)
          .to('.edu-role-card-outer', { y: (index: number) => (fanOffsetsY[index] ?? 0) - 12, duration: 1.2, ease: 'sine.inOut' }, 6.2)

          .to(worldTwo, {
            rotationX: -88,
            yPercent: -52,
            scale: 0.92,
            duration: 1.05,
            ease: 'power2.in'
          }, 8.0)
          .to(worldTwo, { autoAlpha: 0, duration: 0.28, ease: 'power1.out' }, 8.75)
          .to(stage, { backgroundColor: '#8a3d4e', duration: 1.2, ease: 'power1.inOut' }, 8.0)

          .set(worldThree, { autoAlpha: 1 }, 8.52)
          .fromTo(
            worldThree,
            { rotationX: 86, yPercent: 52, scale: 0.94 },
            { rotationX: 0, yPercent: 0, scale: 1, duration: 1.15, ease: 'power2.out', immediateRender: false },
            8.52
          )
          .fromTo(
            linesOf(worldThree),
            { yPercent: 120 },
            { yPercent: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out', immediateRender: false },
            8.95
          )
          .fromTo(
            '.edu-paper-artifact',
            { y: 130, rotation: 16, rotationX: 28, autoAlpha: 0 },
            { y: 0, rotation: 4, rotationX: 0, autoAlpha: 1, duration: 1.0, ease: 'power3.out', immediateRender: false },
            9.1
          )
          .fromTo(
            '.edu-research-fade',
            { y: 24, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.65, stagger: 0.09, ease: 'power2.out', immediateRender: false },
            9.25
          )
          .fromTo(
            '.edu-seal-stamp',
            { scale: 2.8, rotation: 32, autoAlpha: 0 },
            { scale: 1, rotation: -14, autoAlpha: 1, duration: 0.5, ease: 'power4.in', immediateRender: false },
            10.0
          )
          .to('.edu-paper-artifact', { keyframes: [{ x: -7, duration: 0.07 }, { x: 6, duration: 0.07 }, { x: -3, duration: 0.07 }, { x: 0, duration: 0.07 }], immediateRender: false }, 10.5)
          .to({}, { duration: 0.1 }, 13.4);
      }, stage);

      return () => {
        tiltXRef.current = null;
        tiltYRef.current = null;
        timelineRef.current = null;
        ctx.revert();
      };
    });

    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const worlds = gsap.utils.toArray<HTMLElement>('.edu-world', stage);
        const [worldOne, worldTwo, worldThree] = worlds;
        const linesOf = (el: HTMLElement) => el.querySelectorAll('[data-line]');
        const mobileAngles = [-2, 1.5, -1];

        gsap.set(worlds, { transformStyle: 'flat', transformOrigin: '50% 50%' });
        gsap.set(worlds, { autoAlpha: 0 });
        gsap.set(worldOne, { autoAlpha: 1 });
        gsap.set(stage, { backgroundColor: '#f2c230' });
        gsap.set(linesOf(worldTwo), { yPercent: 120 });
        gsap.set('.edu-role-card-outer', { autoAlpha: 0 });
        gsap.set(linesOf(worldThree), { yPercent: 120 });
        gsap.set('.edu-paper-artifact, .edu-research-fade, .edu-seal-stamp', { autoAlpha: 0 });

        const intro = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 65%',
            toggleActions: 'play none none reverse'
          }
        });
        intro
          .fromTo(linesOf(worldOne), { yPercent: 120 }, { yPercent: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out' }, 0)
          .fromTo(
            '.edu-id-card-wrap',
            { y: 60, rotation: -5, autoAlpha: 0 },
            { y: 0, rotation: 0, autoAlpha: 1, duration: 1.0, ease: 'power3.out' },
            0.1
          )
          .fromTo(
            '.edu-float-chip',
            { scale: 0, autoAlpha: 0 },
            { scale: 1, autoAlpha: 1, duration: 0.55, stagger: 0.08, ease: 'back.out(2)' },
            0.5
          );

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1.1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (progressRef.current) {
                progressRef.current.style.transform = `scaleX(${self.progress})`;
              }
              const next = self.progress < 0.28 ? 0 : self.progress < 0.65 ? 1 : 2;
              setActiveChapter((prev) => (prev === next ? prev : next));
            }
          }
        });

        timelineRef.current = tl;

        tl.to('.edu-prelude', { yPercent: -100, duration: 1.2, ease: 'sine.inOut' }, 0.35)
          .to('.edu-prelude-inner', { yPercent: -22, duration: 1.2, ease: 'sine.out' }, 0.35)
          .fromTo(
            '.edu-id-card',
            { rotation: -2 },
            { rotation: 2, duration: 3.4, ease: 'sine.inOut' },
            0
          )

          .to(worldOne, { xPercent: -30, yPercent: -4, scale: 0.93, duration: 1.25, ease: 'sine.inOut' }, 3.4)
          .to(worldOne, { autoAlpha: 0, duration: 0.8, ease: 'sine.inOut' }, 3.75)
          .to(stage, { backgroundColor: '#545388', duration: 1.6, ease: 'sine.inOut' }, 3.35)
          .to('.edu-exp-topbar, .edu-exp-nav-btn', { color: '#fbf7ee', duration: 1.2, ease: 'sine.inOut' }, 3.6)

          .fromTo(
            worldTwo,
            { xPercent: 30, yPercent: 4, scale: 1.05 },
            { xPercent: 0, yPercent: 0, scale: 1, duration: 1.5, ease: 'power2.out', immediateRender: false },
            3.6
          )
          .fromTo(
            worldTwo,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.85, ease: 'sine.out', immediateRender: false },
            3.85
          )
          .fromTo(
            linesOf(worldTwo),
            { yPercent: 100 },
            { yPercent: 0, duration: 0.95, stagger: 0.12, ease: 'power2.out', immediateRender: false },
            4.3
          )
          .fromTo(
            '.edu-role-card-outer',
            {
              y: (index: number, target: HTMLElement) => {
                const gap = parseFloat(getComputedStyle(target.parentElement || target).rowGap) || 10;
                return -(index - 1) * (target.offsetHeight + gap) * 0.75;
              },
              scale: 0.96,
              rotation: 0,
              autoAlpha: 0
            },
            {
              y: 0,
              scale: 1,
              rotation: (index: number) => mobileAngles[index] ?? 0,
              autoAlpha: 1,
              duration: 1.35,
              stagger: 0.22,
              ease: 'power3.out',
              immediateRender: false
            },
            4.65
          )

          .to(worldTwo, { yPercent: -28, xPercent: 4, scale: 0.94, duration: 1.25, ease: 'sine.inOut' }, 8.4)
          .to(worldTwo, { autoAlpha: 0, duration: 0.8, ease: 'sine.inOut' }, 8.75)
          .to(stage, { backgroundColor: '#8a3d4e', duration: 1.6, ease: 'sine.inOut' }, 8.35)

          .fromTo(
            worldThree,
            { yPercent: 28, xPercent: -4, scale: 1.05 },
            { yPercent: 0, xPercent: 0, scale: 1, duration: 1.5, ease: 'power2.out', immediateRender: false },
            8.65
          )
          .fromTo(
            worldThree,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.85, ease: 'sine.out', immediateRender: false },
            8.9
          )
          .fromTo(
            linesOf(worldThree),
            { yPercent: 100 },
            { yPercent: 0, duration: 1.0, stagger: 0.14, ease: 'power2.out', immediateRender: false },
            9.1
          )
          .fromTo(
            '.edu-paper-artifact',
            { y: 60, rotation: 6, autoAlpha: 0 },
            { y: 0, rotation: 3, autoAlpha: 1, duration: 1.2, ease: 'power2.out', immediateRender: false },
            9.3
          )
          .fromTo(
            '.edu-research-fade',
            { y: 20, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.85, stagger: 0.12, ease: 'power2.out', immediateRender: false },
            9.5
          )
          .fromTo(
            '.edu-seal-stamp',
            { scale: 2.1, rotation: 24, autoAlpha: 0 },
            { scale: 1, rotation: -14, autoAlpha: 1, duration: 0.65, ease: 'power3.in', immediateRender: false },
            10.4
          )
          .to('.edu-paper-artifact', { keyframes: [{ x: -3, duration: 0.08 }, { x: 3, duration: 0.08 }, { x: -1, duration: 0.08 }, { x: 0, duration: 0.08 }], immediateRender: false }, 11.05)
          .to({}, { duration: 0.1 }, 13.2);
      }, stage);

      return () => {
        timelineRef.current = null;
        ctx.revert();
      };
    });

    return () => mm.revert();
  }, []);

  const handleCardTilt = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!tiltXRef.current || !tiltYRef.current || !window.matchMedia('(min-width: 1024px)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    tiltXRef.current(-py * 12);
    tiltYRef.current(px * 15);
  };

  const resetCardTilt = () => {
    tiltXRef.current?.(0);
    tiltYRef.current?.(0);
  };

  const goToChapter = (index: number) => {
    const section = sectionRef.current;
    if (!section) return;

    const tl = timelineRef.current;
    const isDesktop = window.matchMedia('(min-width: 1024px)').matches;

    if (tl?.scrollTrigger) {
      const st = tl.scrollTrigger;
      const chapterTime = isDesktop ? chapters[index].time : chapters[index].mobileTime;
      const targetProgress = chapterTime / tl.duration();
      const targetY = st.start + (st.end - st.start) * targetProgress;
      const lenis = (window as unknown as { __lenis?: Lenis }).__lenis;
      if (lenis) {
        lenis.scrollTo(targetY, { duration: 1.6 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
      return;
    }

    const targetEl = section.querySelectorAll<HTMLElement>('.edu-world')[index];
    targetEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section ref={sectionRef} id="about" className="edu-exp-section" aria-label="Education and Experience">
      <div className="edu-exp-sticky">
        <div ref={stageRef} className="edu-exp-stage">
          <div className="edu-exp-grain" aria-hidden="true" />

          <div className="edu-exp-topbar">
            <p className="edu-exp-brand">
              <span className="edu-exp-brand-dot" aria-hidden="true" />
              The path so far
            </p>
            <p className="edu-exp-counter">0{activeChapter + 1} <span>/ 03</span></p>
          </div>

          <nav className="edu-exp-nav" aria-label="Education and experience chapters">
            {chapters.map((chapter, index) => (
              <button
                key={chapter.id}
                type="button"
                className={`edu-exp-nav-btn${activeChapter === index ? ' is-active' : ''}`}
                onClick={() => goToChapter(index)}
              >
                <span className="edu-exp-nav-num">0{index + 1}</span>
                <span className="edu-exp-nav-label">{chapter.label}</span>
              </button>
            ))}
          </nav>

          <div className="edu-prelude">
            <div className="edu-prelude-inner">
              <p className="edu-prelude-kicker">
                <span className="edu-prelude-dots" aria-hidden="true"><i /><i /><i /></span>
                A short detour from black &amp; white
              </p>
              <p className="edu-prelude-title">
                Beyond the black &amp; white,
                <span><em className="edu-serif">the colorful life.</em></span>
              </p>
              <p className="edu-prelude-hint" aria-hidden="true">Keep scrolling to step in ↓</p>
            </div>
          </div>

          <div className="edu-exp-viewport">
            <div className="edu-world edu-world--education">
              <span className="edu-bg-giant edu-bg-giant--one" aria-hidden="true">2028</span>

              <div className="edu-edu-grid">
                <div className="edu-edu-copy">
                  <p className="edu-kicker edu-intro-fade">01 / Education · {education.university}</p>
                  <h2 className="edu-hero-title">
                    <span className="edu-mask"><span data-line>Curiosity,</span></span>
                    <span className="edu-mask"><em className="edu-serif" data-line>engineered.</em></span>
                  </h2>
                  <p className="edu-lead edu-intro-fade">
                    Undergraduate in Computer Science—turning fundamentals into backend architectures and AI systems that hold up in production.
                  </p>

                  <div className="edu-stat-strip edu-intro-fade">
                    <div>
                      <span>Degree</span>
                      <strong>B.Tech CSE</strong>
                    </div>
                    <div>
                      <span>Standing</span>
                      <strong>3rd Year</strong>
                    </div>
                    <div>
                      <span>Cohort</span>
                      <strong>Class of ’28</strong>
                    </div>
                  </div>

                  {certifications.length > 0 && (
                    <div className="edu-edu-certs edu-intro-fade">
                      <span className="edu-edu-certs-label">Certifications</span>
                      <div className="edu-edu-certs-list">
                        {certifications.map((cert) => (
                          <a
                            key={cert.credentialId}
                            className="edu-edu-cert-link"
                            href={cert.url}
                            target="_blank"
                            rel="noreferrer"
                            title={cert.name}
                          >
                            <span>{cert.issuer} · {cert.name.replace(/^Programming in /i, '').replace(/^Introduction to /i, '').replace(' Development', '')}</span>
                            <ArrowUpRight size={12} aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="edu-id-stage">
                  <div
                    className="edu-id-card-wrap"
                    onMouseMove={handleCardTilt}
                    onMouseLeave={resetCardTilt}
                  >
                    <div ref={idCardInnerRef} className="edu-id-card-tilt">
                      <div className="edu-id-card">
                        <div className="edu-id-sheen" aria-hidden="true" />
                        <div className="edu-id-slot" aria-hidden="true" />
                        <div className="edu-id-head">
                          <span>ACADEMIC PASS</span>
                          <span>’28</span>
                        </div>
                        <div className="edu-id-crest">
                          <span>BU</span>
                        </div>
                        <div className="edu-id-body">
                          <p className="edu-id-uni">{education.university}</p>
                          <h3>{education.degree}</h3>
                        </div>
                        <div className="edu-id-meta">
                          <div>
                            <span>STATUS</span>
                            <strong>{education.status.replace('Currently: ', '')}</strong>
                          </div>
                          <div>
                            <span>FOCUS</span>
                            <strong>Backend &amp; AI</strong>
                          </div>
                        </div>
                        <div className="edu-id-barcode" aria-hidden="true">
                          <span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="edu-float-chip edu-float-chip--one" aria-hidden="true">
                    <Sparkles size={14} /> Computer Science
                  </div>
                  <div className="edu-float-chip edu-float-chip--two" aria-hidden="true">
                    {education.graduation}
                  </div>
                  <div className="edu-float-chip edu-float-chip--three" aria-hidden="true">
                    Systems &amp; AI
                  </div>
                </div>
              </div>
            </div>

            <div className="edu-world edu-world--experience">
              <span className="edu-bg-giant edu-bg-giant--two" aria-hidden="true">LEAD</span>

              <div className="edu-exp-head">
                <p className="edu-kicker">02 / Experience &amp; Leadership</p>
                <h2 className="edu-hero-title edu-hero-title--small">
                  <span className="edu-mask"><span data-line>Leading from</span></span>
                  <span className="edu-mask"><em className="edu-serif" data-line>the front.</em></span>
                </h2>
              </div>

              <div className="edu-deck">
                {experience.slice(0, 3).map((item, index) => {
                  const theme = roleCardThemes[index % roleCardThemes.length];
                  const isCurrent = item.date.toLowerCase().includes('present');
                  return (
                    <div className="edu-role-card-outer" key={`${item.role}-${item.company}`}>
                      <article
                        className="edu-role-card"
                        style={{ backgroundColor: theme.bg, color: theme.fg }}
                      >
                        <div className="edu-role-top">
                          <span className="edu-role-tag">{theme.tag}</span>
                          <span className="edu-role-num">0{index + 1}</span>
                        </div>
                        <div className="edu-role-org">
                          <span className="edu-role-monogram">{item.company.charAt(0)}</span>
                          <p>{item.company}</p>
                        </div>
                        <h3>{item.role}</h3>
                        <p className="edu-role-date">
                          {isCurrent && <span className="edu-live-dot" />}
                          {item.date}
                        </p>
                        {item.description && <p className="edu-role-desc">{item.description}</p>}
                        <div className="edu-role-foot">
                          <span>{isCurrent ? 'Active chapter' : 'Completed chapter'}</span>
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="edu-world edu-world--research">
              <div className="edu-res-grid">
                <div className="edu-res-copy">
                  <p className="edu-kicker edu-kicker--gold edu-research-fade">03 / Research &amp; Recognition</p>
                  <h2 className="edu-hero-title edu-hero-title--wine">
                    <span className="edu-mask"><span data-line>First prize.</span></span>
                    <span className="edu-mask"><em className="edu-serif" data-line>Peer reviewed.</em></span>
                  </h2>

                  <div className="edu-res-meta edu-research-fade">
                    <span className="edu-venue-pill">{research.venue}</span>
                    <span className="edu-award-label">Best / First Prize among international presentations</span>
                  </div>

                  <h3 className="edu-res-paper-heading edu-research-fade">{research.title}</h3>
                  <p className="edu-res-desc edu-research-fade">{research.description}</p>

                  <div className="edu-res-actions edu-research-fade">
                    <a className="edu-gold-btn" href={research.url} target="_blank" rel="noreferrer">
                      Read on Springer <ArrowUpRight size={17} aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <div className="edu-paper-stage">
                  <div className="edu-paper-artifact">
                    <div className="edu-paper-band">SPRINGER · CONFERENCE PROCEEDINGS</div>
                    <p className="edu-paper-kicker">{research.venue}</p>
                    <p className="edu-paper-art-title">{research.title}</p>
                    <div className="edu-paper-lines" aria-hidden="true">
                      <span /><span /><span /><span /><span />
                    </div>
                    <div className="edu-paper-fig" aria-hidden="true">
                      <span className="edu-fig-block a" />
                      <span className="edu-fig-block b" />
                      <span className="edu-fig-block c" />
                    </div>
                    <p className="edu-paper-recognition">{research.recognition}</p>
                  </div>

                  <div className="edu-seal-stamp" aria-label="First Prize award seal">
                    <svg className="edu-seal-svg" viewBox="0 0 200 200" aria-hidden="true">
                      <defs>
                        <path id="eduSealTextPath" d="M 100, 100 m -74, 0 a 74,74 0 1,1 148,0 a 74,74 0 1,1 -148,0" />
                      </defs>
                      <circle cx="100" cy="100" r="96" fill="#f2c230" stroke="#111112" strokeWidth="3" />
                      <circle cx="100" cy="100" r="88" fill="none" stroke="#111112" strokeWidth="1.5" strokeDasharray="4 4" />
                      <circle cx="100" cy="100" r="52" fill="#111112" />
                      <g className="edu-seal-spin">
                        <text fontSize="12.5" fontWeight="700" letterSpacing="2.1" fill="#111112">
                          <textPath href="#eduSealTextPath">FIRST PRIZE • INTERNATIONAL RESEARCH • </textPath>
                        </text>
                      </g>
                      <text x="100" y="96" textAnchor="middle" fontSize="15" fontWeight="800" fill="#f2c230">ICCCN</text>
                      <text x="100" y="118" textAnchor="middle" fontSize="19" fontWeight="800" fill="#ffffff">2025</text>
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="edu-exp-progress" aria-hidden="true">
            <div ref={progressRef} className="edu-exp-progress-bar" />
          </div>
        </div>
      </div>
    </section>
  );
}
