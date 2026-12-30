import { useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { LabeledArrow } from './LabeledArrow';
import type {
  LegExtensionParams,
  LegExtensionResult,
} from '../physics/legExtension';
import { v3, type Vec3 } from '../physics/vec3';

interface Props {
  params: LegExtensionParams;
  result: LegExtensionResult;
  showLabels?: boolean;
  showKinematics?: boolean;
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

export function LegExtensionScene({
  params,
  result,
  showLabels = true,
  showKinematics = false,
}: Props) {
  const FORCE_SCALE = 0.0008;
  const knee = params.kneePos;
  const hip = v3(0, knee.y, 0.05);

  const stackPos = v3(-0.05, 0.25, -0.25);
  const platesCount = Math.max(
    1,
    Math.min(6, Math.round(params.platesMassKg / 20)),
  );
  const stackTopY = 0.28 + platesCount * 0.036;

  const camR = result.camRadiusM;
  const padLocal = v3(0, -params.padDistanceM, 0);

  const cableAnchor = useMemo(() => {
    const c = Math.cos(result.thetaRotRad);
    const s = Math.sin(result.thetaRotRad);
    // punto de enrollado de leva a la izquierda
    return v3(knee.x - camR, knee.y + 0.02, knee.z - 0.02 + s * 0.01 * c);
  }, [knee.x, knee.y, knee.z, camR, result.thetaRotRad]);

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[2.5, 4, 3]} intensity={1.6} />
      <gridHelper args={[10, 20, '#334155', '#1e293b']} position={[0, 0.001, 0]} />

      {/* Base y asiento */}
      <mesh position={[0, 0.04, 0.2]}>
        <boxGeometry args={[1.4, 0.08, 1.5]} />
        <meshStandardMaterial color="#1f2937" metalness={0.2} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.56, 0.16]}>
        <boxGeometry args={[0.44, 0.09, 0.44]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>
      <Tube start={v3(0, 0.08, 0.16)} end={v3(0, 0.52, 0.16)} radius={0.04} />
      <mesh position={[0, 0.88, -0.05]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[0.42, 0.72, 0.08]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>

      {/* Muslo fijo y soporte rodilla */}
      <Tube start={hip} end={knee} radius={0.06} color="#334155" />
      <Tube start={v3(knee.x, 0.08, knee.z)} end={v3(knee.x, knee.y, knee.z)} radius={0.05} color="#1f2937" />
      <mesh position={[knee.x, knee.y, knee.z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.055, 0.055, 0.58, 20]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
      </mesh>

      {/* Torre de placas */}
      <Tube start={v3(stackPos.x, 0.08, -0.35)} end={v3(stackPos.x, 2.1, -0.35)} radius={0.045} color="#1f2937" />
      <Tube start={v3(-0.14, 0.08, stackPos.z)} end={v3(-0.14, 1.9, stackPos.z)} radius={0.012} color="#94a3b8" />
      <Tube start={v3(0.14, 0.08, stackPos.z)} end={v3(0.14, 1.9, stackPos.z)} radius={0.012} color="#94a3b8" />
      {Array.from({ length: platesCount }).map((_, i) => (
        <mesh key={i} position={[stackPos.x, 0.28 + i * 0.036, stackPos.z]}>
          <boxGeometry args={[0.34, 0.03, 0.24]} />
          <meshStandardMaterial color="#111827" metalness={0.4} roughness={0.45} />
        </mesh>
      ))}
      <Line
        points={[
          [stackPos.x, stackTopY, stackPos.z],
          [knee.x, knee.y + 0.1, knee.z - 0.1],
          [cableAnchor.x, cableAnchor.y, cableAnchor.z],
        ]}
        color="#f8fafc"
        lineWidth={2}
      />

      {/* Leva */}
      <mesh position={[knee.x, knee.y, knee.z]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[camR, camR, 0.04, 28]} />
        <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.4} />
      </mesh>

      {/* Pierna móvil */}
      <group position={[knee.x, knee.y, knee.z]} rotation={[result.thetaRotRad, 0, 0]}>
        <Tube start={v3(0, 0, 0)} end={padLocal} radius={0.055} color="#4da3ff" />
        <mesh position={[padLocal.x, padLocal.y, padLocal.z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.44, 20]} />
          <meshStandardMaterial color="#ffb84d" metalness={0.3} roughness={0.4} />
        </mesh>
      </group>

      <LabeledArrow
        origin={result.padPoint}
        vector={result.padForceVector}
        scale={FORCE_SCALE}
        color="#ff4d4f"
        label={`Resistencia en rodillo: ${result.padForceMagnitudeN.toFixed(0)} N`}
        sublabel={`${result.effectiveResistanceKg.toFixed(1)} kg eq.`}
        showLabel={showLabels}
        labelOffset={v3(0.18, 0.05, 0)}
      />

      <LabeledArrow
        origin={result.shinCom}
        vector={result.shinWeightVector}
        scale={FORCE_SCALE}
        color="#ffa940"
        label={`Peso pierna: ${(params.shinMassKg * params.gravity).toFixed(0)} N`}
        sublabel={`${params.shinMassKg.toFixed(1)} kg`}
        showLabel={showLabels}
        labelOffset={v3(-0.2, -0.04, 0)}
      />

      <LabeledArrow
        origin={result.padPoint}
        vector={result.kneeReactionVector}
        scale={FORCE_SCALE * 0.7}
        color="#a78bfa"
        label={`Reacción rodilla: ${Math.hypot(result.kneeReactionVector.x, result.kneeReactionVector.y, result.kneeReactionVector.z).toFixed(0)} N`}
        showLabel={showLabels}
        labelOffset={v3(-0.22, 0.1, 0)}
      />

      {showKinematics && (
        <>
          <LabeledArrow
            origin={result.padPoint}
            vector={result.padVelocityVec}
            scale={0.35}
            color="#22d3ee"
            label={`v rodillo: ${Math.hypot(result.padVelocityVec.x, result.padVelocityVec.y, result.padVelocityVec.z).toFixed(2)} m/s`}
            showLabel={showLabels}
            labelOffset={v3(0.2, 0.08, 0)}
          />
          <LabeledArrow
            origin={result.padPoint}
            vector={result.padAccelVec}
            scale={0.12}
            color="#818cf8"
            label={`a rodillo: ${Math.hypot(result.padAccelVec.x, result.padAccelVec.y, result.padAccelVec.z).toFixed(2)} m/s²`}
            showLabel={showLabels}
            labelOffset={v3(0.2, -0.1, 0)}
          />
        </>
      )}

      {showLabels && (
        <Html
          position={[knee.x, knee.y + 0.2, knee.z]}
          center
          style={{ pointerEvents: 'none' }}
          zIndexRange={[10, 0]}
        >
          <div className="arc-label">
            Leva r = {result.camRadiusM.toFixed(3)} m
          </div>
        </Html>
      )}
    </>
  );
}
