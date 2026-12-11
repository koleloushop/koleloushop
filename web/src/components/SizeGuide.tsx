'use client';
import { useMemo, useState } from 'react';
import { useI18n } from '@/lib/i18n';

export interface Guide { cols: string[]; rows: { label: string; cells: string[] }[]; note?: string }

export const parseGuide = (body: string): Guide | null => {
  try {
    const g = JSON.parse(body) as Guide;
    return Array.isArray(g.cols) && Array.isArray(g.rows) && g.cols.length && g.rows.length ? g : null;
  } catch { return null; }
};

/** Guide des quantités / tailles : on choisit un style et une longueur, la réponse s'affiche en grand ; le tableau complet reste visible. */
export function SizeGuide({ guide }: { guide: Guide }) {
  const { t } = useI18n();
  const [row, setRow] = useState(0);
  const [col, setCol] = useState(Math.min(1, guide.cols.length - 1));
  const result = useMemo(() => guide.rows[row]?.cells[col] ?? '', [guide, row, col]);
  return (
    <div className="sg">
      <div className="sg-pick">
        <div className="sg-group"><span className="label">{t('guide.style')}</span>
          <div className="opt-btns">{guide.rows.map((r, i) => <button key={i} type="button" className={`opt-btn ${row === i ? 'on' : ''}`} aria-pressed={row === i} onClick={() => setRow(i)}>{r.label}</button>)}</div>
        </div>
        <div className="sg-group"><span className="label">{t('guide.length')}</span>
          <div className="opt-btns">{guide.cols.map((c, i) => <button key={i} type="button" className={`opt-btn ${col === i ? 'on' : ''}`} aria-pressed={col === i} onClick={() => setCol(i)}>{c}</button>)}</div>
        </div>
      </div>
      <div className="sg-result" aria-live="polite" key={`${row}-${col}`}><span>{t('guide.need')}</span><b>{result}</b></div>
      <div className="sg-table" role="region" aria-label={t('guide.table')} tabIndex={0}>
        <table>
          <thead><tr><th />{guide.cols.map((c, i) => <th key={i} className={i === col ? 'on' : ''}>{c}</th>)}</tr></thead>
          <tbody>{guide.rows.map((r, ri) => <tr key={ri} className={ri === row ? 'on' : ''}><th scope="row">{r.label}</th>{r.cells.map((c, ci) => <td key={ci} className={ri === row && ci === col ? 'hit' : ''}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {guide.note && <p className="muted xs">{guide.note}</p>}
    </div>
  );
}
