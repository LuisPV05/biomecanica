import { describe, expect, it } from 'vitest';
import {
  computeLegExtensionCurve,
  computeLegExtensionState,
  defaultLegExtensionParams,
} from './legExtension';

describe('extensión de cuádriceps en máquina con leva', () => {
  it('a 0° no hay par de leva por gravedad de la pierna pero sí por placas', () => {
    const res = computeLegExtensionState({
      ...defaultLegExtensionParams,
      extensionDeg: 0,
    });
    expect(res.camTorqueX).toBeGreaterThan(0);
    expect(Math.abs(res.gravityShinTorqueX)).toBeLessThan(1e-9);
    expect(res.muscleTorqueMagnitudeNm).toBeCloseTo(res.camTorqueX, 9);
  });

  it('la resistencia equivalente en el rodillo aumenta al crecer el radio de leva', () => {
    const curve = computeLegExtensionCurve(defaultLegExtensionParams, 91);
    expect(curve).toHaveLength(91);
    expect(curve[45].effectiveResistanceKg).toBeGreaterThan(
      curve[0].effectiveResistanceKg,
    );
    expect(curve[45].camRadiusM).toBeGreaterThan(curve[0].camRadiusM);
  });

  it('cumple W = ΔK + ΔU y trabajo positivo al extender', () => {
    const res = computeLegExtensionState({
      ...defaultLegExtensionParams,
      extensionDeg: 80,
      omegaRadS: 1.1,
      alphaRadS2: 0.5,
    });
    expect(res.userWorkJ).toBeCloseTo(
      res.kineticEnergyJ + res.deltaPotentialEnergyJ,
      9,
    );
    expect(res.deltaPotentialEnergyJ).toBeGreaterThan(0);
  });

  it('la fuerza de reacción de rodilla es finita y coherente', () => {
    const res = computeLegExtensionState(defaultLegExtensionParams);
    expect(Number.isFinite(res.kneeReactionVector.x)).toBe(true);
    expect(res.padForceMagnitudeN).toBeGreaterThan(0);
  });
});
