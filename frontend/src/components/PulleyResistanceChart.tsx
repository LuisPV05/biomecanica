import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { LatPulldownCurvePoint } from '../physics/latPulldown';

interface Props {
  curve: LatPulldownCurvePoint[];
  currentS: number;
  currentTensionKg: number;
}

export function PulleyResistanceChart({
  curve,
  currentS,
  currentTensionKg,
}: Props) {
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
      d3.max(curve, (d) => Math.max(d.tensionN, d.verticalComponentN)) ?? 1,
    );
    const y = d3
      .scaleLinear()
      .domain([0, (maxY / 9.81) * 1.12])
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
      .text('Recorrido (0% brazos arriba → 100% barra al pecho)');

    svg
      .append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', 16)
      .attr('text-anchor', 'middle')
      .attr('fill', '#9fb3c8')
      .attr('font-size', 12)
      .text('Tensión / componente (kgf)');

    // Tensión constante (referencia)
    svg
      .append('line')
      .attr('x1', margin.left)
      .attr('x2', width - margin.right)
      .attr('y1', y(curve[0].tensionN / 9.81))
      .attr('y2', y(curve[0].tensionN / 9.81))
      .attr('stroke', '#22c55e')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '6 4');

    const lineVertical = d3
      .line<LatPulldownCurvePoint>()
      .x((d) => x(d.s))
      .y((d) => y(d.verticalComponentN / 9.81));

    svg
      .append('path')
      .datum(curve)
      .attr('fill', 'none')
      .attr('stroke', '#38bdf8')
      .attr('stroke-width', 2.5)
      .attr('d', lineVertical);

    const marker = svg.append('g');
    marker
      .append('circle')
      .attr('r', 5)
      .attr('fill', '#ff4d4f')
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5)
      .attr('cx', x(currentS))
      .attr('cy', y(currentTensionKg));

    marker
      .append('text')
      .attr('x', x(currentS) + 8)
      .attr('y', y(currentTensionKg) - 8)
      .attr('fill', '#ffd6d6')
      .attr('font-size', 12)
      .text(`${currentTensionKg.toFixed(1)} kgf`);
  }, [curve, currentS, currentTensionKg]);

  return (
    <svg
      ref={ref}
      width={520}
      height={240}
      role="img"
      aria-label="Tensión constante y componente vertical en polea alta"
    />
  );
}
