import type { Vec3 } from './vec3';
import { add, dot, length, normalize, scale, sub, v3 } from './vec3';

export interface LatPulldownParams {
  pulleyPos: Vec3;
  topBarPos: Vec3;
  chestBarPos: Vec3;
  platesMassKg: number;
  carriageMassKg: number;
  barMassKg: number;
  gravity: number;
  s: number;
  dsDt: number;
  d2sDt2: number;
}

export const defaultLatPulldownParams: LatPulldownParams = {
  pulleyPos: v3(0, 2.45, 0.32),
  topBarPos: v3(0, 2.02, 0.46),
  chestBarPos: v3(0, 1.46, 0.34),
  platesMassKg: 60,
  carriageMassKg: 10,
  barMassKg: 5,
  gravity: 9.81,
  s: 0,
  dsDt: 0,
  d2sDt2: 0,
};

export interface LatPulldownResult {
  s: number;
  barPos: Vec3;
  cableDirToPulley: Vec3;
  cableLengthM: number;
  cableLengthTopM: number;
  cableTravelM: number;
  tensionN: number;
  cableForceVector: Vec3;
  plateWeightN: number;
  plateWeightVector: Vec3;
  barWeightVector: Vec3;
  userForceVector: Vec3;
  userForceMagnitudeN: number;
  userForceKg: number;
  cableVerticalComponentN: number;
  cableHorizontalComponentN: number;
  barVelocityVec: Vec3;
  barAccelVec: Vec3;
  plateVelocityMS: number;
  systemMassEqKg: number;
  kineticEnergyJ: number;
  deltaPotentialEnergyJ: number;
  userWorkJ: number;
  powerW: number;
  pathEffectiveResistanceN: number;
}

export function computeLatPulldownState(
  params: LatPulldownParams,
): LatPulldownResult {
  const {
    pulleyPos,
    topBarPos,
    chestBarPos,
    platesMassKg,
    carriageMassKg,
    barMassKg,
    gravity,
    s,
    dsDt,
    d2sDt2,
  } = params;

  const barPos: Vec3 = add(topBarPos, scale(sub(chestBarPos, topBarPos), s));
  const barVelPerS: Vec3 = sub(chestBarPos, topBarPos);
  const barVelocityVec = scale(barVelPerS, dsDt);
  const barAccelVec = scale(barVelPerS, d2sDt2);

  const toPulleyVec = sub(pulleyPos, barPos);
  const cableLengthM = length(toPulleyVec);
  const cableDirToPulley = normalize(toPulleyVec);

  const topToPulleyVec = sub(pulleyPos, topBarPos);
  const cableLengthTopM = length(topToPulleyVec);

  // Al tirar hacia el pecho la barra se aleja de la polea alta:
  // la distancia polea-barra aumenta y ese incremento es lo que sube la pila.
  const cableTravelM = cableLengthM - cableLengthTopM;

  // Polea ideal 1:1 -> tensión constante = (placas + carro) * g
  const tensionN = (platesMassKg + carriageMassKg) * gravity;
  const cableForceVector = scale(cableDirToPulley, tensionN);

  const plateWeightN = platesMassKg * gravity;
  const plateWeightVector = v3(0, -plateWeightN, 0);
  const barWeightVector = v3(0, -barMassKg * gravity, 0);

  // Fuerza del usuario sobre la barra (tira en sentido opuesto al cable)
  const userForceVector = scale(cableForceVector, -1);
  const userForceMagnitudeN = tensionN;
  const userForceKg = userForceMagnitudeN / gravity;

  const cableVerticalComponentN = Math.abs(cableForceVector.y);
  const cableHorizontalComponentN = Math.abs(cableForceVector.z);

  // dL/dt de la distancia polea-barra (positivo cuando la barra baja/tira)
  const dLdt = -dot(cableDirToPulley, barVelocityVec);
  const platesSpeed = dLdt;

  const systemMassEqKg = platesMassKg + carriageMassKg + barMassKg;
  const kineticEnergyJ =
    0.5 * systemMassEqKg * Math.pow(length(barVelocityVec), 2);

  const deltaPotentialEnergyJ =
    (platesMassKg + carriageMassKg) * gravity * cableTravelM;

  const userWorkJ = kineticEnergyJ + deltaPotentialEnergyJ;
  const powerW = userForceMagnitudeN * platesSpeed;
  const pathEffectiveResistanceN = tensionN;

  return {
    s,
    barPos,
    cableDirToPulley,
    cableLengthM,
    cableLengthTopM,
    cableTravelM,
    tensionN,
    cableForceVector,
    plateWeightN,
    plateWeightVector,
    barWeightVector,
    userForceVector,
    userForceMagnitudeN,
    userForceKg,
    cableVerticalComponentN,
    cableHorizontalComponentN,
    barVelocityVec,
    barAccelVec,
    plateVelocityMS: platesSpeed,
    systemMassEqKg,
    kineticEnergyJ,
    deltaPotentialEnergyJ,
    userWorkJ,
    powerW,
    pathEffectiveResistanceN,
  };
}

export interface LatPulldownCurvePoint {
  s: number;
  tensionN: number;
  verticalComponentN: number;
  effectiveKg: number;
  cableLengthM: number;
}

export function computeLatPulldownCurve(
  params: LatPulldownParams,
  samples = 101,
): LatPulldownCurvePoint[] {
  const out: LatPulldownCurvePoint[] = [];
  for (let i = 0; i < samples; i++) {
    const s = i / (samples - 1);
    const res = computeLatPulldownState({
      ...params,
      s,
      dsDt: 0,
      d2sDt2: 0,
    });
    out.push({
      s,
      tensionN: res.tensionN,
      verticalComponentN: res.cableVerticalComponentN,
      effectiveKg: res.tensionN / params.gravity,
      cableLengthM: res.cableLengthM,
    });
  }
  return out;
}
