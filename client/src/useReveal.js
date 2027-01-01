import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Marks every [data-reveal] inside the returned ref with data-shown once it scrolls into view.
// The hidden starting state applies only under .motion, so nothing stays hidden without this script.
export function useReveal() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || prefersStill() || !('IntersectionObserver' in window)) return undefined;
    root.classList.add('motion');
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.dataset.shown = '';
          observer.unobserve(entry.target);
        }),
      { rootMargin: '0px 0px -12% 0px' }
    );
    root.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return ref;
}

// Counts up to `target` the first time the element is seen; until then it holds the real number
export function useCountUp(target) {
  const ref = useRef(null);
  const [value, setValue] = useState(target);
  useEffect(() => {
    if (prefersStill() || !('IntersectionObserver' in window)) return undefined;
    let frame;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, Math.max(0, (now - start) / 1100));
        setValue(Math.round(target * (1 - (1 - t) ** 3)));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { rootMargin: '0px 0px -12% 0px' });
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      setValue(target);
    };
  }, [target]);
  return [ref, value];
}
