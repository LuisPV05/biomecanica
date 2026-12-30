import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  csvReportUrl,
  deleteReport,
  fetchStats,
  getReport,
  listReports,
  type BackendStats,
  type ReportDetail,
  type ReportSummary,
} from '../api/client';

const EXERCISE_NAMES: Record<string, string> = {
  pendulum: 'Prensa pendular',
  biceps: 'Curl de bíceps',
  pulldown: 'Jalón en polea',
  legext: 'Extensión de cuádriceps',
  'leg-extension': 'Extensión de cuádriceps',
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-ES');
}

function ReportCurveChart({ points }: { points: Array<Record<string, number>> }) {
  const ref = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();

    if (!points || points.length < 2) return;

    const xKey =
      ['s', 'angleDeg', 'extensionDeg'].find((k) => k in points[0]) ??
      Object.keys(points[0])[0];
    const yKey =
      [
        'effectiveResistanceKg',
        'muscleTorqueNm',
        'effectiveKg',
        'verticalComponentN',
        'tensionN',
      ].find((k) => k in points[0]) ??
      Object.keys(points[0])[1];

    const width = 640;
    const height = 250;
    const margin = { top: 20, right: 24, bottom: 40, left: 64 };

    const x = d3
      .scaleLinear()
      .domain(d3.extent(points, (d) => d[xKey]) as [number, number])
      .range([margin.left, width - margin.right]);

    const yMax = d3.max(points, (d) => d[yKey]) ?? 1;
    const y = d3
      .scaleLinear()
      .domain([0, yMax * 1.12])
      .nice()
      .range([height - margin.bottom, margin.top]);

    svg
      .append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(6))
      .call((g) => g.selectAll('text').attr('fill', '#9fb3c8').attr('font-size', 11))
      .call((g) => g.selectAll('line, path').attr('stroke', '#334155'));

    svg
      .append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5))
      .call((g) => g.selectAll('text').attr('fill', '#9fb3c8').attr('font-size', 11))
      .call((g) => g.selectAll('line, path').attr('stroke', '#334155'));

    const line = d3
      .line<Record<string, number>>()
      .x((d) => x(d[xKey]))
      .y((d) => y(d[yKey]));

    svg
      .append('path')
      .datum(points)
      .attr('fill', 'none')
      .attr('stroke', '#38bdf8')
      .attr('stroke-width', 2.5)
      .attr('d', line);

    svg
      .append('text')
      .attr('x', width - margin.right)
      .attr('y', margin.top)
      .attr('text-anchor', 'end')
      .attr('fill', '#9fb3c8')
      .attr('font-size', 11)
      .text(`Eje Y: ${yKey} · Eje X: ${xKey}`);
  }, [points]);

  return <svg ref={ref} width={640} height={250} role="img" aria-label="Curva del informe" />;
}

export function ReportsView() {
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [stats, setStats] = useState<BackendStats | null>(null);
  const [selected, setSelected] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refresh = async () => {
    setLoading(true);
    setError('');
    const [list, st] = await Promise.all([listReports(), fetchStats()]);
    setLoading(false);
    if (list === null) {
      setError('Backend no disponible en http://127.0.0.1:8000. Arranca uvicorn main:app --reload --port 8000');
      setReports([]);
      setStats(null);
      return;
    }
    setReports(list);
    setStats(st);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const handleOpen = async (id: number) => {
    const detail = await getReport(id);
    if (detail) setSelected(detail);
  };

  const handleDelete = async (id: number) => {
    const ok = await deleteReport(id);
    if (ok) {
      if (selected?.id === id) setSelected(null);
      await refresh();
    }
  };

  const metricEntries = useMemo(() => {
    if (!selected) return [];
    return Object.entries(selected.payload.metrics ?? {});
  }, [selected]);

  const paramEntries = useMemo(() => {
    if (!selected) return [];
    return Object.entries(selected.payload.params ?? {});
  }, [selected]);

  return (
    <main className="reports-layout">
      <section className="panel reports-panel">
        <div className="controls-row">
          <button type="button" className="btn btn--primary" onClick={() => void refresh()} disabled={loading}>
            {loading ? 'Cargando...' : '🔄 Actualizar'}
          </button>
          {stats && (
            <span className="hint">
              Total informes: <strong>{stats.totalReports}</strong>
            </span>
          )}
        </div>

        {error && <div className="error-box">{error}</div>}

        {reports.length === 0 && !error && (
          <p className="hint">No hay informes guardados todavía. Ve a un ejercicio y pulsa “Guardar informe”.</p>
        )}

        <div className="report-list">
          {reports.map((r) => (
            <div key={r.id} className={`report-row ${selected?.id === r.id ? 'report-row--active' : ''}`}>
              <div className="report-row__info">
                <strong>#{r.id} · {EXERCISE_NAMES[r.exerciseId] ?? r.exerciseId}</strong>
                <span>{formatDate(r.createdAt)}</span>
              </div>
              <div className="report-row__actions">
                <button type="button" className="btn" onClick={() => void handleOpen(r.id)}>Ver</button>
                <a className="btn" href={csvReportUrl(r.id)} target="_blank" rel="noreferrer">CSV</a>
                <button type="button" className="btn btn--danger" onClick={() => void handleDelete(r.id)}>Borrar</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel reports-detail">
        {!selected && <p className="hint">Selecciona un informe para ver su detalle y curva.</p>}

        {selected && (
          <>
            <h2>Informe #{selected.id} — {EXERCISE_NAMES[selected.exerciseId] ?? selected.exerciseId}</h2>
            <p className="hint">Fecha: {formatDate(selected.createdAt)}</p>

            <h3>Parámetros</h3>
            <div className="kv-grid">
              {paramEntries.map(([k, v]) => (
                <div key={k} className="stat-card">
                  <span>{k}</span>
                  <strong>{typeof v === 'number' ? v.toFixed(3) : String(v)}</strong>
                </div>
              ))}
            </div>

            <h3>Métricas</h3>
            <div className="kv-grid">
              {metricEntries.map(([k, v]) => (
                <div key={k} className="stat-card">
                  <span>{k}</span>
                  <strong>{typeof v === 'number' ? v.toFixed(3) : String(v)}</strong>
                </div>
              ))}
            </div>

            {(selected.payload.curve?.length ?? 0) > 1 && (
              <>
                <h3>Curva</h3>
                <ReportCurveChart points={selected.payload.curve ?? []} />
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}
