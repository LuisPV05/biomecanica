import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  computePendulumCurve,
  defaultPendulumPressParams,
} from '../physics/pendulumPress';
import {
  computeBicepsCurlCurve,
  defaultBicepsCurlParams,
} from '../physics/exercises/bicepsCurl';
import {
  computeLatPulldownCurve,
  defaultLatPulldownParams,
} from '../physics/latPulldown';
import {
  computeLegExtensionCurve,
  defaultLegExtensionParams,
} from '../physics/legExtension';

type ExerciseKey = 'pendulum' | 'biceps' | 'pulldown' | 'legext';

interface CurvePoint {
  s: number;
  y: number;
}

interface ExerciseCurve {
  key: ExerciseKey;
  name: string;
  category: string;
  unit: string;
  points: CurvePoint[];
  peak: number;
  min: number;
  ratio: number;
}

const EXERCISES: Array<{ key: ExerciseKey; name: string; category: string }> = [
  { key: 'pendulum', name: 'Prensa pendular', category: 'Máquina de placas' },
  { key: 'biceps', name: 'Curl de bíceps', category: 'Peso libre' },
  { key: 'pulldown', name: 'Jalón en polea alta', category: 'Polea' },
  { key: 'legext', name: 'Extensión de cuádriceps', category: 'Máquina con leva' },
];

function buildCurve(key: ExerciseKey): ExerciseCurve {
  if (key === 'pendulum') {
    const raw = computePendulumCurve(defaultPendulumPressParams, 101);
    const points = raw.map((p) => ({ s: p.s, y: p.effectiveResistanceKg }));
    const peak = Math.max(...points.map((p) => p.y));
    const min = Math.min(...points.map((p) => p.y));
    return {
      key,
      name: 'Prensa pendular',
      category: 'Máquina de placas',
      unit: 'kg eq.',
      points,
      peak,
      min,
      ratio: min > 0 ? peak / min : Infinity,
    };
  }

  if (key === 'biceps') {
    const raw = computeBicepsCurlCurve(defaultBicepsCurlParams, 101);
    const maxAngle = 140;
    const points = raw.map((p) => ({
      s: p.angleDeg / maxAngle,
      y: p.muscleTorqueNm,
    }));
    const peak = Math.max(...points.map((p) => p.y));
    const min = Math.min(...points.map((p) => p.y));
    return {
      key,
      name: 'Curl de bíceps',
      category: 'Peso libre',
      unit: 'N·m (par muscular)',
      points,
      peak,
      min,
      ratio: min > 0 ? peak / min : Infinity,
    };
  }

  if (key === 'pulldown') {
    const raw = computeLatPulldownCurve(defaultLatPulldownParams, 101);
    const points = raw.map((p) => ({
      s: p.s,
      y: p.verticalComponentN / 9.81,
    }));
    const peak = Math.max(...points.map((p) => p.y));
    const min = Math.min(...points.map((p) => p.y));
    return {
      key,
      name: 'Jalón en polea alta',
      category: 'Polea',
      unit: 'kgf (componente vertical)',
      points,
      peak,
      min,
      ratio: min > 0 ? peak / min : Infinity,
    };
  }

  const raw = computeLegExtensionCurve(defaultLegExtensionParams, 101);
  const points = raw.map((p) => ({
    s: p.extensionDeg / 90,
    y: p.effectiveResistanceKg,
  }));
  const peak = Math.max(...points.map((p) => p.y));
  const min = Math.min(...points.map((p) => p.y));
  return {
    key: 'legext',
    name: 'Extensión de cuádriceps',
    category: 'Máquina con leva',
    unit: 'kg eq.',
    points,
    peak,
    min,
    ratio: min > 0 ? peak / min : Infinity,
  };
}

