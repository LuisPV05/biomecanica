import type { Vec3 } from './vec3';
import { add, cross, degToRad, dot, normalize, scale, v3 } from './vec3';

export interface PendulumPressParams {
  pivot: Vec3;
  armLocalFoot: Vec3;
  plateCrankLocal: Vec3;
  pushDirLocal: Vec3;
  platesMassKg: number;
  extraFootMassKg: number;
  armEquivalentMassKg: number;
  armEquivalentRadiusM: number;
  gravity: number;
  thetaBottomRad: number;
  thetaTopRad: number;
  thetaRad: number;
  omegaRadS: number;
  alphaRadS2: number;
}

const DEFAULT_ARM_LOCAL_FOOT = v3(0, 0.85, 0.35);
const DEFAULT_PUSH_DIR_LOCAL = normalize(
  v3(0, DEFAULT_ARM_LOCAL_FOOT.z, -DEFAULT_ARM_LOCAL_FOOT.y),
);

export const defaultPendulumPressParams: PendulumPressParams = {
  pivot: v3(0, 0.55, -0.45),
  armLocalFoot: DEFAULT_ARM_LOCAL_FOOT,
  plateCrankLocal: v3(0, 0.34, 0.26),
  pushDirLocal: DEFAULT_PUSH_DIR_LOCAL,
  platesMassKg: 60,
  extraFootMassKg: 0,
  armEquivalentMassKg: 25,
  armEquivalentRadiusM: 0.55,
  gravity: 9.81,
  thetaBottomRad: degToRad(18),
  thetaTopRad: degToRad(-22),
  thetaRad: 0,
  omegaRadS: 0,
  alphaRadS2: 0,
};

function rotateX(v: Vec3, theta: number): Vec3 {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return v3(v.x, v.y * c - v.z * s, v.y * s + v.z * c);
}

export interface PendulumPressResult {
  thetaRad: number;
  footRel: Vec3;
  plateRel: Vec3;
  footPoint: Vec3;
  platePoint: Vec3;
  pushDirWorld: Vec3;
  plateGravityN: number;
  plateGravityVector: Vec3;
  gravityTorqueX: number;
  gravityTorqueVector: Vec3;
  plateHorizontalArmM: number;
  effectiveLeverArmM: number;
  inertiaKgM2: number;
  userTorqueX: number;
  userForceScalarN: number;
  userForceMagnitudeN: number;
  userForceVector: Vec3;
  effectiveResistanceN: number;
  effectiveResistanceKg: number;
  effectiveResistanceVector: Vec3;
  kineticEnergyJ: number;
  deltaPotentialEnergyJ: number;
  userWorkJ: number;
  powerW: number;
  footVelocityVec: Vec3;
  footAccelVec: Vec3;
  plateVelocityVec: Vec3;
}

