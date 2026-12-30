import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { BicepsCurlScene } from './components/BicepsCurlScene';
import { TorqueChart } from './components/TorqueChart';
import { defaultBicepsCurlParams } from './physics/exercises/bicepsCurl';
import './App.css';

function App() {
  const [angleDeg, setAngleDeg] = useState(
    defaultBicepsCurlParams.elbowFlexionDeg,
  );
  const [dumbbellMassKg, setDumbbellMassKg] = useState(
    defaultBicepsCurlParams.dumbbellMassKg,
  );

  const params = useMemo(
    () => ({
      ...defaultBicepsCurlParams,
      elbowFlexionDeg: angleDeg,
      dumbbellMassKg,
    }),
    [angleDeg, dumbbellMassKg],
  );

  return (
    <div className="app">
      <header className="header">
        <h1>Biomecánica 3D — Curl de bíceps con mancuerna</h1>
        <p>Fase 1 · Motor 3D, par articular y visualización vectorial</p>
      </header>

      <main className="layout">
        <section className="viewport">
          <Canvas camera={{ position: [0.9, 1.5, 1.3], fov: 45 }}>
            <color attach="background" args={['#0b1020']} />
            <BicepsCurlScene params={params} />
            <OrbitControls target={[0, 1.2, 0.1]} />
          </Canvas>
        </section>

        <aside className="panel">
          <label>
            Ángulo de flexión del codo: <strong>{angleDeg.toFixed(0)}°</strong>
            <input
              type="range"
              min={0}
              max={140}
              step={1}
              value={angleDeg}
              onChange={(e) => setAngleDeg(Number(e.target.value))}
            />
          </label>

          <label>
            Masa de la mancuerna: <strong>{dumbbellMassKg.toFixed(1)} kg</strong>
            <input
              type="range"
              min={0}
              max={40}
              step={0.5}
              value={dumbbellMassKg}
              onChange={(e) => setDumbbellMassKg(Number(e.target.value))}
            />
          </label>

          <TorqueChart params={params} currentAngleDeg={angleDeg} />

          <p className="hint">
            Arrastra para orbitar y usa la rueda para zoom. Las flechas
            muestran las fuerzas aplicadas: rojo = mancuerna, naranja =
            antebrazo.
          </p>
        </aside>
      </main>
    </div>
  );
}

export default App;
