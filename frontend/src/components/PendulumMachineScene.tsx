import { useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { LabeledArrow } from './LabeledArrow';
import {
  samplePendulumArc,
  type PendulumPressParams,
  type PendulumPressResult,
} from '../physics/pendulumPress';
import { v3, type Vec3 } from '../physics/vec3';

interface PendulumMachineSceneProps {
  params: PendulumPressParams;
  result: PendulumPressResult;
  showKinematics?: boolean;
  showLabels?: boolean;
}

interface BeamProps {
  start: Vec3;
  end: Vec3;
  thickness?: number;
  color?: string;
  metalness?: number;
  roughness?: number;
}

function Beam({
  start,
  end,
  thickness = 0.08,
  color = '#eab308',
  metalness = 0.3,
  roughness = 0.5,
}: BeamProps) {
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
  }, [
    start.x,
    start.y,
    start.z,
    end.x,
    end.y,
    end.z,
  ]);

  return (
    <mesh position={mid} quaternion={quat}>
      <boxGeometry args={[thickness, len, thickness]} />
      <meshStandardMaterial
        color={color}
        metalness={metalness}
        roughness={roughness}
      />
    </mesh>
  );
}

const RIB_OFFSETS = [-2, -1, 0, 1, 2] as const;

export function PendulumMachineScene({
  params,
  result,
  showKinematics = false,
  showLabels = true,
}: PendulumMachineSceneProps) {
  const pivot = params.pivot;
  const arm = params.armLocalFoot;
  const crank = params.plateCrankLocal;

  const footArc = useMemo(
    () => samplePendulumArc(params, 'foot', 48),
    [
      params.pivot.x,
      params.pivot.y,
      params.pivot.z,
      params.armLocalFoot.x,
      params.armLocalFoot.y,
      params.armLocalFoot.z,
      params.thetaBottomRad,
      params.thetaTopRad,
    ],
  );

  const plateArc = useMemo(
    () => samplePendulumArc(params, 'plate', 48),
    [
      params.pivot.x,
      params.pivot.y,
      params.pivot.z,
      params.plateCrankLocal.x,
      params.plateCrankLocal.y,
      params.plateCrankLocal.z,
      params.thetaBottomRad,
      params.thetaTopRad,
    ],
  );

  const toTuples = (pts: Vec3[]): [number, number, number][] =>
    pts.map((p) => [p.x, p.y, p.z]);

  const plateQuat = useMemo(() => {
    const n = new THREE.Vector3(
      params.pushDirLocal.x,
      params.pushDirLocal.y,
      params.pushDirLocal.z,
    ).normalize();
    return new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      n,
    );
  }, [
    params.pushDirLocal.x,
    params.pushDirLocal.y,
    params.pushDirLocal.z,
  ]);

  const plateCountPerSide = Math.max(
    1,
    Math.min(6, Math.round(params.platesMassKg / 20)),
  );
  const plateIndices = Array.from(
    { length: plateCountPerSide },
    (_, i) => i,
  );

  const FORCE_SCALE = 0.0009;
  const VEL_SCALE = 0.35;
  const ACCEL_SCALE = 0.12;

  const footArcEnd = footArc[footArc.length - 1];

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[2.5, 4, 3]} intensity={1.6} />
      <directionalLight position={[-2, 2, -3]} intensity={0.5} />
      <gridHelper args={[10, 20, '#334155', '#1e293b']} position={[0, 0.001, 0]} />

      {/* Base fija */}
      <Beam start={v3(-0.28, 0.06, -0.75)} end={v3(-0.28, 0.06, 0.85)} thickness={0.09} color="#1f2937" />
      <Beam start={v3(0.28, 0.06, -0.75)} end={v3(0.28, 0.06, 0.85)} thickness={0.09} color="#1f2937" />
      <Beam start={v3(-0.28, 0.06, -0.75)} end={v3(0.28, 0.06, -0.75)} thickness={0.08} color="#1f2937" />
      <Beam start={v3(-0.28, 0.06, 0.85)} end={v3(0.28, 0.06, 0.85)} thickness={0.08} color="#1f2937" />
      <Beam start={v3(-0.28, 0.06, 0.05)} end={v3(0.28, 0.06, 0.05)} thickness={0.07} color="#1f2937" />

      {/* Soporte del pivote */}
      <Beam start={v3(-0.26, 0.06, pivot.z)} end={v3(-0.26, pivot.y, pivot.z)} thickness={0.08} color="#111827" />
      <Beam start={v3(0.26, 0.06, pivot.z)} end={v3(0.26, pivot.y, pivot.z)} thickness={0.08} color="#111827" />
      <mesh position={[pivot.x, pivot.y, pivot.z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 0.66, 20]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
      </mesh>

      {/* Asiento y respaldo fijos */}
      <Beam start={v3(-0.22, 0.06, 0.55)} end={v3(-0.22, 0.50, 0.55)} thickness={0.07} color="#111827" />
      <Beam start={v3(0.22, 0.06, 0.55)} end={v3(0.22, 0.50, 0.55)} thickness={0.07} color="#111827" />
      <Beam start={v3(-0.22, 0.06, 0.78)} end={v3(-0.22, 0.90, 0.78)} thickness={0.07} color="#111827" />
      <Beam start={v3(0.22, 0.06, 0.78)} end={v3(0.22, 0.90, 0.78)} thickness={0.07} color="#111827" />
      <mesh position={[0, 0.56, 0.55]} rotation={[0.12, 0, 0]}>
        <boxGeometry args={[0.52, 0.10, 0.48]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.94, 0.78]} rotation={[0.38, 0, 0]}>
        <boxGeometry args={[0.52, 0.80, 0.10]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>

      {/* Arco de recorrido del pedal y de las placas */}
      <Line
        points={toTuples(footArc)}
        color="#22c55e"
        lineWidth={2.5}
        dashed
        dashSize={0.05}
        gapSize={0.035}
      />
      <Line
        points={toTuples(plateArc)}
        color="#15803d"
        lineWidth={1.5}
        dashed
        dashSize={0.04}
        gapSize={0.04}
      />
      {showLabels && footArcEnd && (
        <Html
          position={[footArcEnd.x, footArcEnd.y + 0.12, footArcEnd.z]}
          center
          distanceFactor={8}
          style={{ pointerEvents: 'none' }}
        >
          <div className="scene-mini-label scene-mini-label--green">
            Recorrido del pedal (arco)
          </div>
        </Html>
      )}

      {/* Grupo móvil de la prensa */}
      <group position={[pivot.x, pivot.y, pivot.z]} rotation={[params.thetaRad, 0, 0]}>
        <Beam start={v3(-0.21, 0, 0)} end={v3(-0.21, arm.y, arm.z)} thickness={0.085} color="#eab308" metalness={0.35} roughness={0.45} />
        <Beam start={v3(0.21, 0, 0)} end={v3(0.21, arm.y, arm.z)} thickness={0.085} color="#eab308" metalness={0.35} roughness={0.45} />
        <Beam start={v3(-0.21, 0, 0)} end={v3(0.21, 0, 0)} thickness={0.07} color="#eab308" />
        <Beam
          start={v3(-0.21, arm.y * 0.85, arm.z * 0.85)}
          end={v3(0.21, arm.y * 0.85, arm.z * 0.85)}
          thickness={0.07}
          color="#eab308"
        />

        {/* Manivela y placas */}
        <Beam start={v3(0, 0, 0)} end={v3(0, crank.y, crank.z)} thickness={0.09} color="#eab308" />
        <mesh position={[0, crank.y, crank.z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 0.66, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
        </mesh>

        {[-1, 1].map((side) =>
          plateIndices.map((i) => (
            <group
              key={`${side}-${i}`}
              position={[side * (0.11 + i * 0.034), crank.y, crank.z]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <mesh>
                <cylinderGeometry args={[0.22, 0.22, 0.028, 28]} />
                <meshStandardMaterial color="#111827" metalness={0.55} roughness={0.35} />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.055, 0.055, 0.032, 16]} />
                <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.25} />
              </mesh>
            </group>
          )),
        )}

        {/* Pedal */}
        <group position={[arm.x, arm.y, arm.z]} quaternion={plateQuat}>
          <mesh position={[0, 0.035, 0]}>
            <boxGeometry args={[0.60, 0.06, 0.52]} />
            <meshStandardMaterial color="#eab308" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.005, 0]}>
            <boxGeometry args={[0.56, 0.05, 0.48]} />
            <meshStandardMaterial color="#111827" metalness={0.4} roughness={0.5} />
          </mesh>
          {RIB_OFFSETS.map((k) => (
            <mesh key={k} position={[0, -0.038, k * 0.085]}>
              <boxGeometry args={[0.50, 0.018, 0.028]} />
              <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
            </mesh>
          ))}
        </group>

        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshStandardMaterial color="#f97316" metalness={0.5} roughness={0.3} />
        </mesh>
      </group>

      {/* Flechas de fuerza */}
      <LabeledArrow
        origin={result.platePoint}
        vector={result.plateGravityVector}
        scale={FORCE_SCALE}
        color="#ff4d4f"
        label={`Peso placas: ${result.plateGravityN.toFixed(0)} N`}
        sublabel={`${params.platesMassKg.toFixed(0)} kg · m·g`}
        showLabel={showLabels}
        labelOffset={v3(-0.35, -0.05, 0.05)}
      />

      <LabeledArrow
        origin={result.footPoint}
        vector={result.userForceVector}
        scale={FORCE_SCALE}
        color="#ffa940"
        label={`Empuje piernas: ${result.userForceMagnitudeN.toFixed(0)} N`}
        sublabel={`${(result.userForceMagnitudeN / params.gravity).toFixed(1)} kgf${result.userForceScalarN < 0 ? ' · retorno' : ''}`}
        showLabel={showLabels}
        labelOffset={v3(0.36, 0.10, 0)}
      />

      <LabeledArrow
        origin={result.footPoint}
        vector={result.effectiveResistanceVector}
        scale={FORCE_SCALE}
        color="#38bdf8"
        label={`Resistencia equiv.: ${result.effectiveResistanceN.toFixed(0)} N`}
        sublabel={`${result.effectiveResistanceKg.toFixed(1)} kg eq.`}
        showLabel={showLabels}
        labelOffset={v3(-0.36, 0.06, 0)}
      />

      {showKinematics && (
        <>
          <LabeledArrow
            origin={result.footPoint}
            vector={result.footVelocityVec}
            scale={VEL_SCALE}
            color="#22d3ee"
            label={`v pie: ${Math.hypot(result.footVelocityVec.x, result.footVelocityVec.y, result.footVelocityVec.z).toFixed(2)} m/s`}
            showLabel={showLabels}
            labelOffset={v3(0.25, 0.05, 0)}
          />
          <LabeledArrow
            origin={result.footPoint}
            vector={result.footAccelVec}
            scale={ACCEL_SCALE}
            color="#a78bfa"
            label={`a pie: ${Math.hypot(result.footAccelVec.x, result.footAccelVec.y, result.footAccelVec.z).toFixed(2)} m/s²`}
            showLabel={showLabels}
            labelOffset={v3(0.25, -0.08, 0)}
          />
        </>
      )}
    </>
  );
}