export function computePendulumPressState(
  params: PendulumPressParams,
): PendulumPressResult {
  const {
    pivot,
    armLocalFoot,
    plateCrankLocal,
    pushDirLocal,
    platesMassKg,
    extraFootMassKg,
    armEquivalentMassKg,
    armEquivalentRadiusM,
    gravity,
    thetaRad,
    omegaRadS,
    alphaRadS2,
  } = params;

  const footRel = rotateX(armLocalFoot, thetaRad);
  const plateRel = rotateX(plateCrankLocal, thetaRad);
  const footPoint = add(pivot, footRel);
  const platePoint = add(pivot, plateRel);
  const pushDirWorld = normalize(rotateX(pushDirLocal, thetaRad));

  const plateGravityN = platesMassKg * gravity;
  const plateGravityVector = v3(0, -plateGravityN, 0);
  const extraGravityVector = v3(0, -extraFootMassKg * gravity, 0);

  const gravityTorqueVector = add(
    cross(plateRel, plateGravityVector),
    cross(footRel, extraGravityVector),
  );
  const gravityTorqueX = gravityTorqueVector.x;

  const inertiaKgM2 =
    armEquivalentMassKg * armEquivalentRadiusM * armEquivalentRadiusM +
    platesMassKg * dot(plateCrankLocal, plateCrankLocal) +
    extraFootMassKg * dot(armLocalFoot, armLocalFoot);

  const userTorqueX = inertiaKgM2 * alphaRadS2 - gravityTorqueX;

  const pushTorquePerNVec = cross(footRel, pushDirWorld);
  const pushTorquePerNX = pushTorquePerNVec.x;
  const effectiveLeverArmM = Math.abs(pushTorquePerNX);

  const userForceScalarN =
    effectiveLeverArmM < 1e-6 ? 0 : userTorqueX / pushTorquePerNX;
  const userForceMagnitudeN = Math.abs(userForceScalarN);
  const userForceVector = scale(pushDirWorld, userForceScalarN);

  const staticUserTorqueX = -gravityTorqueX;
  const staticPushForceScalarN =
    effectiveLeverArmM < 1e-6
      ? 0
      : staticUserTorqueX / pushTorquePerNX;

  const effectiveResistanceN = Math.abs(staticPushForceScalarN);
  const effectiveResistanceKg = effectiveResistanceN / gravity;
  const effectiveResistanceVector = scale(
    pushDirWorld,
    -staticPushForceScalarN,
  );

  const plateRelBottom = rotateX(plateCrankLocal, params.thetaBottomRad);
  const footRelBottom = rotateX(armLocalFoot, params.thetaBottomRad);

  const deltaPotentialEnergyJ =
    platesMassKg * gravity * (plateRel.y - plateRelBottom.y) +
    extraFootMassKg * gravity * (footRel.y - footRelBottom.y);

  const kineticEnergyJ = 0.5 * inertiaKgM2 * omegaRadS * omegaRadS;
  const userWorkJ = kineticEnergyJ + deltaPotentialEnergyJ;
  const powerW = userTorqueX * omegaRadS;

  const omegaVec = v3(omegaRadS, 0, 0);
  const alphaVec = v3(alphaRadS2, 0, 0);
  const footVelocityVec = cross(omegaVec, footRel);
  const footAccelTangentialVec = cross(alphaVec, footRel);
  const footAccelCentripetalVec = cross(
    omegaVec,
    cross(omegaVec, footRel),
  );
  const footAccelVec = add(footAccelTangentialVec, footAccelCentripetalVec);
  const plateVelocityVec = cross(omegaVec, plateRel);

  return {
    thetaRad,
    footRel,
    plateRel,
    footPoint,
    platePoint,
    pushDirWorld,
    plateGravityN,
    plateGravityVector,
    gravityTorqueX,
    gravityTorqueVector,
    plateHorizontalArmM: Math.abs(plateRel.z),
    effectiveLeverArmM,
    inertiaKgM2,
    userTorqueX,
    userForceScalarN,
    userForceMagnitudeN,
    userForceVector,
    effectiveResistanceN,
    effectiveResistanceKg,
    effectiveResistanceVector,
    kineticEnergyJ,
    deltaPotentialEnergyJ,
    userWorkJ,
    powerW,
    footVelocityVec,
    footAccelVec,
    plateVelocityVec,
  };
}

export interface PendulumCurvePoint {
  s: number;
  thetaDeg: number;
  effectiveResistanceN: number;
  effectiveResistanceKg: number;
  gravityTorqueNm: number;
  plateHeightM: number;
}

export function computePendulumCurve(
  params: PendulumPressParams,
  samples = 101,
): PendulumCurvePoint[] {
  const out: PendulumCurvePoint[] = [];
  const deltaTheta = params.thetaTopRad - params.thetaBottomRad;

  for (let i = 0; i < samples; i++) {
    const s = i / (samples - 1);
    const thetaRad = params.thetaBottomRad + s * deltaTheta;
    const res = computePendulumPressState({
      ...params,
      thetaRad,
      omegaRadS: 0,
      alphaRadS2: 0,
    });

    out.push({
      s,
      thetaDeg: (thetaRad * 180) / Math.PI,
      effectiveResistanceN: res.effectiveResistanceN,
      effectiveResistanceKg: res.effectiveResistanceKg,
      gravityTorqueNm: Math.abs(res.gravityTorqueX),
      plateHeightM: res.platePoint.y,
    });
  }

  return out;
}

export function samplePendulumArc(
  params: PendulumPressParams,
  which: 'foot' | 'plate',
  samples = 48,
): Vec3[] {
  const local = which === 'foot' ? params.armLocalFoot : params.plateCrankLocal;
  const deltaTheta = params.thetaTopRad - params.thetaBottomRad;
  const points: Vec3[] = [];

  for (let i = 0; i < samples; i++) {
    const s = i / (samples - 1);
    const thetaRad = params.thetaBottomRad + s * deltaTheta;
    points.push(add(params.pivot, rotateX(local, thetaRad)));
  }

  return points;
}
