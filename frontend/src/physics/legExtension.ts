import type { Vec3 } from './vec3';
import { add, cross, degToRad, dot, length, normalize, scale, v3 } from './vec3';

export interface LegExtensionParams {
  kneePos: Vec3;
  shinLengthM: number;
  padDistanceM: number;
  shinMassKg: number;
  platesMassKg: number;
  camBaseRadiusM: number;
  camAmplitudeM: number;
  gravity: number;
  extensionDeg: number; // 0 = pierna abajo (flexión 90°), 90 = extendida al frente
  omegaRadS: number;    // d(extension)/dt
  alphaRadS2: number;
}

export const defaultLegExtensionParams: LegExtensionParams = {
  kneePos: v3(0, 0.62, 0.36),
  shinLengthM: 0.42,
  padDistanceM: 0.34,
  shinMassKg: 3.5,
  platesMassKg: 60,
  camBaseRadiusM: 0.11,
  camAmplitudeM: 0.055,
  gravity: 9.81,
  extensionDeg: 20,
  omegaRadS: 0,
  alphaRadS2: 0,
};

function rotateX(v: Vec3, theta: number): Vec3 {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return v3(v.x, v.y * c - v.z * s, v.y * s + v.z * c);
}

export function camRadiusAt(extDeg: number, base: number, amp: number): number {
  const t = Math.max(0, Math.min(90, extDeg)) / 90;
  return base + amp * Math.sin(Math.PI * t);
}

export interface LegExtensionResult {
  extensionDeg: number;
  extRad: number;
  thetaRotRad: number;
  padPoint: Vec3;
  padForceDir: Vec3;
  shinCom: Vec3;
  camRadiusM: number;
  plateWeightN: number;
  plateWeightVector: Vec3;
  camTorqueX: number;
  gravityShinTorqueX: number;
  totalResistTorqueX: number;
  muscleTorqueX: number;
  muscleTorqueMagnitudeNm: number;
  padForceVector: Vec3;
  padForceMagnitudeN: number;
  effectiveResistanceKg: number;
  shinWeightVector: Vec3;
  kneeReactionVector: Vec3;
  inertiaKgM2: number;
  kineticEnergyJ: number;
  deltaPotentialEnergyJ: number;
  userWorkJ: number;
  powerW: number;
  padVelocityVec: Vec3;
  padAccelVec: Vec3;
}

