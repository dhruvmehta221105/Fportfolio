import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Transition } from 'framer-motion';

export interface RotatingTextProps {
  words: string[];
  interval?: number;
  className?: string;
}

const SPRING_TRANSITION: Transition = {
  type: 'spring',
  damping: 30,
  stiffness: 400,
};

const CHAR_STAGGER = 0.025;

const graphemeSegmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('en', { granularity: 'grapheme' })
    : null;

function splitCharacters(word: string): string[] {
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(word), (item) => item.segment);
  }
  return Array.from(word);
}

export default function RotatingText({
  words,
  interval = 2500,
  className = '',
}: RotatingTextProps) {
  const shouldReduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isTabHidden, setIsTabHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden,
  );

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;

    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (shouldReduceMotion || isTabHidden || words.length <= 1) {
      return undefined;
    }

    const timerId = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % words.length);
    }, interval);

    return () => {
      window.clearInterval(timerId);
    };
  }, [words.length, interval, shouldReduceMotion, isTabHidden]);

  const safeIndex = words.length > 0 ? activeIndex % words.length : 0;
  const currentWord = shouldReduceMotion ? (words[0] ?? 'backends') : (words[safeIndex] ?? '');
  const characters = useMemo(() => splitCharacters(currentWord), [currentWord]);

  if (shouldReduceMotion) {
    return (
      <span className={`hero-rotating-pill rounded-xl ${className}`.trim()}>
        <span>{currentWord}</span>
      </span>
    );
  }

  return (
    <motion.span
      layout
      transition={{ layout: SPRING_TRANSITION }}
      className={`hero-rotating-pill rounded-xl ${className}`.trim()}
    >
      <span className="sr-only">{currentWord}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={safeIndex}
          aria-hidden="true"
          className="hero-rotating-word"
        >
          {characters.map((char, charIndex) => (
            <motion.span
              key={`${safeIndex}-${charIndex}`}
              aria-hidden="true"
              className="hero-rotating-char"
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: '-110%', opacity: 0 }}
              transition={{
                ...SPRING_TRANSITION,
                delay: charIndex * CHAR_STAGGER,
              }}
            >
              {char === ' ' ? '\u00A0' : char}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}
