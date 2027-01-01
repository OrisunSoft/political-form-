import { useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { CardBack, CardFront } from './IdCard.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

const MAX_TILT = 5;

// The sample card on the home page: follows the mouse slightly and turns over to show its back
export default function HeroCard({ member, qrUrl }) {
  const { isMr } = useLanguage();
  const [flipped, setFlipped] = useState(false);
  const tiltRef = useRef(null);

  const tilt = (x, y) => {
    tiltRef.current.style.setProperty('--tilt-x', `${(-y * MAX_TILT).toFixed(2)}deg`);
    tiltRef.current.style.setProperty('--tilt-y', `${(x * MAX_TILT).toFixed(2)}deg`);
  };
  const onPointerMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    tilt(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
  };

  return (
    <figure className="hero-card">
      <div className="flip-scene" onPointerMove={onPointerMove} onPointerLeave={() => tilt(0, 0)}>
        <div ref={tiltRef} className="flip-tilt">
          <div className={`flip ${flipped ? 'flipped' : ''}`}>
            <div className="card-side" aria-hidden={flipped}>
              <CardFront member={member} qrUrl={qrUrl} />
            </div>
            <div className="card-side flip-back" aria-hidden={!flipped}>
              <CardBack member={member} />
            </div>
          </div>
        </div>
      </div>
      <figcaption>
        <span>{isMr ? 'डिजिटल ओळखपत्राचा नमुना' : 'Sample digital ID card'}</span>
        <button type="button" className="flip-btn" onClick={() => setFlipped(!flipped)}>
          <RotateCw size={16} aria-hidden="true" />
          {flipped ? (isMr ? 'पुढची बाजू पहा' : 'See the front') : isMr ? 'मागची बाजू पहा' : 'See the back'}
        </button>
      </figcaption>
    </figure>
  );
}
