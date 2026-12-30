import { describe, it, expect } from 'vitest';
import {
  defaultBicepsCurlParams,
  computeBicepsCurlTorque,
  computeBicepsCurlCurve,
} from './bicepsCurl';

describe('curl de bíceps 3D — cinética', () => {
  it('tiene par nulo con el brazo totalmente extendido (0°)', () => {
    const res = computeBicepsCurlTorque({
      ...defaultBicepsCurlParams,
      elbowFlexionDeg: 0,
    });

    expect(Math.abs(res.externalTorqueAlongAxis)).toBeLessThan(1e-9);
    expect(Math.abs(res.muscleTorqueAlongAxis)).toBeLessThan(1e-9);
  });

  it('calcula el par muscular esperado a 90° incluyendo antebrazo y mancuerna', () => {
    const p = { ...defaultBicepsCurlParams, elbowFlexionDeg: 90 };
    const res = computeBicepsCurlTorque(p);

    const expected =
      p.dumbbellMassKg * p.gravity * p.forearmLengthM +
      p.forearmMassKg * p.gravity * p.forearmLengthM * 0.5;

    expect(res.muscleTorqueAlongAxis).toBeCloseTo(expected, 6);
    expect(res.externalTorqueAlongAxis).toBeCloseTo(-expected, 6);
  });

  it('genera par externo vectorial hacia +X mientras el eje de flexión es -X', () => {
    const res = computeBicepsCurlTorque({
      ...defaultBicepsCurlParams,
      elbowFlexionDeg: 90,
    });

    expect(res.externalTorqueVector.x).toBeGreaterThan(0);
    expect(res.elbow.axis.x).toBeLessThan(0);
  });

  it('es simétrico alrededor de 90° para 45° y 135°', () => {
    const a = computeBicepsCurlTorque({
      ...defaultBicepsCurlParams,
      elbowFlexionDeg: 45,
    }).muscleTorqueAlongAxis;

    const b = computeBicepsCurlTorque({
      ...defaultBicepsCurlParams,
      elbowFlexionDeg: 135,
    }).muscleTorqueAlongAxis;

    expect(a).toBeCloseTo(b, 6);
  });

  it('el momento de palanca es nulo a 0° y máximo cerca de 90°', () => {
    const at0 = computeBicepsCurlTorque({
      ...defaultBicepsCurlParams,
      elbowFlexionDeg: 0,
    }).effectiveMomentArmM;

    const at90 = computeBicepsCurlTorque({
      ...defaultBicepsCurlParams,
      elbowFlexionDeg: 90,
    }).effectiveMomentArmM;

    expect(at0).toBeCloseTo(0, 6);
    expect(at90).toBeGreaterThan(0.2);
    expect(at90).toBeLessThan(0.3);
  });

  it('la curva tiene 141 muestras y el máximo está en 90°', () => {
    const curve = computeBicepsCurlCurve(defaultBicepsCurlParams, 141);

    expect(curve).toHaveLength(141);

    const max = curve.reduce((a, b) =>
      b.muscleTorqueNm > a.muscleTorqueNm ? b : a,
    );

    expect(max.angleDeg).toBeCloseTo(90, 6);
  });
});
