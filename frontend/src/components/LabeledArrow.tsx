import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import type { Vec3 } from '../physics/vec3';
import { v3 } from '../physics/vec3';

interface LabeledArrowProps {
  origin: Vec3;
  vector: Vec3;
  scale: number;
  color: string;
  label?: string;
  sublabel?: string;
  labelOffset?: Vec3;
  showLabel?: boolean;
}

export function LabeledArrow({
  origin,
  vector,
  scale,
  color,
  label,
  sublabel,
  labelOffset,
  showLabel = true,
}: LabeledArrowProps) {
  const arrow = useMemo(() => {
    return new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(),
      1,
      new THREE.Color(color).getHex(),
      0.08,
      0.04,
    );
  }, [color]);

  useEffect(() => {
    return () => {
      arrow.dispose();
    };
  }, [arrow]);

  useLayoutEffect(() => {
    const dir = new THREE.Vector3(vector.x, vector.y, vector.z);
    const magnitude = dir.length();
    const len = magnitude * scale;

    if (len < 0.015 || !Number.isFinite(len)) {
      arrow.visible = false;
      return;
    }

    dir.normalize();
    arrow.visible = true;
    arrow.position.set(origin.x, origin.y, origin.z);
    arrow.setDirection(dir);

    const headLength = Math.min(0.14, Math.max(0.025, len * 0.22));
    const headWidth = Math.min(0.07, Math.max(0.015, len * 0.11));
    arrow.setLength(len, Math.min(headLength, len * 0.5), headWidth);
  }, [
    arrow,
    origin.x,
    origin.y,
    origin.z,
    vector.x,
    vector.y,
    vector.z,
    scale,
  ]);

  const labelPos = useMemo(() => {
    const dir = new THREE.Vector3(vector.x, vector.y, vector.z);
    const len = dir.length() * scale;
    if (len > 1e-6) {
      dir.normalize();
    } else {
      dir.set(0, 1, 0);
    }

    const off = labelOffset ?? v3(0, 0, 0);
    return v3(
      origin.x + dir.x * len * 0.55 + off.x,
      origin.y + dir.y * len * 0.55 + off.y,
      origin.z + dir.z * len * 0.55 + off.z,
    );
  }, [origin, vector, scale, labelOffset]);

  const arrowLength = Math.hypot(vector.x, vector.y, vector.z) * scale;

  return (
    <group>
      <primitive object={arrow} />
      {showLabel && arrowLength > 0.02 && (label || sublabel) && (
        <Html
          position={[labelPos.x, labelPos.y, labelPos.z]}
          center
          distanceFactor={7}
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              background: 'rgba(2,6,23,0.90)',
              border: `1px solid ${color}`,
              color: '#e2e8f0',
              borderRadius: 8,
              padding: '4px 7px',
              fontSize: 11,
              lineHeight: 1.25,
              whiteSpace: 'nowrap',
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            {label && <div style={{ fontWeight: 700 }}>{label}</div>}
            {sublabel && (
              <div style={{ color: '#cbd5e1', fontSize: 10 }}>{sublabel}</div>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}
