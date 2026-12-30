import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import {
  computeBicepsCurlCurve,
  type BicepsCurlCurvePoint,
  type BicepsCurlParams,
} from '../physics/exercises/bicepsCurl';

interface Props {
  params: BicepsCurlParams;
  currentAngleDeg: number;
}

export function TorqueChart({ params, currentAngleDeg }: Props) {
  const ref = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;

    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();

    const width = 520;
    const height = 230;
    const margin = { top: 18, right: 18, bottom: 38, left: 54 };

    const curve = computeBicepsCurlCurve(params, 141);

    const x = d3
      .scaleLinear()
      .domain([0, 140])
      .range([margin.left, width - margin.right]);

    const maxY = d3.max(curve, (d) => d.muscleTorqueNm) ?? 1;

    const y = d3
      .scaleLinear()
      .domain([0, maxY * 1.1])
      .nice()
      .range([height - margin.bottom, margin.top]);

    svg
      .append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(7));

    svg
      .append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5));

    svg
      .append('text')
      .attr('x', width / 2)
      .attr('y', height - 6)
      .attr('text-anchor', 'middle')
      .attr('fill', '#9fb3c8')
      .attr('font-size', 12)
      .text('Ángulo de flexión del codo (°)');

    svg
      .append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', 14)
      .attr('text-anchor', 'middle')
      .attr('fill', '#9fb3c8')
      .attr('font-size', 12)
      .text('Par muscular (N·m)');

    const line = d3
      .line<BicepsCurlCurvePoint>()
      .x((d) => x(d.angleDeg))
      .y((d) => y(d.muscleTorqueNm));

    const pathD = line(curve) ?? '';

    svg
      .append('path')
      .attr('d', pathD)
      .attr('fill', 'none')
      .attr('stroke', '#4da3ff')
      .attr('stroke-width', 2.5);

    const current = curve.reduce((prev, curr) =>
      Math.abs(curr.angleDeg - currentAngleDeg) <
      Math.abs(prev.angleDeg - currentAngleDeg)
        ? curr
        : prev,
    );

    svg
      .append('circle')
      .attr('cx', x(current.angleDeg))
      .attr('cy', y(current.muscleTorqueNm))
      .attr('r', 5)
      .attr('fill', '#ff4d4f')
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5);

    svg
      .append('text')
      .attr('x', x(current.angleDeg) + 8)
      .attr('y', y(current.muscleTorqueNm) - 8)
      .attr('fill', '#ffd6d6')
      .attr('font-size', 12)
      .text(`${current.muscleTorqueNm.toFixed(1)} N·m`);
  }, [params, currentAngleDeg]);

  return (
    <svg
      ref={ref}
      width={520}
      height={230}
      role="img"
      aria-label="Curva de par muscular frente al ángulo"
    />
  );
}
