import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useCountUp } from '../useReveal.js';
import { DISTRICTS, LEVELS, REGIONS, districtName } from '../../../shared/posts.js';

const COMMITTEES = LEVELS.filter((level) => level.code !== 'general');
const POST_COUNT = COMMITTEES.reduce((sum, level) => sum + level.posts.length, 0);

// "Vice President – 1" to "– 6" read better as one line with a count
function groupPosts(posts, lang) {
  const groups = new Map();
  posts.forEach((post) => {
    const title = post[lang].replace(/ – [\d०-९]+$/, '');
    groups.set(title, (groups.get(title) || 0) + 1);
  });
  return [...groups];
}

const FIGURES = [
  { value: COMMITTEES.length, mr: 'स्तर', en: 'levels' },
  { value: POST_COUNT, mr: 'पदे', en: 'posts' },
  { value: Object.keys(REGIONS).length, mr: 'विभाग', en: 'regions' },
];

function Figure({ value, label, format }) {
  const [ref, shown] = useCountUp(value);
  return (
    <li ref={ref}>
      <strong>{format(shown)}</strong> {label}
    </li>
  );
}

export default function Organisation() {
  const { isMr } = useLanguage();
  const lang = isMr ? 'mr' : 'en';
  const [active, setActive] = useState(COMMITTEES[0].code);
  const number = (value) => value.toLocaleString(isMr ? 'mr-IN-u-nu-deva' : 'en-IN');

  const open = (code, button) => {
    setActive(code);
    // On phones the list above closes, which can push the tapped row off the screen
    requestAnimationFrame(() => button.scrollIntoView({ block: 'nearest' }));
  };

  return (
    <section id="organisation" className="organisation">
      <div className="page-width">
        <div className="section-intro" data-reveal="up">
          <h2 className="display">{isMr ? 'संघटनेची रचना' : 'How we are organised'}</h2>
          <p>
            {isMr
              ? 'राज्य कार्यकारिणीपासून मतदान केंद्रापर्यंत. प्रत्येक स्तरावर कोणती पदे आहेत ते येथे पहा.'
              : 'From the state executive to the polling booth. Choose a level to see its posts.'}
          </p>
        </div>

        <ul className="figures" data-reveal="up">
          {FIGURES.map((figure) => (
            <Figure key={figure.en} value={figure.value} label={figure[lang]} format={number} />
          ))}
        </ul>

        <ul className="levels" data-reveal="levels">
          {COMMITTEES.map((level) => {
            const isOpen = level.code === active;
            return (
              <li key={level.code}>
                <button
                  type="button"
                  className="level-btn"
                  aria-expanded={isOpen}
                  aria-controls={`level-${level.code}`}
                  onClick={(e) => open(level.code, e.currentTarget)}
                >
                  <span>{level[lang]}</span>
                  <small>{isMr ? `${number(level.posts.length)} पदे` : `${level.posts.length} posts`}</small>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
                <div id={`level-${level.code}`} className="level-posts" hidden={!isOpen}>
                  <h3>{level[lang]}</h3>
                  <ul>
                    {groupPosts(level.posts, lang).map(([title, count]) => (
                      <li key={title}>
                        {title}
                        {count > 1 && <small>{isMr ? `${number(count)} पदे` : `${count} posts`}</small>}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="regions">
          <h3 className="display" data-reveal="up">{isMr ? 'सहा विभाग, संपूर्ण महाराष्ट्र' : 'Six regions across Maharashtra'}</h3>
          <dl data-reveal="group">
            {Object.entries(REGIONS).map(([code, region]) => (
              <div key={code}>
                <dt>{region[lang]}</dt>
                <dd>
                  {Object.keys(DISTRICTS)
                    .filter((key) => DISTRICTS[key].region === code)
                    .map((key) => districtName(key, lang))
                    .join(', ')}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
