import { useState } from 'react';

const colors = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#e05264', '#64748b'];
const short = date => new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const format = number => number.toLocaleString('en-US');

export function Panel({ title, subtitle, controls, children }) {
  return (
    <section className="min-w-0 rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold tracking-tight text-slate-900">{title}</h2>
          {subtitle && <p className="mt-1 text-xs leading-5 text-slate-500">{subtitle}</p>}
        </div>
        {controls}
      </div>
      {children}
    </section>
  );
}

export function Trend({ series, labels, bars = false }) {
  const [index, setIndex] = useState(null);
  const keys = Object.keys(labels);
  const max = Math.max(1, ...series.flatMap(row => keys.map(key => row[key])));
  const width = 500 / series.length;
  const x = i => (i + 0.5) * width;
  const y = value => 144 - 136 * value / max;
  const ticks = [...new Set([0, Math.ceil(max / 2), max])];
  const row = series[index];
  return (
    <div>
      <div className="flex min-h-12 flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {keys.map((key, i) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <i className="size-2 rounded-full" style={{ backgroundColor: colors[i] }} />
            {labels[key]} <b className="text-slate-900">{format(series.reduce((n, r) => n + r[key], 0))}</b>
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <div className="relative w-8 shrink-0 text-right text-[11px] text-slate-500">
          {ticks.map(t => <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: y(t) / 1.5 + '%' }}>{t}</span>)}
        </div>
        <div className="relative h-40 flex-1" onMouseLeave={() => setIndex(null)}>
          <svg viewBox="0 0 500 150" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
            {ticks.map(t => <line key={t} x1="0" x2="500" y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeDasharray="4 3" />)}
            {keys.map((key, k) => bars ? series.map((r, i) => (
              <rect key={key + i} x={i * width + width * 0.1 + k * width * 0.2}
                y={y(r[key])} width={width * 0.18} height={144 - y(r[key])} rx="1" fill={colors[k]} />
            )) : (
              <g key={key}>
                <polyline points={series.map((r, i) => x(i) + ',' + y(r[key])).join(' ')}
                  stroke={colors[k]} fill="none" strokeWidth="2.5" strokeLinejoin="round" />
                {series.map((r, i) => (r[key] || series.length === 1) ?
                  <circle key={i} cx={x(i)} cy={y(r[key])} r="3.2" fill={colors[k]} /> : null)}
              </g>
            ))}
          </svg>
          <div className="absolute inset-0 flex">
            {series.map((r, i) => (
              <button key={r.date} className="flex-1 hover:bg-blue-500/5 focus:bg-blue-500/10"
                aria-label={r.date + ' to ' + r.until + ', ' + keys.map(key => labels[key] + ' ' + r[key]).join(', ')}
                onMouseEnter={() => setIndex(i)} onFocus={() => setIndex(i)} onBlur={() => setIndex(null)}
                onClick={() => setIndex(i)} />
            ))}
          </div>
        </div>
      </div>
      <div className="ml-10 flex justify-between text-[11px] text-slate-500">
        {[...new Set([0, Math.floor(series.length / 2), series.length - 1])].map(i =>
          <span key={i}>{short(series[i].date)}</span>)}
      </div>
      <p className="mt-3 min-h-9 text-xs text-slate-500">
        {row ? short(row.date) + (row.until !== row.date ? ' – ' + short(row.until) : '') + ' · ' +
          keys.map(key => labels[key] + ' ' + row[key]).join(' · ') : 'Hover or tap a date to see the counts.'}
      </p>
    </div>
  );
}

export function Distribution({ rows, onSelect }) {
  const total = rows.reduce((n, r) => n + r.count, 0);
  let cursor = 0;
  const segments = rows.map((r, i) => {
    const start = cursor;
    cursor += 100 * r.count / (total || 1);
    return colors[i % colors.length] + ' ' + start + '% ' + cursor + '%';
  });
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="mx-auto grid size-32 shrink-0 place-items-center rounded-full"
        style={{ background: total ? 'conic-gradient(' + segments.join(',') + ')' : '#f1f5f9' }}>
        <div className="grid size-24 place-content-center rounded-full bg-white text-center">
          <b className="text-xl">{format(total)}</b><span className="text-xs text-slate-500">Total</span>
        </div>
      </div>
      <div className="max-h-52 min-w-44 flex-1 overflow-auto">
        {!rows.length && <p className="text-sm text-slate-500">No matching listings</p>}
        {rows.map((r, i) => {
          const content = <>
            <i className="size-2 shrink-0 rounded-full" style={{ backgroundColor: colors[i % colors.length] }} />
            <span className="flex-1 text-left">{r.label}</span><b>{format(r.count)}</b>
            <span className="w-10 text-right text-xs text-slate-500">{total ? Math.round(r.count * 100 / total) + '%' : '—'}</span>
          </>;
          const style = 'flex w-full items-center gap-2 rounded-lg px-1 py-1.5 text-[13px]';
          return onSelect ? <button className={style + ' hover:bg-blue-50'} key={r.label} onClick={() => onSelect(r)}>{content}</button>
            : <div key={r.label} className={style}>{content}</div>;
        })}
      </div>
    </div>
  );
}
