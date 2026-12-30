import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { LegExtensionCurvePoint } from '../physics/legExtension';

interface Props {
  curve: LegExtensionCurvePoint[];
  currentExtDeg: number;
  currentKg: number;
}

export function LegExtensionChart({ curve, currentExtDeg, currentKg }: Props) {
  const ref = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();

    const width = 520;
    const height = 240;
    const margin = { top: 18, right: 20, bottom: 42, left: 58 };

    const x = d3.scaleLinear().domain([0, 90]).range([margin.left, width - margin.right]);
    const maxY = Math.max(1, d3.max(curve, (d) => d.effectiveResistanceKg) ?? 1);
    const y = d3.scaleLinear().domain([0, maxY * 1.15]).nice().range([height - margin.bottom, margin.top]);

    svg
      .append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(7).tickFormat((d) => `${d}°`))
      .call((g) => g.selectAll('text').attr('fill', '#9fb3c8').attr('font-size', 11))
      .call((g) => g.selectAll('line, path').attr('stroke', '#334155'));

    svg
      .append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5))
      .call((g) => g.selectAll('text').attr('fill', '#9fb3c8').attr('font-size', 11))
      .call((g) => g.selectAll('line, path').attr('stroke', '#334155'));

    svg
      .append('text')
      .attr('x', width / 2)
      .attr('y', height - 8)
      .attr('text-anchor', 'middle')
      .attr('fill', '#9fb3c8')
      .attr('font-size', 12)
      .text('Extensión de rodilla (°) — 0° abajo / 90° extendida');

    svg
      .append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', 16)
      .attr('text-anchor', 'middle')
      .attr('fill', '#9fb3c8')
      .attr('font-size', 12)
      .text('Peso equivalente en rodillo (kg)');

    const line = d3
      .line<LegExtensionCurvePoint>()
      .x((d) => x(d.extensionDeg))
      .y((d) => y(d.effectiveResistanceKg));

    svg
      .append('path')
      .datum(curve)
      .attr('fill', 'none')
      .attr('stroke', '#38bdf8')
      .attr('stroke-width', 2.5)
      .attr('d', line);

    const cx = x(currentExtDeg);
    const cy = y(currentKg);
    svg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 5).attr('fill', '#ff4d4f').attr('stroke', '#fff').attr('stroke-width', 1.5);
    svg.append('text').attr('x', cx + 8).attr('y', cy - 8).attr('fill', '#ffd6d6').attr('font-size', 12).text(`${currentKg.toFixed(1)} kg`);
  }, [curve, currentExtDeg, currentKg]);

  return (
    <svg
      ref={ref}
      width={520}
      height={240}
      role="img"
      aria-label="Resistencia equivalente en extensión de cuádriceps"
    />
  );
}
