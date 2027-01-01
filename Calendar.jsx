// Kalender sewa: tanggal penuh = abu-abu bergaris & tak bisa diklik; rentang tidak boleh melewati tanggal penuh.
import { useEffect, useRef, useState } from 'react';
import { useApi } from '../api.js';
import { useToast } from '../context.jsx';
import { addDays, addMonths, daysInMonth, monthKey, todayLocal, fmtBulan, cls, fmtTanggal, parse } from '../format.js';
import { I } from './Icons.jsx';
import { Loader, Motif } from './Motif.jsx';

const DOW = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const inSeason = (seasons, d) => seasons.some((s) => s.start <= d && d <= s.end);

export default function Calendar({ slug, mode, value, onChange, minDate, seasons = [], refreshKey = 0 }) {
  const toast = useToast();
  const min = minDate || todayLocal();
  const [ym, setYm] = useState(() => monthKey(value?.start || min));
  const cache = useRef(new Map());
  const { data, loading, error } = useApi(`/cars/${slug}/calendar?month=${ym}&package=${mode}`, { interval: 45000, deps: [refreshKey] });

  useEffect(() => { if (value?.start) setYm(monthKey(value.start)); }, [value?.start]);
  useEffect(() => { if (data) cache.current.set(`${data.month}:${mode}`, data.days); }, [data, mode]);

  const days = data?.days || {};
  const lookup = (d) => days[d] || cache.current.get(`${monthKey(d)}:${mode}`)?.[d] || cache.current.get(`${monthKey(d)}:${mode === 'daily' ? '24h' : 'daily'}`)?.[d] || null;

  const pick = (date) => {
    if (date < min) { toast('Tanggal yang sudah lewat tidak bisa dipilih.'); return; }
    const info = lookup(date);
    if (info?.blocked) { toast(`${fmtTanggal(date, { hari: true })} sudah terisi penuh untuk mobil ini.`, 'error'); return; }
    if (mode === '24h') { onChange({ start: date, end: addDays(date, 1) }); return; }
    const start = value?.start, end = value?.end;
    if (!start || end || date < start) { onChange({ start: date, end: null }); return; }
    if (date === start) { onChange({ start, end: start }); return; }
    for (let d = addDays(start, 1); d <= date; d = addDays(d, 1)) {
      if (lookup(d)?.blocked) {
        const clamped = addDays(d, -1);
        toast(`Rentang dipotong sampai ${fmtTanggal(clamped, { tahun: false })} — ${fmtTanggal(d, { tahun: false })} sudah penuh.`, 'error');
        onChange({ start, end: clamped >= start ? clamped : start });
        return;
      }
    }
    onChange({ start, end: date });
  };

  const lead = (parse(`${ym}-01`).getDay() + 6) % 7;
  const cells = Array.from({ length: lead }, () => null).concat(Array.from({ length: daysInMonth(ym) }, (_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`));
  const today = todayLocal();
  const start = value?.start, end = value?.end || null;

  return (
    <div className="calendar theme-dark">
      <div className="calendar-head">
        <button type="button" className="cal-nav" onClick={() => setYm(addMonths(ym, -1))} disabled={ym <= monthKey(min)} aria-label="Bulan sebelumnya"><I.chevronLeft size={20} /></button>
        <span className="cal-title"><Motif size={10} />{fmtBulan(ym)}</span>
        <button type="button" className="cal-nav" onClick={() => setYm(addMonths(ym, 1))} disabled={ym >= addMonths(today, 12)} aria-label="Bulan berikutnya"><I.chevronRight size={20} /></button>
      </div>
      <div className="cal-dow">{DOW.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="cal-grid" role="grid" aria-label="Pilih tanggal sewa">
        {cells.map((date, i) => {
          if (!date) return <span key={`e${i}`} className="cal-cell cal-empty" />;
          const info = days[date];
          const past = date < min;
          const blocked = info?.blocked && !past;
          const isStart = start === date, isEnd = end === date && end !== start;
          const inRange = start && end && date > start && date < end;
          const season = inSeason(seasons, date);
          return (
            <button
              type="button" key={date} role="gridcell"
              className={cls('cal-cell', blocked && 'is-blocked', past && 'is-past', date === today && 'is-today', (isStart || (isEnd && !start)) && 'is-start', isEnd && 'is-end', inRange && 'is-range', season && !blocked && 'is-season', start && !end && date > start && 'is-open')}
              disabled={past || blocked}
              aria-label={`${fmtTanggal(date)}${blocked ? ' — sudah dipesan' : ''}${season ? ' — musim liburan' : ''}`}
              aria-selected={isStart || isEnd}
              onClick={() => pick(date)}
            >
              <span className="cal-num">{Number(date.slice(8))}</span>
              {season && !blocked ? <span className="cal-dot" aria-hidden="true" /> : null}
              {blocked ? <span className="cal-stripes" aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>
      <div className="cal-legend">
        <span><i className="lg lg-free" />Tersedia</span>
        <span><i className="lg lg-blocked" />Sudah dipesan</span>
        <span><i className="lg lg-today" />Hari ini</span>
        <span><i className="lg lg-selected" />Dipilih</span>
        {seasons.length ? <span><i className="lg lg-season" />Musim liburan</span> : null}
      </div>
      {loading && !data ? <div className="cal-loading"><Loader size={22} label="Memuat kalender…" /></div> : null}
      {error ? <div className="cal-loading">Kalender tidak bisa dimuat. Muat ulang halaman.</div> : null}
    </div>
  );
}