export function ComparatorView() {
  const [leftKey, setLeftKey] = useState<ExerciseKey>('pendulum');
  const [rightKey, setRightKey] = useState<ExerciseKey>('legext');
  const [normalized, setNormalized] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const left = useMemo(() => buildCurve(leftKey), [leftKey]);
  const right = useMemo(() => buildCurve(rightKey), [rightKey]);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 760;
    const height = 340;
    const margin = { top: 28, right: 28, bottom: 46, left: 68 };

    const x = d3.scaleLinear().domain([0, 1]).range([margin.left, width - margin.right]);

    const maxY = normalized
      ? 1.05
      : Math.max(left.peak, right.peak) * 1.12;

    const y = d3.scaleLinear().domain([0, maxY]).nice().range([height - margin.bottom, margin.top]);

    svg
      .append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(5).tickFormat((d) => `${Math.round(Number(d) * 100)}%`))
      .call((g) => g.selectAll('text').attr('fill', '#9fb3c8').attr('font-size', 11))
      .call((g) => g.selectAll('line, path').attr('stroke', '#334155'));

    svg
      .append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(6).tickFormat(normalized ? (d) => `${Math.round(Number(d) * 100)}%` : undefined))
      .call((g) => g.selectAll('text').attr('fill', '#9fb3c8').attr('font-size', 11))
      .call((g) => g.selectAll('line, path').attr('stroke', '#334155'));

    const draw = (curve: ExerciseCurve, color: string) => {
      const line = d3
        .line<CurvePoint>()
        .x((d) => x(d.s))
        .y((d) => {
          const val = normalized ? (curve.peak > 0 ? d.y / curve.peak : 0) : d.y;
          return y(val);
        });

      svg
        .append('path')
        .datum(curve.points)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', 2.8)
        .attr('d', line);
    };

    draw(left, '#38bdf8');
    draw(right, '#f97316');

    svg
      .append('circle').attr('cx', margin.left + 10).attr('cy', margin.top - 10).attr('r', 5).attr('fill', '#38bdf8');
    svg
      .append('text')
      .attr('x', margin.left + 20)
      .attr('y', margin.top - 6)
      .attr('fill', '#e2e8f0')
      .attr('font-size', 12)
      .text(`${left.name} (${left.category})`);

    svg
      .append('circle').attr('cx', margin.left + 300).attr('cy', margin.top - 10).attr('r', 5).attr('fill', '#f97316');
    svg
      .append('text')
      .attr('x', margin.left + 310)
      .attr('y', margin.top - 6)
      .attr('fill', '#e2e8f0')
      .attr('font-size', 12)
      .text(`${right.name} (${right.category})`);

    svg
      .append('text')
      .attr('x', width / 2)
      .attr('y', height - 8)
      .attr('text-anchor', 'middle')
      .attr('fill', '#9fb3c8')
      .attr('font-size', 12)
      .text('Recorrido normalizado (0% → 100%)');
  }, [left, right, normalized]);

  return (
    <main className="comparator-layout">
      <section className="panel">
        <h2>Comparador de resistencia a lo largo del recorrido</h2>
        <p className="hint">
          Superpone la resistencia efectiva de dos ejercicios. Usa “Normalizar” para comparar la
          <strong> forma de la curva</strong> (cuánto varía la carga en el recorrido), independientemente de los kg.
        </p>

        <div className="comparator-selects">
          <label>
            Ejercicio A
            <select value={leftKey} onChange={(e) => setLeftKey(e.target.value as ExerciseKey)}>
              {EXERCISES.map((ex) => (
                <option key={ex.key} value={ex.key}>{ex.name}</option>
              ))}
            </select>
          </label>

          <label>
            Ejercicio B
            <select value={rightKey} onChange={(e) => setRightKey(e.target.value as ExerciseKey)}>
              {EXERCISES.map((ex) => (
                <option key={ex.key} value={ex.key}>{ex.name}</option>
              ))}
            </select>
          </label>

          <label className="toggle-row">
            <input
              type="checkbox"
              checked={normalized}
              onChange={(e) => setNormalized(e.target.checked)}
            />
            Normalizar (% del pico)
          </label>
        </div>

        <svg ref={svgRef} width={760} height={340} role="img" aria-label="Comparador de curvas de resistencia" />

        <div className="stats-grid">
          <div className="stat-card">
            <span>{left.name} — pico / mínimo</span>
            <strong>
              {left.peak.toFixed(1)} / {left.min.toFixed(1)} {left.unit}
            </strong>
          </div>
          <div className="stat-card">
            <span>{left.name} — variabilidad max/min</span>
            <strong>{Number.isFinite(left.ratio) ? `${left.ratio.toFixed(2)}×` : '∞'}</strong>
          </div>
          <div className="stat-card">
            <span>{right.name} — pico / mínimo</span>
            <strong>
              {right.peak.toFixed(1)} / {right.min.toFixed(1)} {right.unit}
            </strong>
          </div>
          <div className="stat-card">
            <span>{right.name} — variabilidad max/min</span>
            <strong>{Number.isFinite(right.ratio) ? `${right.ratio.toFixed(2)}×` : '∞'}</strong>
          </div>
        </div>

        <div className="equation-box">
          <div>
            <strong>Interpretación:</strong> una máquina con leva o la prensa pendular tienen curva muy
            pronunciada (más carga al inicio/final); la polea pura es casi plana en tensión y varía solo
            la componente vertical percibida; el peso libre varía con el seno/coseno del ángulo articular.
          </div>
        </div>
      </section>
    </main>
  );
}
