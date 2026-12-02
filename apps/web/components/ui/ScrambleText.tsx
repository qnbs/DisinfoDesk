import React, { useEffect, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+<>';

interface ScrambleTextProps {
  text: string;
  /** Scramble only while true; otherwise show the text. */
  active?: boolean;
  className?: string;
  onComplete?: () => void;
  /** Characters to show while a position is not revealed yet. */
  alphabet?: string;
  /** Positions revealed per tick. */
  step?: number;
  intervalMs?: number;
  /** Start from nothing (a new text appears) instead of from the text. */
  startEmpty?: boolean;
}

const scramble = (text: string, revealed: number, alphabet: string) =>
  [...text].map((char, index) => (index < revealed ? char : alphabet[Math.floor(Math.random() * alphabet.length)])).join('');

/** Reveals a text through random characters. With reduced motion (system or app setting) it shows the text at once. */
export const ScrambleText: React.FC<ScrambleTextProps> = React.memo(({
  text, active = true, className, onComplete, alphabet = LETTERS, step = 1, intervalMs = 20, startEmpty = true,
}) => {
  const reduced = useReducedMotion();
  const animate = active && !reduced;
  const [display, setDisplay] = useState(startEmpty ? '' : text);

  useEffect(() => {
    if (!animate) {
      if (active) onComplete?.();
      return undefined;
    }
    let revealed = 0;
    const timer = setInterval(() => {
      setDisplay(scramble(text, revealed, alphabet));
      if (revealed >= text.length) {
        clearInterval(timer);
        onComplete?.();
      }
      revealed += step;
    }, intervalMs);
    return () => clearInterval(timer);
  }, [text, animate, active, onComplete, alphabet, step, intervalMs]);

  return <span className={className}>{animate ? display : text}</span>;
});
ScrambleText.displayName = 'ScrambleText';
