import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { portfolioData } from '../portfolioData';

type Portfolio = typeof portfolioData;

type NavbarProps = {
  person: Portfolio['person'];
  navigation: Portfolio['navigation'];
  activeSection: string;
  mobileMenuOpen: boolean;
  onScrollTo: (id: string) => void;
  onToggleMobileMenu: () => void;
};

export default function Navbar({ person, navigation, activeSection, mobileMenuOpen, onScrollTo, onToggleMobileMenu }: NavbarProps) {
  const links = navigation.items.map((item) => ({ item, label: item === 'about' ? navigation.aboutLabel : item }));
  const [hidden, setHidden] = useState(false);
  const lastScrollYRef = useRef(0);
  const tickingRef = useRef(false);

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;

    const handleScroll = () => {
      if (tickingRef.current) return;
      tickingRef.current = true;

      requestAnimationFrame(() => {
        const currentY = window.scrollY;
        const delta = currentY - lastScrollYRef.current;

        if (mobileMenuOpen || currentY < 80) {
          setHidden(false);
        } else if (delta > 5) {
          setHidden(true);
        } else if (delta < -4) {
          setHidden(false);
        }

        lastScrollYRef.current = currentY;
        tickingRef.current = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [mobileMenuOpen]);

  return (
    <>
      <header className={`header ${hidden && !mobileMenuOpen ? 'header--hidden' : ''}`}>
        <div className="container header-container">
          <a
            href="#home"
            onClick={() => onScrollTo('home')}
            className="logo"
            style={{ cursor: 'pointer', userSelect: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <span style={{ fontWeight: 300, fontSize: '18px' }}>&larr;</span> {person.logoName}<span>.</span>
          </a>

          <nav className="nav-links" aria-label="Primary navigation">
            {links.map(({ item, label }) => (
              <a key={item} href={`#${item}`} onClick={(event) => { event.preventDefault(); onScrollTo(item); }} className={`nav-link ${activeSection === item ? 'active' : ''}`} style={{ textTransform: 'capitalize' }}>
                {label}
              </a>
            ))}
            <a href={person.resume.url} download={person.resume.filename} className="btn-header-email">Download Resume</a>
          </nav>

          <button className="mobile-menu-btn" onClick={onToggleMobileMenu} aria-label="Toggle menu" aria-expanded={mobileMenuOpen} aria-controls="mobile-navigation">
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation">
          {links.map(({ item, label }) => (
            <a key={item} href={`#${item}`} onClick={(event) => { event.preventDefault(); onScrollTo(item); }} className={`nav-link ${activeSection === item ? 'active' : ''}`} style={{ textTransform: 'capitalize', padding: '8px 0', fontSize: '16px' }}>
              {label}
            </a>
          ))}
          <a href={person.resume.url} download={person.resume.filename} className="btn-primary" style={{ width: '100%', marginTop: '8px', fontSize: '12px', textAlign: 'center' }}>
            Download Resume
          </a>
        </nav>
      )}
    </>
  );
}
