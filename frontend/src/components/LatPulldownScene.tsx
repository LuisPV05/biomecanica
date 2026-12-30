import { useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { LabeledArrow } from './LabeledArrow';
import type {
  LatPulldownParams,
  LatPulldownResult,
} from '../physics/latPulldown';
import { v3, type Vec3 } from '../physics/vec3';

interface Props {
  params: LatPulldownParams;
  result: LatPulldownResult;
  showLabels?: boolean;
}

function Tube({
  start,
  end,
  radius = 0.035,
  color = '#111827',
}: {
  start: Vec3;
  end: Vec3;
  radius?: number;
  color?: string;
}) {
  const { mid, quat, len } = useMemo(() => {
    const s = new THREE.Vector3(start.x, start.y, start.z);
    const e = new THREE.Vector3(end.x, end.y, end.z);
    const dir = e.clone().sub(s);
    const l = dir.length();
    const m = s.clone().add(e).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    return { mid: m, quat: q, len: l };
  }, [start.x, start.y, start.z, end.x, end.y, end.z]);

  return (
    <mesh position={mid} quaternion={quat}>
      <cylinderGeometry args={[radius, radius, len, 16]} />
      <meshStandardMaterial color={color} metalness={0.4} roughness={0.5} />
    </mesh>
  );
}

export function LatPulldownScene({
  params,
  result,
  showLabels = true,
}: Props) {
  const FORCE_SCALE = 0.0009;

  const stackPos = v3(0, 0.25, -0.25);
  const pulley = params.pulleyPos;
  const bar = result.barPos;

  const stackHeight = 0.28;
  const carriageLift = Math.min(1, Math.max(0, result.cableTravelM / 0.9));

  const platesCount = Math.max(
    1,
    Math.min(6, Math.round(params.platesMassKg / 20)),
  );

  const stackTopY =
    stackHeight + platesCount * 0.036 + carriageLift * 0.55;

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[2.5, 4, 3]} intensity={1.6} />
      <gridHelper args={[10, 20, '#334155', '#1e293b']} position={[0, 0.001, 0]} />

      {/* Suelo y asiento */}
      <mesh position={[0, 0.03, 0.1]}>
        <boxGeometry args={[1.6, 0.06, 1.6]} />
        <meshStandardMaterial color="#1f2937" metalness={0.2} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.52, 0.25]}>
        <boxGeometry args={[0.42, 0.08, 0.42]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>
      <Tube start={v3(0, 0.06, 0.25)} end={v3(0, 0.48, 0.25)} radius={0.04} />
      <mesh position={[0, 0.85, 0.02]} rotation={[-0.2, 0, 0]}>
        <boxGeometry args={[0.4, 0.75, 0.08]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>

      {/* Torre de placas y poste con polea */}
      <Tube start={v3(0, 0.06, -0.35)} end={v3(0, 2.6, -0.35)} radius={0.05} color="#1f2937" />
      <Tube start={v3(0, 2.6, -0.35)} end={v3(0, 2.6, pulley.z)} radius={0.045} color="#1f2937" />
      <Tube start={v3(0, 2.6, pulley.z)} end={v3(0, pulley.y, pulley.z)} radius={0.045} color="#1f2937" />

      <mesh position={[pulley.x, pulley.y, pulley.z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.09, 0.09, 0.06, 24]} />
        <meshStandardMaterial color="#eab308" metalness={0.5} roughness={0.3} />
      </mesh>

      {/* Guías y placas */}
      <Tube start={v3(-0.14, 0.06, -0.25)} end={v3(-0.14, 2.1, -0.25)} radius={0.012} color="#94a3b8" />
      <Tube start={v3(0.14, 0.06, -0.25)} end={v3(0.14, 2.1, -0.25)} radius={0.012} color="#94a3b8" />

      {Array.from({ length: platesCount }).map((_, i) => {
        const y = stackHeight + i * 0.036 + carriageLift * 0.55;
        return (
          <mesh key={i} position={[stackPos.x, y, stackPos.z]}>
            <boxGeometry args={[0.36, 0.03, 0.26]} />
            <meshStandardMaterial color="#111827" metalness={0.4} roughness={0.45} />
          </mesh>
        );
      })}

      {/* Cable de polea a barra */}
      <Line
        points={[
          [pulley.x, pulley.y, pulley.z],
          [bar.x, bar.y, bar.z],
        ]}
        color="#f8fafc"
        lineWidth={2}
      />
      {/* Cable de polea a parte superior de la pila */}
      <Line
        points={[
          [pulley.x, pulley.y, pulley.z],
          [0, stackTopY, -0.25],
        ]}
        color="#f8fafc"
        lineWidth={2}
      />

      {/* Barra */}
      <mesh position={[bar.x, bar.y, bar.z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, 1.05, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
      </mesh>

      <LabeledArrow
        origin={bar}
        vector={result.cableForceVector}
        scale={FORCE_SCALE}
        color="#ff4d4f"
        label={`Tensión cable: ${result.tensionN.toFixed(0)} N`}
        sublabel={`${(result.tensionN / params.gravity).toFixed(1)} kgf constante`}
        showLabel={showLabels}
        labelOffset={v3(0.25, 0.12, 0)}
      />

      <LabeledArrow
        origin={bar}
        vector={result.userForceVector}
        scale={FORCE_SCALE}
        color="#38bdf8"
        label={`Tracción usuario: ${result.userForceMagnitudeN.toFixed(0)} N`}
        sublabel={`${result.userForceKg.toFixed(1)} kgf`}
        showLabel={showLabels}
        labelOffset={v3(-0.25, -0.12, 0)}
      />

      <LabeledArrow
        origin={v3(stackPos.x, stackTopY, stackPos.z)}
        vector={result.plateWeightVector}
        scale={FORCE_SCALE * 0.7}
        color="#ffa940"
        label={`Peso pila: ${result.plateWeightN.toFixed(0)} N`}
        sublabel={`${params.platesMassKg.toFixed(0)} kg + carro ${params.carriageMassKg.toFixed(0)} kg`}
        showLabel={showLabels}
        labelOffset={v3(0.25, -0.05, 0)}
      />

      {showLabels && (
        <Html
          position={[pulley.x, pulley.y + 0.16, pulley.z]}
          center
          style={{ pointerEvents: 'none' }}
          zIndexRange={[10, 0]}
        >
          <div className="arc-label">Polea fija</div>
        </Html>
      )}
    </>
  );
}
