import { describe, expect, it } from 'vitest';
import {
  computePendulumCurve,
  computePendulumPressState,
  defaultPendulumPressParams,
  samplePendulumArc,
} from './pendulumPress';
import { degToRad, length } from './vec3';

describe('prensa pendular 3D — cinética, resistencia y fuerzas vivas', () => {
  it('en equilibrio estático el par de la pierna compensa el par gravitatorio', () => {
    const res = computePendulumPressState({
      ...defaultPendulumPressParams,
      thetaRad: defaultPendulumPressParams.thetaBottomRad,
      omegaRadS: 0,
      alphaRadS2: 0,
    });

    expect(res.gravityTorqueX).toBeGreaterThan(0);
    expect(res.userTorqueX).toBeCloseTo(-res.gravityTorqueX, 9);
    expect(res.userForceScalarN).toBeGreaterThan(0);
  });

  it('el brazo efectivo del pedal es constante y aproximadamente la longitud del brazo', () => {
    const res = computePendulumPressState(defaultPendulumPressParams);
    const expected = length(defaultPendulumPressParams.armLocalFoot);
    expect(res.effectiveLeverArmM).toBeCloseTo(expected, 6);
  });

  it('la resistencia equivalente es mucho mayor abajo que arriba', () => {
    const curve = computePendulumCurve(defaultPendulumPressParams, 101);
    expect(curve).toHaveLength(101);
    expect(curve[0].effectiveResistanceKg).toBeGreaterThan(
      curve[curve.length - 1].effectiveResistanceKg * 2,
    );
    expect(
      curve.every((p) => Number.isFinite(p.effectiveResistanceKg)),
    ).toBe(true);
  });

  it('las placas suben al extender y el trabajo cumple W = ΔK + ΔU', () => {
    const top = computePendulumPressState({
      ...defaultPendulumPressParams,
      thetaRad: degToRad(-22),
      omegaRadS: 1.2,
      alphaRadS2: 0.4,
    });

    expect(top.platePoint.y).toBeGreaterThan(
      defaultPendulumPressParams.pivot.y +
        defaultPendulumPressParams.plateCrankLocal.y,
    );
    expect(top.deltaPotentialEnergyJ).toBeGreaterThan(0);
    expect(top.userWorkJ).toBeCloseTo(
      top.kineticEnergyJ + top.deltaPotentialEnergyJ,
      9,
    );
  });

  it('el arco de pedal tiene muestras y sube desde abajo hasta arriba', () => {
    const arc = samplePendulumArc(defaultPendulumPressParams, 'foot', 48);
    expect(arc).toHaveLength(48);
    expect(arc[arc.length - 1].y).toBeGreaterThan(arc[0].y);
  });
});
