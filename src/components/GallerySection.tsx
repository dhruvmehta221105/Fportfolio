import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { galleryImages } from '../galleryImages';
import DomeGallery from './DomeGallery';
import './GallerySection.css';

export default function GallerySection() {
  const [autoRotate, setAutoRotate] = useState(true);

  return (
    <section id="unscripted" className="gallery-section" aria-labelledby="gallery-title">
      <div className="gallery-container">
        <header className="gallery-header">
          <div className="gallery-title-group">
            <p className="gallery-label">Memories &amp; milestones</p>
            <h2 id="gallery-title">Unscripted</h2>
            <p className="gallery-intro">People, places, and the fleeting moments that shaped the story beyond the code.</p>
          </div>
          <div className="gallery-header-side">
            <span className="gallery-hint">Drag to spin</span>
            <button
              type="button"
              className="gallery-rotation-toggle"
              onClick={() => setAutoRotate((value) => !value)}
              aria-pressed={!autoRotate}
            >
              {autoRotate ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
              {autoRotate ? 'Pause rotation' : 'Resume rotation'}
            </button>
          </div>
        </header>

        <p className="gallery-caption">Every frame holds a memory — click one to see it in color.</p>
        <div className="gallery-stage">
          <DomeGallery
            images={galleryImages}
            fit={0.8}
            minRadius={600}
            maxVerticalRotationDeg={8}
            segments={34}
            dragDampening={2}
            overlayBlurColor="#0a0a0a"
            imageBorderRadius="20px"
            openedImageBorderRadius="20px"
            openedImageWidth="min(86vw, 820px)"
            openedImageHeight="min(56vh, 600px)"
            autoRotate={autoRotate}
            autoRotateSpeed={4}
            grayscale
          />
        </div>
      </div>
    </section>
  );
}
