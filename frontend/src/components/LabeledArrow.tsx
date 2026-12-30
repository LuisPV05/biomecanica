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
      0.07,
      0.035,
    );
  }, [color]);

  useEffect(() => {
    return () => arrow.dispose();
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

    const headLength = Math.min(0.12, Math.max(0.025, len * 0.22));
    const headWidth = Math.min(0.06, Math.max(0.014, len * 0.1));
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

  const { labelPos, arrowLength } = useMemo(() => {
    const dir = new THREE.Vector3(vector.x, vector.y, vector.z);
    const len = dir.length() * scale;
    if (len > 1e-6) {
      dir.normalize();
    } else {
      dir.set(0, 1, 0);
    }

    const off = labelOffset ?? v3(0, 0, 0);
    return {
      arrowLength: len,
      labelPos: v3(
        origin.x + dir.x * len * 0.62 + off.x,
        origin.y + dir.y * len * 0.62 + off.y,
        origin.z + dir.z * len * 0.62 + off.z,
      ),
    };
  }, [origin, vector, scale, labelOffset]);

  return (
    <group>
      <primitive object={arrow} />
      {showLabel && arrowLength > 0.025 && (label || sublabel) && (
        <Html
          position={[labelPos.x, labelPos.y, labelPos.z]}
          center
          style={{ pointerEvents: 'none' }}
          zIndexRange={[20, 0]}
        >
          <div className="arrow-label" style={{ borderColor: color }}>
            {label && <div className="arrow-label__title">{label}</div>}
            {sublabel && <div className="arrow-label__sub">{sublabel}</div>}
          </div>
        </Html>
      )}
    </group>
  );
}
