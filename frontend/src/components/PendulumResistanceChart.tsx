import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { PendulumCurvePoint } from '../physics/pendulumPress';

interface PendulumResistanceChartProps {
  curve: PendulumCurvePoint[];
  currentS: number;
  currentEffectiveKg: number;
}

export function PendulumResistanceChart({
  curve,
  currentS,
  currentEffectiveKg,
}: PendulumResistanceChartProps) {
  const ref = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();

    const width = 520;
    const height = 240;
    const margin = { top: 18, right: 20, bottom: 42, left: 58 };

    const x = d3
      .scaleLinear()
      .domain([0, 1])
      .range([margin.left, width - margin.right]);

    const maxY = Math.max(
      1,
      d3.max(curve, (d) => d.effectiveResistanceKg) ?? 1,
    );
    const y = d3
      .scaleLinear()
      .domain([0, maxY * 1.12])
      .nice()
      .range([height - margin.bottom, margin.top]);

    svg
      .append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(
        d3
          .axisBottom(x)
          .ticks(5)
          .tickFormat((d) => `${Math.round(Number(d) * 100)}%`),
      )
      .call((g) => g.selectAll('text').attr('fill', '#9fb3c8').attr('font-size', 11))
      .call((g) => g.selectAll('line, path').attr('stroke', '#334155'));

    svg
      .append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('.0f')))
      .call((g) => g.selectAll('text').attr('fill', '#9fb3c8').attr('font-size', 11))
      .call((g) => g.selectAll('line, path').attr('stroke', '#334155'));

    svg
      .append('text')
      .attr('x', width / 2)
      .attr('y', height - 8)
      .attr('text-anchor', 'middle')
      .attr('fill', '#9fb3c8')
      .attr('font-size', 12)
      .text('Recorrido (0% abajo/flexión → 100% arriba/extensión)');

    svg
      .append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', 16)
      .attr('text-anchor', 'middle')
      .attr('fill', '#9fb3c8')
      .attr('font-size', 12)
      .text('Peso equivalente en el pedal (kg)');

    const line = d3
      .line<PendulumCurvePoint>()
      .x((d) => x(d.s))
      .y((d) => y(d.effectiveResistanceKg));

    svg
      .append('path')
      .datum(curve)
      .attr('fill', 'none')
      .attr('stroke', '#38bdf8')
      .attr('stroke-width', 2.5)
      .attr('d', line);

    const marker = svg.append('g').attr('class', 'marker');
    marker
      .append('line')
      .attr('class', 'marker-line')
      .attr('stroke', '#ff4d4f')
      .attr('stroke-dasharray', '4 3')
      .attr('y1', margin.top)
      .attr('y2', height - margin.bottom);
    marker
      .append('circle')
      .attr('class', 'marker-dot')
      .attr('r', 5)
      .attr('fill', '#ff4d4f')
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5);
    marker
      .append('text')
      .attr('class', 'marker-text')
      .attr('fill', '#ffd6d6')
      .attr('font-size', 12)
      .attr('dx', 8)
      .attr('dy', -8);
  }, [curve]);

  useEffect(() => {
    if (!ref.current) return;
    const svg = d3.select(ref.current);
    const marker = svg.select<SVGGElement>('g.marker');
    if (marker.empty()) return;

    const width = 520;
    const height = 240;
    const margin = { top: 18, right: 20, bottom: 42, left: 58 };

    const x = d3
      .scaleLinear()
      .domain([0, 1])
      .range([margin.left, width - margin.right]);

    const maxY = Math.max(
      1,
      d3.max(curve, (d) => d.effectiveResistanceKg) ?? 1,
    );
    const y = d3
      .scaleLinear()
      .domain([0, maxY * 1.12])
      .nice()
      .range([height - margin.bottom, margin.top]);

    const cx = x(currentS);
    const cy = y(currentEffectiveKg);

    marker.select('line.marker-line').attr('x1', cx).attr('x2', cx);
    marker.select('circle.marker-dot').attr('cx', cx).attr('cy', cy);
    marker
      .select('text.marker-text')
      .attr('x', cx)
      .attr('y', cy)
      .text(`${currentEffectiveKg.toFixed(1)} kg`);
  }, [curve, currentS, currentEffectiveKg]);

  return (
    <svg
      ref={ref}
      width={520}
      height={240}
      role="img"
      aria-label="Resistencia equivalente frente al recorrido de la prensa pendular"
    />
  );
}
