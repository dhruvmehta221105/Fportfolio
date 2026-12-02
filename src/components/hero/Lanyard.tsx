import type { RefObject } from 'react';
import useLanyardPhysics from './useLanyardPhysics';

type LanyardProps = {
  heroRef: RefObject<HTMLElement | null>;
  name: string;
  photo: string;
  fallbackPhoto: string;
};

export default function Lanyard({ heroRef, name, photo, fallbackPhoto }: LanyardProps) {
  const { columnRef, stageRef, canvasRef, cardRef, tiltRef, glareRef, flipped } = useLanyardPhysics({ heroRef });

  return (
    <div ref={columnRef} className="hero-lanyard-column">
      <div ref={stageRef} className="hero-lanyard-stage">
        <canvas ref={canvasRef} className="hero-lanyard-canvas" aria-hidden="true" />
        <div
          ref={cardRef}
          className="lanyard-card-position"
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={`Flip ${name}'s ID card`}
        >
          <div className="lanyard-card-scale">
            <div ref={tiltRef} className="lanyard-card-tilt">
              <div className="lanyard-card-rotor" data-flipped={flipped}>
                <article className="lanyard-card-face lanyard-card-front">
                  <div className="lanyard-card-slot" aria-hidden="true" />
                  <div className="lanyard-card-glare-clip" aria-hidden="true">
                    <div ref={glareRef} className="lanyard-card-glare" />
                  </div>
                  <div className="lanyard-card-topline">
                    <strong>{name}</strong>
                    <span>dhruvmehta.vercel.app</span>
                  </div>
                  <div className="lanyard-card-photo">
                    <img
                      src={photo}
                      alt={name}
                      draggable={false}
                      onError={(event) => {
                        event.currentTarget.src = fallbackPhoto;
                      }}
                    />
                  </div>
                  <div className="lanyard-card-bottom">
                    <strong>{name}</strong>
                    <span>Backend Architect / AI Integration</span>
                  </div>
                </article>

                <article className="lanyard-card-face lanyard-card-back">
                  <div className="lanyard-card-slot" aria-hidden="true" />
                  <strong>{name}</strong>
                  <span>Backend Architect / AI Integration</span>
                  <span className="lanyard-card-contact">dhruv.mehta3141@gmail.com</span>
                  <span className="lanyard-card-contact">github.com/dhruvmehta221105</span>
                  <span className="lanyard-card-status">Open to internships</span>
                </article>
              </div>
            </div>
          </div>
        </div>
        <p className="lanyard-caption">drag / click to flip</p>
      </div>
    </div>
  );
}
