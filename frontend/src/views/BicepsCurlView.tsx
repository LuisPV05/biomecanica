import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { BicepsCurlScene } from '../components/BicepsCurlScene';
import { TorqueChart } from '../components/TorqueChart';
import { ZoomController, type ViewCommand } from '../components/ZoomController';
import { SaveReportButton } from '../components/SaveReportButton';
import {
  computeBicepsCurlCurve,
  computeBicepsCurlTorque,
  defaultBicepsCurlParams,
} from '../physics/exercises/bicepsCurl';

const INITIAL_CAMERA: [number, number, number] = [0.9, 1.5, 1.3];
const INITIAL_TARGET: [number, number, number] = [0, 1.2, 0.1];

export function BicepsCurlView() {
  const [angleDeg, setAngleDeg] = useState(
    defaultBicepsCurlParams.elbowFlexionDeg,
  );
  const [dumbbellMassKg, setDumbbellMassKg] = useState(
    defaultBicepsCurlParams.dumbbellMassKg,
  );
  const [viewCommand, setViewCommand] = useState<ViewCommand | null>(null);

  const sendViewCommand = (type: ViewCommand['type']) =>
    setViewCommand({ type, nonce: Date.now() });

  const params = useMemo(
    () => ({
      ...defaultBicepsCurlParams,
      elbowFlexionDeg: angleDeg,
      dumbbellMassKg,
    }),
    [angleDeg, dumbbellMassKg],
  );

  const result = useMemo(() => computeBicepsCurlTorque(params), [params]);

  const curve = useMemo(() => computeBicepsCurlCurve(params, 141), [params]);

  const reportPayload = {
    exerciseId: 'biceps',
    params: { angleDeg, dumbbellMassKg },
    metrics: {
      muscleTorqueNm: result.muscleTorqueAlongAxis,
      externalTorqueNm: result.externalTorqueAlongAxis,
      effectiveMomentArmM: result.effectiveMomentArmM,
      momentOfInertiaKgM2: result.momentOfInertiaKgM2,
    },
    curve: curve.map((c) => ({
      angleDeg: c.angleDeg,
      muscleTorqueNm: c.muscleTorqueNm,
      momentArmM: c.momentArmM,
    })),
  };

  return (
    <main className="layout">
      <section className="viewport">
        <div className="viewport-wrapper">
          <Canvas camera={{ position: INITIAL_CAMERA, fov: 45 }}>
            <color attach="background" args={['#0b1020']} />
            <BicepsCurlScene params={params} />
            <ZoomController
              command={viewCommand}
              initialCamera={INITIAL_CAMERA}
              initialTarget={INITIAL_TARGET}
              minDistance={0.8}
              maxDistance={4}
            />
          </Canvas>

          <div className="viewport-tools">
            <button type="button" className="tool-btn" onClick={() => sendViewCommand('in')} title="Acercar">+</button>
            <button type="button" className="tool-btn" onClick={() => sendViewCommand('out')} title="Alejar">−</button>
            <button type="button" className="tool-btn tool-btn--wide" onClick={() => sendViewCommand('reset')} title="Restablecer">Reset</button>
          </div>
        </div>
      </section>

      <aside className="panel">
        <SaveReportButton payload={reportPayload} filename="informe-biceps.json" />

        <label>
          Ángulo de flexión del codo: <strong>{angleDeg.toFixed(0)}°</strong>
          <input type="range" min={0} max={140} step={1} value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} />
        </label>

        <label>
          Masa de la mancuerna: <strong>{dumbbellMassKg.toFixed(1)} kg</strong>
          <input type="range" min={0} max={40} step={0.5} value={dumbbellMassKg} onChange={(e) => setDumbbellMassKg(Number(e.target.value))} />
        </label>

        <TorqueChart params={params} currentAngleDeg={angleDeg} />

        <p className="hint">
          Arrastra para orbitar y usa la rueda o los botones + / − para zoom.
          Rojo = mancuerna, naranja = antebrazo.
        </p>
      </aside>
    </main>
  );
}
