import { describe, expect, it } from 'vitest';
import {
  computeLatPulldownCurve,
  computeLatPulldownState,
  defaultLatPulldownParams,
} from './latPulldown';
import { length } from './vec3';

describe('jalón al pecho en polea alta', () => {
  it('la tensión del cable es constante e igual a (placas + carro) * g', () => {
    const a = computeLatPulldownState({
      ...defaultLatPulldownParams,
      s: 0,
    });
    const b = computeLatPulldownState({
      ...defaultLatPulldownParams,
      s: 1,
    });

    const expected =
      (defaultLatPulldownParams.platesMassKg +
        defaultLatPulldownParams.carriageMassKg) *
      defaultLatPulldownParams.gravity;

    expect(a.tensionN).toBeCloseTo(expected, 9);
    expect(b.tensionN).toBeCloseTo(expected, 9);
  });

  it('al tirar hacia el pecho el recorrido del cable aumenta y el trabajo es positivo', () => {
    const res = computeLatPulldownState({
      ...defaultLatPulldownParams,
      s: 1,
    });

    expect(res.cableTravelM).toBeGreaterThan(0);
    expect(res.deltaPotentialEnergyJ).toBeGreaterThan(0);
    expect(res.userWorkJ).toBeGreaterThan(0);
    expect(res.userForceMagnitudeN).toBeCloseTo(res.tensionN, 9);
  });

  it('la componente vertical del cable cambia a lo largo del recorrido', () => {
    const curve = computeLatPulldownCurve(defaultLatPulldownParams, 101);
    expect(curve).toHaveLength(101);
    const first = curve[0].verticalComponentN;
    const last = curve[curve.length - 1].verticalComponentN;
    expect(Math.abs(first - last)).toBeGreaterThan(1);
  });

  it('la distancia polea-barra aumenta al bajar la barra hacia el pecho (la pila sube)', () => {
    const a = computeLatPulldownState({
      ...defaultLatPulldownParams,
      s: 0,
    });
    const b = computeLatPulldownState({
      ...defaultLatPulldownParams,
      s: 1,
    });
    expect(b.cableLengthM).toBeGreaterThan(a.cableLengthM);
    expect(b.cableTravelM).toBeGreaterThan(0);
    expect(length(b.barVelocityVec)).toBe(0);
  });
});
