import type { Force, Joint, Pose, Segment } from '../types';
import type { Vec3 } from '../vec3';
import { add, degToRad, normalize, scale, v3 } from '../vec3';
import { computeExternalTorque } from '../kinetics';

export interface BicepsCurlParams {
  upperArmLengthM: number;
  forearmLengthM: number;
  forearmMassKg: number;
  dumbbellMassKg: number;
  gravity: number;
  shoulderPosition: Vec3;
  elbowFlexionDeg: number;
}

export const defaultBicepsCurlParams: BicepsCurlParams = {
  upperArmLengthM: 0.3,
  forearmLengthM: 0.27,
  forearmMassKg: 1.2,
  dumbbellMassKg: 10,
  gravity: 9.81,
  shoulderPosition: v3(0, 1.45, 0),
  elbowFlexionDeg: 45,
};

export interface BicepsCurlCurvePoint {
  angleDeg: number;
  externalTorqueNm: number;
  muscleTorqueNm: number;
  momentArmM: number;
}

export interface BicepsCurlResult {
  pose: Pose;
  elbow: Joint;
  externalTorqueVector: Vec3;
  externalTorqueAlongAxis: number;
  muscleTorqueAlongAxis: number;
  effectiveMomentArmM: number;
  momentOfInertiaKgM2: number;
}

export function buildBicepsCurlPose(params: BicepsCurlParams): Pose {
  const theta = degToRad(params.elbowFlexionDeg);

  const shoulderPos = params.shoulderPosition;
  const upperArmVec = v3(0, -params.upperArmLengthM, 0);
  const elbowPos = add(shoulderPos, upperArmVec);

  // θ = 0: antebrazo hacia abajo. θ = 90: antebrazo hacia adelante.
  const forearmDir = v3(0, -Math.cos(theta), Math.sin(theta));
  const wristPos = add(elbowPos, scale(forearmDir, params.forearmLengthM));
  const forearmCom = add(
    elbowPos,
    scale(forearmDir, params.forearmLengthM * 0.5),
  );

  const elbowAxis = normalize(v3(-1, 0, 0));

  const shoulderJoint: Joint = {
    id: 'shoulder',
    label: 'Hombro',
    position: shoulderPos,
    axis: v3(1, 0, 0),
  };

  const elbowJoint: Joint = {
    id: 'elbow',
    label: 'Codo',
    position: elbowPos,
    axis: elbowAxis,
  };

  const wristJoint: Joint = {
    id: 'wrist',
    label: 'Muñeca',
    position: wristPos,
    axis: v3(1, 0, 0),
  };

  const upperArmSegment: Segment = {
    id: 'upperArm',
    label: 'Brazo',
    from: shoulderPos,
    to: elbowPos,
    massKg: 0,
    comRatio: 0.5,
  };

  const forearmSegment: Segment = {
    id: 'forearm',
    label: 'Antebrazo',
    from: elbowPos,
    to: wristPos,
    massKg: params.forearmMassKg,
    comRatio: 0.5,
  };

  const dumbbellForce: Force = {
    id: 'dumbbellWeight',
    label: 'Peso mancuerna',
    point: wristPos,
    vector: v3(0, -params.dumbbellMassKg * params.gravity, 0),
    color: '#ff4d4f',
  };

  const forearmForce: Force = {
    id: 'forearmWeight',
    label: 'Peso antebrazo',
    point: forearmCom,
    vector: v3(0, -params.forearmMassKg * params.gravity, 0),
    color: '#ffa940',
  };

  return {
    joints: [shoulderJoint, elbowJoint, wristJoint],
    segments: [upperArmSegment, forearmSegment],
    forces: [dumbbellForce, forearmForce],
    angles: { elbowFlexionRad: theta },
  };
}

export function computeBicepsCurlTorque(
  params: BicepsCurlParams,
): BicepsCurlResult {
  const pose = buildBicepsCurlPose(params);
  const elbow = pose.joints.find((j) => j.id === 'elbow')!;

  const external = computeExternalTorque(elbow, pose.forces);
  const muscleTorqueAlongAxis = -external.alongAxis;

  const totalLoad =
    (params.forearmMassKg + params.dumbbellMassKg) * params.gravity;

  const effectiveMomentArmM =
    totalLoad === 0 ? 0 : Math.abs(external.alongAxis) / totalLoad;

  const L = params.forearmLengthM;
  const momentOfInertiaKgM2 =
    (1 / 3) * params.forearmMassKg * L * L + params.dumbbellMassKg * L * L;

  return {
    pose,
    elbow,
    externalTorqueVector: external.vector,
    externalTorqueAlongAxis: external.alongAxis,
    muscleTorqueAlongAxis,
    effectiveMomentArmM,
    momentOfInertiaKgM2,
  };
}

export function computeBicepsCurlCurve(
  params: BicepsCurlParams,
  samples = 141,
): BicepsCurlCurvePoint[] {
  const min = 0;
  const max = 140;
  const out: BicepsCurlCurvePoint[] = [];

  for (let i = 0; i < samples; i++) {
    const angleDeg = min + ((max - min) * i) / (samples - 1);
    const result = computeBicepsCurlTorque({
      ...params,
      elbowFlexionDeg: angleDeg,
    });

    out.push({
      angleDeg,
      externalTorqueNm: result.externalTorqueAlongAxis,
      muscleTorqueNm: result.muscleTorqueAlongAxis,
      momentArmM: result.effectiveMomentArmM,
    });
  }

  return out;
}
