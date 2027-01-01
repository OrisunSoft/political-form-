import { useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { BarChart3, Table2 } from 'lucide-react';
import { GENDER_LABELS } from '../data/roles.js';
import { BLOOD_GROUPS } from '../../../shared/bloodGroups.js';
import { LEVELS, describePost, districtName, findPost } from '../../../shared/posts.js';
import { useLanguage } from '../context/LanguageContext.jsx';

const BRAND = '#a8200f';
const GRID = '#ece4df';
const TICK = { fontSize: 13, fill: '#6b5650' };
// Checked for colour-blind safety as a set. Each gender keeps its colour whatever its rank.
const GENDER_COLORS = { Female: BRAND, Male: '#3f6fb0', Other: '#c98500', 'Prefer not to say': '#1b8a5a' };
const AGE_GROUPS = ['18-25', '26-35', '36-45', '46-60', '60+'];

const percent = (value, total) => (total ? Math.round((value / total) * 100) : 0);
const pad = (n) => String(n).padStart(2, '0');

// The server sends only days and months that have registrations; the gaps are real zeros
function fillDays(rows, today) {
  const counts = new Map(rows.map((r) => [r.date, Number(r.count)]));
  const [y, m, d] = today.split('-').map(Number);
  return Array.from({ length: 30 }, (_, i) => {
    const day = new Date(y, m - 1, d - 29 + i);
    const key = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
    return { key, value: counts.get(key) || 0 };
  });
}

function fillMonths(rows, today) {
  const counts = new Map(rows.map((r) => [r.month, Number(r.count)]));
  const [y, m] = today.split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const month = new Date(y, m - 12 + i, 1);
    const key = `${month.getFullYear()}-${pad(month.getMonth() + 1)}`;
    return { key, value: counts.get(key) || 0 };
  });
}

function Segmented({ label, value, onChange, options }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([key, text, Icon]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
          {Icon && <Icon size={16} aria-hidden="true" />}
          {text}
        </button>
      ))}
    </div>
  );
}

function ChartTip({ active, payload, total, unit }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="chart-tip">
      <strong>{Number(row.value).toLocaleString('en-IN')}</strong> {unit}
      <span>
        {row.full || row.name}
        {total > 0 && ` (${percent(row.value, total)}%)`}
      </span>
    </div>
  );
}

