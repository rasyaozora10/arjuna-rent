// Panel admin: kalender stok — baris = unit fisik, kolom = tanggal.
import { useState } from 'react';
import { useApi } from '../../api.js';
import { Btn, Select, Field, Input, PageLoading, ErrorBox } from '../../components/Bits.jsx';
import { I } from '../../components/Icons.jsx';
import { namaHari, namaBulan, cls, statusLabel, addDays, todayLocal, fmtTanggal } from '../../format.js';

export default function StockCalendarPanel({ onGoto }) {
  const today = todayLocal();
  const [start, setStart] = useState(today);
  const [days, setDays] = useState(14);
  const [selected, setSelected] = useState(null);
  const { data, loading, error, reload } = useApi(`/admin/stock-calendar?start=${start}&days=${days}`, { interval: 15000 });
  const pick = (unit, date, cell) => setSelected({ unit, date, cell });
  const units = data?.units || [];
  let lastCar = null;
  return (
    <div className="panel">
      <div className="panel-head">
        <div><h2>Kalender Stok</h2><p className="muted small">Baris = unit fisik, kolom = tanggal. Sel berwarna = unit terisi. Hanya booking <b>Dikonfirmasi</b> yang mengunci unit.</p></div>
        <div className="stock-controls">
          <Field label="Mulai tanggal"><Input type="date" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} /></Field>
          <Field label="Panjang"><Select value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={7}>7 hari</option><option value={14}>14 hari</option><option value={31}>31 hari</option></Select></Field>
          <Btn variant="ghost" size="sm" icon={I.refresh} onClick={() => reload()} aria-label="Muat ulang" />
        </div>
      </div>
      {error ? <ErrorBox error={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoading label="Memuat kalender stok…" /> : null}
      {data ? (
        <div className="table-wrap stock-wrap">
          <table className="stock-table">
            <thead>
              <tr><th className="sticky-col">Unit</th>{data.dates.map((d) => <th key={d} className={cls(d === data.today && 'cell-today')}>{namaHari(d).slice(0, 3)}<b>{Number(d.slice(8))}</b><small>{namaBulan(d, true)}</small></th>)}</tr>
            </thead>
            <tbody>
              {units.map((u) => {
                const showCar = u.car_name !== lastCar;
                lastCar = u.car_name;
                const row = data.cells[u.id] || {};
                return (
                  <tr key={u.id} className={showCar ? 'car-start' : ''}>
                    <td className="sticky-col"><b>{u.code}</b><small>{showCar ? u.car_name : ''}</small></td>
                    {data.dates.map((d) => {
                      const c = row[d];
                      return (
                        <td key={d}>
                          <button type="button" className={cls('stock-cell', c && `cell-${c.status}`, d === data.today && 'cell-today', selected && selected.unit?.id === u.id && selected.date === d && 'is-selected')} onClick={() => pick(u, d, c)} title={c ? `${c.code} · ${c.customer_name} · ${statusLabel[c.status]}` : `${u.code} bebas`}>
                            {c ? c.code.replace('ARC-', '') : ''}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      <div className="stock-legend">
        <span><i className="lg lg-confirmed" />Dikonfirmasi</span>
        <span><i className="lg lg-pending" />Menunggu (belum mengunci)</span>
        <span><i className="lg lg-done" />Selesai</span>
        <span><i className="lg lg-free" />Bebas</span>
      </div>
      {selected ? (
        <div className="stock-detail">
          <I.info size={16} />
          <div>
            <b>{selected.unit.code}</b> · {fmtTanggal(selected.date)} — {selected.cell ? <>{selected.cell.code} · {selected.cell.customer_name} · {statusLabel[selected.cell.status]}</> : 'bebas / tersedia'}
          </div>
          {selected.cell ? <Btn size="sm" variant="dark" onClick={() => onGoto('bookings', selected.cell.code)}>Lihat di Booking</Btn> : null}
        </div>
      ) : null}
      {data ? <p className="muted small stock-sum">Ringkasan: {units.length} unit aktif, {data.dates[0]} – {data.dates[data.dates.length - 1]}. Geser tabel ke samping untuk melihat lebih banyak tanggal.</p> : null}
    </div>
  );
}
export { addDays };
