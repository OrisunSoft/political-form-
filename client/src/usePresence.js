import { useEffect, useState } from 'react';

// Keep in step with the closing animations in index.css
export const EXIT_MS = 200;

// Keeps the last value on screen while its closing animation plays
export function usePresence(value) {
  const [last, setLast] = useState(value || null);

  useEffect(() => {
    if (value) {
      setLast(value);
      return undefined;
    }
    const timer = setTimeout(() => setLast(null), EXIT_MS);
    return () => clearTimeout(timer);
  }, [value]);

  return { shown: value || last, closing: !value && Boolean(last) };
}
