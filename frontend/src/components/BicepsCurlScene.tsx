import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import type { Force } from '../physics/types';
import type { Vec3 } from '../physics/vec3';
import {
  computeBicepsCurlTorque,
  type BicepsCurlParams,
} from '../physics/exercises/bicepsCurl';

const FORCE_SCALE = 0.002;

function toThree(v: Vec3): THREE.Vector3 {
  return new THREE.Vector3(v.x, v.y, v.z);
}

function ForceArrow({ force }: { force: Force }) {
  const arrow = useMemo(() => {
    const origin = toThree(force.point);
    const dir = toThree(force.vector);
    const length = dir.length() * FORCE_SCALE;
    const unit = dir.clone().normalize();
    const color = new THREE.Color(force.color ?? '#ff4d4f').getHex();
    return new THREE.ArrowHelper(unit, origin, length, color, 0.05, 0.025);
  }, [force]);

  useEffect(() => () => arrow.dispose(), [arrow]);

  return <primitive object={arrow} />;
}

export function BicepsCurlScene({ params }: { params: BicepsCurlParams }) {
  const result = useMemo(() => computeBicepsCurlTorque(params), [params]);

  const {
    pose,
    muscleTorqueAlongAxis,
    externalTorqueAlongAxis,
    effectiveMomentArmM,
  } = result;

  const shoulder = pose.joints.find((j) => j.id === 'shoulder')!;
  const elbow = pose.joints.find((j) => j.id === 'elbow')!;
  const wrist = pose.joints.find((j) => j.id === 'wrist')!;

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[2, 4, 3]} intensity={1.4} />
      <gridHelper args={[10, 10, '#334155', '#1e293b']} />

      <Line
        points={[toThree(shoulder.position), toThree(elbow.position)]}
        color="#4da3ff"
        lineWidth={4}
      />
      <Line
        points={[toThree(elbow.position), toThree(wrist.position)]}
        color="#ffb84d"
        lineWidth={4}
      />

      {[shoulder, elbow, wrist].map((joint) => (
        <mesh
          key={joint.id}
          position={[joint.position.x, joint.position.y, joint.position.z]}
        >
          <sphereGeometry args={[0.025, 20, 20]} />
          <meshStandardMaterial
            color={joint.id === 'elbow' ? '#ff4d4f' : '#ffffff'}
          />
        </mesh>
      ))}

      {pose.forces.map((force) => (
        <ForceArrow key={force.id} force={force} />
      ))}

      <Html
        position={[
          elbow.position.x,
          elbow.position.y + 0.08,
          elbow.position.z,
        ]}
        center
        style={{ pointerEvents: 'none' }}
        zIndexRange={[20, 0]}
      >
        <div className="arrow-label" style={{ borderColor: '#4da3ff' }}>
          <div className="arrow-label__title">
            τ músculo: {muscleTorqueAlongAxis.toFixed(1)} N·m
          </div>
          <div className="arrow-label__sub">
            τ ext: {externalTorqueAlongAxis.toFixed(1)} N·m · brazo:{' '}
            {effectiveMomentArmM.toFixed(3)} m
          </div>
        </div>
      </Html>
    </>
  );
}