export function computeLegExtensionState(
  params: LegExtensionParams,
): LegExtensionResult {
  const {
    kneePos,
    shinLengthM,
    padDistanceM,
    shinMassKg,
    platesMassKg,
    camBaseRadiusM,
    camAmplitudeM,
    gravity,
    extensionDeg,
    omegaRadS,
    alphaRadS2,
  } = params;

  const extDeg = Math.max(0, Math.min(90, extensionDeg));
  const extRad = degToRad(extDeg);
  const thetaRotRad = -extRad;

  const shinLocalPad = v3(0, -padDistanceM, 0);
  const shinLocalCom = v3(0, -shinLengthM * 0.5, 0);

  const padRel = rotateX(shinLocalPad, thetaRotRad);
  const comRel = rotateX(shinLocalCom, thetaRotRad);

  const padPoint = add(kneePos, padRel);
  const shinCom = add(kneePos, comRel);

  const camRadiusM = camRadiusAt(extDeg, camBaseRadiusM, camAmplitudeM);

  const plateWeightN = platesMassKg * gravity;
  const plateWeightVector = v3(0, -plateWeightN, 0);

  const shinWeightN = shinMassKg * gravity;
  const shinWeightVector = v3(0, -shinWeightN, 0);

  const camTorqueX = plateWeightN * camRadiusM;
  const gravityShinTorqueX = cross(comRel, shinWeightVector).x;
  const totalResistTorqueX = camTorqueX + gravityShinTorqueX;

  const inertiaKgM2 =
    (1 / 3) * shinMassKg * shinLengthM * shinLengthM +
    platesMassKg * camRadiusM * camRadiusM;

  const alphaRotX = -alphaRadS2;
  const muscleTorqueX = inertiaKgM2 * alphaRotX - totalResistTorqueX;
  const muscleTorqueMagnitudeNm = Math.abs(muscleTorqueX);

  // Dirección perpendicular a la tibia que produce torque +X (flexión/resistencia)
  const flexDir = v3(0, -Math.sin(extRad), -Math.cos(extRad));
  const padForceMagnitudeN =
    padDistanceM > 1e-6 ? camTorqueX / padDistanceM : 0;
  const padForceVector = scale(flexDir, padForceMagnitudeN);

  const effectiveResistanceKg = padForceMagnitudeN / gravity;

  const omegaVec = v3(-omegaRadS, 0, 0);
  const alphaVec = v3(-alphaRadS2, 0, 0);
  const padVelocityVec = cross(omegaVec, padRel);
  const padAccelVec = add(
    cross(alphaVec, padRel),
    cross(omegaVec, cross(omegaVec, padRel)),
  );

  const comVel = cross(omegaVec, comRel);
  const comAcc = add(
    cross(alphaVec, comRel),
    cross(omegaVec, cross(omegaVec, comRel)),
  );

  const totalForceOnShin = add(padForceVector, shinWeightVector);
  const shinMassForDyn = shinMassKg;
  const kneeReactionVector = scale(
    add(totalForceOnShin, scale(comAcc, -shinMassForDyn)),
    -1,
  );

  // Energía
  const extRad0 = 0;
  const comRel0 = rotateX(shinLocalCom, -extRad0);
  const deltaYCom = comRel.y - comRel0.y;
  const avgCamR = (camRadiusAt(0, camBaseRadiusM, camAmplitudeM) + camRadiusM) / 2;
  const deltaCable = avgCamR * extRad;
  const deltaPotentialEnergyJ =
    shinMassKg * gravity * deltaYCom + plateWeightN * deltaCable;

  const kineticEnergyJ = 0.5 * inertiaKgM2 * omegaRadS * omegaRadS;
  const userWorkJ = kineticEnergyJ + deltaPotentialEnergyJ;
  const powerW = muscleTorqueMagnitudeNm * Math.abs(omegaRadS);

  return {
    extensionDeg: extDeg,
    extRad,
    thetaRotRad,
    padPoint,
    padForceDir: normalize(flexDir),
    shinCom,
    camRadiusM,
    plateWeightN,
    plateWeightVector,
    camTorqueX,
    gravityShinTorqueX,
    totalResistTorqueX,
    muscleTorqueX,
    muscleTorqueMagnitudeNm,
    padForceVector,
    padForceMagnitudeN,
    effectiveResistanceKg,
    shinWeightVector,
    kneeReactionVector,
    inertiaKgM2,
    kineticEnergyJ,
    deltaPotentialEnergyJ,
    userWorkJ,
    powerW,
    padVelocityVec,
    padAccelVec,
  };
}

export interface LegExtensionCurvePoint {
  s: number;
  extensionDeg: number;
  effectiveResistanceKg: number;
  camRadiusM: number;
  muscleTorqueNm: number;
}

export function computeLegExtensionCurve(
  params: LegExtensionParams,
  samples = 91,
): LegExtensionCurvePoint[] {
  const out: LegExtensionCurvePoint[] = [];
  for (let i = 0; i < samples; i++) {
    const s = i / (samples - 1);
    const deg = s * 90;
    const res = computeLegExtensionState({
      ...params,
      extensionDeg: deg,
      omegaRadS: 0,
      alphaRadS2: 0,
    });
    out.push({
      s,
      extensionDeg: deg,
      effectiveResistanceKg: res.effectiveResistanceKg,
      camRadiusM: res.camRadiusM,
      muscleTorqueNm: res.muscleTorqueMagnitudeNm,
    });
  }
  return out;
}
