import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

export interface ViewCommand {
  type: 'in' | 'out' | 'reset';
  nonce: number;
}

interface ZoomControllerProps {
  command: ViewCommand | null;
  initialCamera: [number, number, number];
  initialTarget: [number, number, number];
  minDistance?: number;
  maxDistance?: number;
}

export function ZoomController({
  command,
  initialCamera,
  initialTarget,
  minDistance = 1.4,
  maxDistance = 7,
}: ZoomControllerProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  useEffect(() => {
    if (!command || !controlsRef.current) return;

    const controls = controlsRef.current;
    const target = controls.target;

    if (command.type === 'reset') {
      camera.position.set(...initialCamera);
      target.set(...initialTarget);
      controls.update();
      return;
    }

    const offset = camera.position.clone().sub(target);
    const dist = offset.length();
    const factor = command.type === 'in' ? 0.8 : 1.25;
    const nextDist = THREE.MathUtils.clamp(
      dist * factor,
      minDistance,
      maxDistance,
    );
    offset.setLength(nextDist);
    camera.position.copy(target.clone().add(offset));
    controls.update();
  }, [command, camera, initialCamera, initialTarget, minDistance, maxDistance]);

  return (
    <OrbitControls
      ref={controlsRef}
      target={initialTarget}
      enablePan={false}
      minDistance={minDistance}
      maxDistance={maxDistance}
    />
  );
}