export default function AdminReports({ analytics, onShowPending }) {
  const { isMr } = useLanguage();
  const lang = isMr ? 'mr' : 'en';
  const t = (mr, en) => (isMr ? mr : en);
  const [view, setView] = useState('charts');
  const [range, setRange] = useState('days');

  const { totals } = analytics;
  const total = totals.totalRegistrations;
  const assigned = total - totals.pendingRoles;
  const unit = t('सदस्य', total === 1 ? 'member' : 'members');
  const number = (value) => Number(value).toLocaleString('en-IN');

  const monthName = (year, month) =>
    new Date(year, month - 1, 1).toLocaleDateString(isMr ? 'mr-IN' : 'en-GB', { month: 'short' });
  const trendRows = (range === 'days' ? fillDays(analytics.dailyTrend, analytics.today) : fillMonths(analytics.monthlyTrend, analytics.today)).map(
    ({ key, value }) => {
      const [y, m, d] = key.split('-').map(Number);
      return d
        ? { name: `${d} ${monthName(y, m)}`, full: `${pad(d)}-${pad(m)}-${y}`, value }
        : { name: monthName(y, m), full: `${monthName(y, m)} ${y}`, value };
    }
  );
  const trendTotal = trendRows.reduce((sum, r) => sum + r.value, 0);

  const levelRows = LEVELS.map((level) => ({
    name: level[lang],
    value: analytics.byRole
      .filter((r) => findPost(r.name)?.level === level)
      .reduce((sum, r) => sum + Number(r.value), 0),
  }));
  const postRows = analytics.byRole
    .filter((r) => r.name)
    .slice(0, 10)
    .map((r) => {
      const post = describePost({ role: r.name }, lang);
      // The same post name exists at several levels, so the level is shown under it
      return { name: post.title, sub: post.general ? '' : post.level, value: Number(r.value) };
    });
  const districtRows = analytics.byDistrict.map((r) => ({ name: districtName(r.name, lang), value: Number(r.value) }));
  const talukaRows = analytics.byTaluka.map((r) => ({
    // "Aurangabad (Chhatrapati Sambhajinagar)" is too long beside a taluka
    name: `${r.taluka}, ${districtName(r.district, lang).split(' (')[0]}`,
    value: Number(r.value),
  }));
  const genderRows = Object.entries(GENDER_LABELS).map(([key, label]) => ({
    key,
    name: label[lang],
    value: Number(analytics.byGender.find((r) => r.name === key)?.value || 0),
  }));
  const ageRows = AGE_GROUPS.map((name) => ({
    name,
    value: Number(analytics.ageGroups.find((r) => r.name === name)?.value || 0),
  }));
  const bloodRows = BLOOD_GROUPS.filter((g) => g !== 'Unknown').map((name) => ({
    name,
    value: Number(analytics.byBloodGroup.find((r) => r.name === name)?.value || 0),
  }));
  const bloodKnown = bloodRows.reduce((sum, r) => sum + r.value, 0);

  const table = (rows, heading, share = total) => (
    <div className="chart-table">
      <table>
        <thead>
          <tr>
            <th>{heading}</th>
            <th>{t('संख्या', 'Count')}</th>
            <th>{t('टक्के', 'Share')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.full || r.name}-${r.sub || ''}`}>
              <td>{r.full || r.name}{r.sub && <small>{r.sub}</small>}</td>
              <td>{number(r.value)}</td>
              <td>{percent(r.value, share)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  // Every card can switch between its chart and the same numbers as a table
  const card = ({ title, note, size, action, rows, heading, share, chart }) => (
    <section className={`report-card ${size}`}>
      <header>
        <div>
          <h2>{title}</h2>
          {note && <p>{note}</p>}
        </div>
        {action}
      </header>
      {!rows.some((r) => r.value > 0) ? (
        <p className="report-empty">{t('अजून माहिती नाही.', 'No data yet.')}</p>
      ) : view === 'table' ? (
        table(rows, heading, share)
      ) : (
        chart
      )}
    </section>
  );

  const bars = (rows) => {
    const max = Math.max(1, ...rows.map((r) => r.value));
    return (
      <ul className="h-bars" style={{ maxHeight: rows.length * 70 }}>
        {rows.map((r) => (
          <li key={`${r.name}-${r.sub || ''}`}>
            <span className="h-label">{r.name}{r.sub && <small>{r.sub}</small>}</span>
            <span className="h-plot">
              {r.value > 0 && <span className="h-bar" style={{ '--size': r.value / max }} />}
              <span className={r.value > 0 ? 'h-value' : 'h-value zero'}>{number(r.value)}</span>
            </span>
            <span className="chart-tip" aria-hidden="true">
              <strong>{number(r.value)}</strong> {unit}
              <span>{t(`एकूण सदस्यांपैकी ${percent(r.value, total)}%`, `${percent(r.value, total)}% of all members`)}</span>
            </span>
          </li>
        ))}
      </ul>
    );
  };

  const columns = (rows, { share = total, labels = true, height = 220, tipUnit = unit } = {}) => (
    <div style={{ height }}>
      <ResponsiveContainer>
        <BarChart data={rows} margin={{ left: labels ? 0 : -16, right: 0, top: 22, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="name" tick={TICK} tickLine={false} axisLine={{ stroke: '#d9c6bd' }} interval={labels ? 0 : 'equidistantPreserveStart'} minTickGap={labels ? 0 : 10} />
          <YAxis hide={labels} width={48} allowDecimals={false} tick={TICK} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: '#f8f0ec' }} content={<ChartTip total={share} unit={tipUnit} />} />
          <Bar dataKey="value" fill={BRAND} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
            {labels && (
              <LabelList dataKey="value" position="top" fill="#2a1713" fontSize={13} fontWeight={600} formatter={(v) => (v > 0 ? number(v) : '')} />
            )}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  // Never round to 0% or 100% unless it is exactly that
  const coverage = assigned === 0 || assigned === total ? percent(assigned, total) : Math.min(99, Math.max(1, percent(assigned, total)));
  const ring = 2 * Math.PI * 52;

  return (
    <div className="enter">
      <div className="report-bar">
        <p>
          {t(
            `सदस्य: ${number(total)}, जिल्हे: ${number(totals.totalDistricts)}, तालुके: ${number(totals.totalTalukas)}`,
            `Members: ${number(total)}, districts: ${number(totals.totalDistricts)}, talukas: ${number(totals.totalTalukas)}`
          )}
        </p>
        <Segmented
          label={t('अहवालाचा प्रकार', 'Report view')}
          value={view}
          onChange={setView}
          options={[
            ['charts', t('आलेख', 'Charts'), BarChart3],
            ['table', t('तक्ता', 'Table'), Table2],
          ]}
        />
      </div>

      <div className="reports-grid">
        {card({
          title: t('नवीन नोंदणी', 'New registrations'),
          note:
            range === 'days'
              ? t(`मागील ३० दिवसांत एकूण ${number(trendTotal)}`, `${number(trendTotal)} in the last 30 days`)
              : t(`मागील १२ महिन्यांत एकूण ${number(trendTotal)}`, `${number(trendTotal)} in the last 12 months`),
          size: 'wide',
          action: (
            <Segmented
              label={t('कालावधी', 'Period')}
              value={range}
              onChange={setRange}
              options={[
                ['days', t('३० दिवस', '30 days')],
                ['months', t('१२ महिने', '12 months')],
              ]}
            />
          ),
          rows: trendRows,
          heading: range === 'days' ? t('दिवस', 'Day') : t('महिना', 'Month'),
          share: trendTotal,
          chart: columns(trendRows, { share: 0, labels: false, height: 240, tipUnit: t('नोंदणी', 'registered') }),
        })}

        {card({
          title: t('पद वाटप', 'Posts assigned'),
          note: t('किती सदस्यांना पद दिले आहे', 'Members who hold a post'),
          size: 'third',
          rows: [
            { name: t('पद दिले', 'Assigned'), value: assigned },
            { name: t('पद देणे बाकी', 'Not assigned'), value: totals.pendingRoles },
          ],
          heading: t('स्थिती', 'Status'),
          chart: (
            <div className="coverage">
              <svg viewBox="0 0 120 120" role="img" aria-label={t(`${coverage}% सदस्यांना पद दिले`, `${coverage}% of members hold a post`)}>
                <circle cx="60" cy="60" r="52" className="ring-track" />
                {assigned > 0 && (
                  <circle cx="60" cy="60" r="52" className="ring-value" strokeDasharray={`${(assigned / total) * ring} ${ring}`} />
                )}
                <text x="60" y="69">{coverage}%</text>
              </svg>
              <dl>
                <div><dt>{t('पद दिले', 'Assigned')}</dt><dd>{number(assigned)}</dd></div>
                <div><dt>{t('बाकी', 'Remaining')}</dt><dd>{number(totals.pendingRoles)}</dd></div>
              </dl>
              {totals.pendingRoles > 0 && (
                <button type="button" className="text-btn" onClick={onShowPending}>{t('बाकी यादी पहा', 'View remaining')}</button>
              )}
            </div>
          ),
        })}

        {card({
          title: t('स्तरानुसार सदस्य', 'Members by level'),
          size: 'half',
          rows: levelRows,
          heading: t('स्तर', 'Level'),
          chart: bars(levelRows),
        })}
        {card({
          title: t('पदानुसार सदस्य', 'Members by post'),
          note: t('सर्वाधिक सदस्य असलेली १० पदे', 'The 10 posts with the most members'),
          size: 'half',
          rows: postRows,
          heading: t('पद', 'Post'),
          chart: bars(postRows),
        })}
        {card({
          title: t('जिल्ह्यानुसार सदस्य', 'Members by district'),
          note: t('पहिले १० जिल्हे', 'Top 10 districts'),
          size: 'half',
          rows: districtRows,
          heading: t('जिल्हा', 'District'),
          chart: bars(districtRows),
        })}
        {card({
          title: t('तालुक्यानुसार सदस्य', 'Members by taluka'),
          note: t('पहिले १० तालुके', 'Top 10 talukas'),
          size: 'half',
          rows: talukaRows,
          heading: t('तालुका', 'Taluka'),
          chart: bars(talukaRows),
        })}

        {card({
          title: t('लिंगानुसार', 'Gender'),
          size: 'third',
          rows: genderRows,
          heading: t('लिंग', 'Gender'),
          chart: (
            <div className="donut">
              <div className="donut-plot">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={genderRows.filter((r) => r.value > 0)}
                      dataKey="value"
                      innerRadius="68%"
                      outerRadius="100%"
                      startAngle={90}
                      endAngle={-270}
                      stroke="#ffffff"
                      strokeWidth={genderRows.filter((r) => r.value > 0).length > 1 ? 2 : 0}
                      isAnimationActive={false}
                    >
                      {genderRows.filter((r) => r.value > 0).map((r) => <Cell key={r.key} fill={GENDER_COLORS[r.key]} />)}
                    </Pie>
                    <Tooltip content={<ChartTip total={total} unit={unit} />} />
                  </PieChart>
                </ResponsiveContainer>
                <p><strong>{number(total)}</strong>{unit}</p>
              </div>
              <ul>
                {genderRows.map((r) => (
                  <li key={r.key}>
                    <i style={{ background: GENDER_COLORS[r.key] }} />
                    <span>{r.name}</span>
                    <strong>{percent(r.value, total)}%</strong>
                  </li>
                ))}
              </ul>
            </div>
          ),
        })}
        {card({
          title: t('वयोगटानुसार', 'Age group'),
          note: t('वय वर्षांत', 'Age in years'),
          size: 'third',
          rows: ageRows,
          heading: t('वयोगट', 'Age group'),
          chart: columns(ageRows),
        })}
        {card({
          title: t('रक्तगटानुसार', 'Blood group'),
          note:
            bloodKnown < total
              ? t(`${number(total - bloodKnown)} सदस्यांचा रक्तगट माहीत नाही`, `Not known for ${number(total - bloodKnown)}`)
              : t('सर्व सदस्य', 'All members'),
          size: 'third',
          rows: bloodRows,
          heading: t('रक्तगट', 'Blood group'),
          share: bloodKnown,
          chart: columns(bloodRows, { share: bloodKnown }),
        })}
      </div>
    </div>
  );
}
