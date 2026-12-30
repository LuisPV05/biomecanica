import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PendulumMachineScene } from '../components/PendulumMachineScene';
import { PendulumResistanceChart } from '../components/PendulumResistanceChart';
import { ZoomController, type ViewCommand } from '../components/ZoomController';
import {
  computePendulumCurve,
  computePendulumPressState,
  defaultPendulumPressParams,
  type PendulumPressParams,
} from '../physics/pendulumPress';

const fmt = (n: number, digits = 1) =>
  n.toLocaleString('es-ES', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const INITIAL_CAMERA: [number, number, number] = [2.1, 1.65, 2.7];
const INITIAL_TARGET: [number, number, number] = [0, 0.65, 0.1];

export function PendulumPressView() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [phase, setPhase] = useState(0);
  const [cycleSec, setCycleSec] = useState(4);
  const [platesMassKg, setPlatesMassKg] = useState(
    defaultPendulumPressParams.platesMassKg,
  );
  const [extraFootMassKg, setExtraFootMassKg] = useState(
    defaultPendulumPressParams.extraFootMassKg,
  );
  const [showKinematics, setShowKinematics] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [viewCommand, setViewCommand] = useState<ViewCommand | null>(null);

  const sendViewCommand = (type: ViewCommand['type']) =>
    setViewCommand({ type, nonce: Date.now() });

  useEffect(() => {
    if (!isPlaying) return;

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const omegaPhase = (2 * Math.PI) / cycleSec;
      setPhase((p) => (p + omegaPhase * dt) % (2 * Math.PI));
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, cycleSec]);

  const s = 0.5 - 0.5 * Math.cos(phase);
  const omegaPhase = isPlaying ? (2 * Math.PI) / cycleSec : 0;
  const dsDt = isPlaying ? 0.5 * omegaPhase * Math.sin(phase) : 0;
  const d2sDt2 = isPlaying
    ? 0.5 * omegaPhase * omegaPhase * Math.cos(phase)
    : 0;

  const deltaTheta =
    defaultPendulumPressParams.thetaTopRad -
    defaultPendulumPressParams.thetaBottomRad;
  const thetaRad = defaultPendulumPressParams.thetaBottomRad + s * deltaTheta;
  const omegaRadS = deltaTheta * dsDt;
  const alphaRadS2 = deltaTheta * d2sDt2;

  const params: PendulumPressParams = useMemo(
    () => ({
      ...defaultPendulumPressParams,
      platesMassKg,
      extraFootMassKg,
      thetaRad,
      omegaRadS,
      alphaRadS2,
    }),
    [platesMassKg, extraFootMassKg, thetaRad, omegaRadS, alphaRadS2],
  );

  const result = useMemo(() => computePendulumPressState(params), [params]);

  const curve = useMemo(
    () =>
      computePendulumCurve(
        {
          ...defaultPendulumPressParams,
          platesMassKg,
          extraFootMassKg,
        },
        121,
      ),
    [platesMassKg, extraFootMassKg],
  );

  const handleManualS = (value: number) => {
    setIsPlaying(false);
    const clamped = Math.min(1, Math.max(0, value));
    setPhase(Math.acos(Math.min(1, Math.max(-1, 1 - 2 * clamped))));
  };

  const kgf = result.userForceMagnitudeN / params.gravity;

  return (
    <main className="layout">
      <section className="viewport viewport--pendulum">
        <div className="viewport-wrapper">
          <Canvas camera={{ position: INITIAL_CAMERA, fov: 42 }} dpr={[1, 2]}>
            <color attach="background" args={['#0b1020']} />
            <PendulumMachineScene
              params={params}
              result={result}
              showKinematics={showKinematics}
              showLabels={showLabels}
            />
            <ZoomController
              command={viewCommand}
              initialCamera={INITIAL_CAMERA}
              initialTarget={INITIAL_TARGET}
              minDistance={1.4}
              maxDistance={7}
            />
          </Canvas>

          <div className="viewport-tools">
            <button
              type="button"
              className="tool-btn"
              title="Acercar"
              onClick={() => sendViewCommand('in')}
            >
              +
            </button>
            <button
              type="button"
              className="tool-btn"
              title="Alejar"
              onClick={() => sendViewCommand('out')}
            >
              −
            </button>
            <button
              type="button"
              className="tool-btn tool-btn--wide"
              title="Restablecer cámara"
              onClick={() => sendViewCommand('reset')}
            >
              Reset
            </button>
          </div>
        </div>
      </section>

      <aside className="panel">
        <div className="controls-row">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setIsPlaying((p) => !p)}
          >
            {isPlaying ? '⏸ Pausar vídeo' : '▶ Reproducir'}
          </button>

          <label className="toggle-row">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
            />
            Etiquetas
          </label>

          <label className="toggle-row">
            <input
              type="checkbox"
              checked={showKinematics}
              onChange={(e) => setShowKinematics(e.target.checked)}
            />
            v / a
          </label>
        </div>

        <label>
          Recorrido manual: <strong>{fmt(s * 100, 0)}%</strong>
          <input
            type="range"
            min={0}
            max={1}
            step={0.005}
            value={s}
            onChange={(e) => handleManualS(Number(e.target.value))}
          />
        </label>

        <label>
          Duración del ciclo: <strong>{fmt(cycleSec, 1)} s</strong>
          <input
            type="range"
            min={2}
            max={8}
            step={0.5}
            value={cycleSec}
            onChange={(e) => setCycleSec(Number(e.target.value))}
          />
        </label>

        <label>
          Peso de placas: <strong>{fmt(platesMassKg, 0)} kg</strong>
          <input
            type="range"
            min={10}
            max={200}
            step={5}
            value={platesMassKg}
            onChange={(e) => setPlatesMassKg(Number(e.target.value))}
          />
        </label>

        <label>
          Masa móvil extra en el pedal:{' '}
          <strong>{fmt(extraFootMassKg, 0)} kg</strong>
          <input
            type="range"
            min={0}
            max={80}
            step={5}
            value={extraFootMassKg}
            onChange={(e) => setExtraFootMassKg(Number(e.target.value))}
          />
        </label>

        <PendulumResistanceChart
          curve={curve}
          currentS={s}
          currentEffectiveKg={result.effectiveResistanceKg}
        />

        <div className="stats-grid">
          <div className="stat-card">
            <span>Peso real placas</span>
            <strong>
              {fmt(platesMassKg, 0)} kg · {fmt(result.plateGravityN, 0)} N
            </strong>
          </div>
          <div className="stat-card">
            <span>Resistencia equivalente</span>
            <strong>
              {fmt(result.effectiveResistanceKg, 1)} kg eq. ·{' '}
              {fmt(result.effectiveResistanceN, 0)} N
            </strong>
          </div>
          <div className="stat-card">
            <span>Par gravitatorio</span>
            <strong>{fmt(Math.abs(result.gravityTorqueX), 1)} N·m</strong>
          </div>
          <div className="stat-card">
            <span>
              {result.userForceScalarN >= 0
                ? 'Empuje piernas'
                : 'Fuerza piernas (retorno)'}
            </span>
            <strong>
              {fmt(result.userForceMagnitudeN, 0)} N · {fmt(kgf, 1)} kgf
            </strong>
          </div>
          <div className="stat-card">
            <span>Brazo placas (z) / brazo pedal</span>
            <strong>
              {fmt(result.plateHorizontalArmM, 3)} m /{' '}
              {fmt(result.effectiveLeverArmM, 3)} m
            </strong>
          </div>
          <div className="stat-card">
            <span>ω / α</span>
            <strong>
              {fmt(omegaRadS, 2)} rad/s · {fmt(alphaRadS2, 2)} rad/s²
            </strong>
          </div>
          <div className="stat-card">
            <span>Energía cinética K</span>
            <strong>{fmt(result.kineticEnergyJ, 2)} J</strong>
          </div>
          <div className="stat-card">
            <span>ΔEnergía potencial ΔU</span>
            <strong>{fmt(result.deltaPotentialEnergyJ, 1)} J</strong>
          </div>
          <div className="stat-card stat-card--wide">
            <span>Trabajo piernas desde abajo (fuerzas vivas)</span>
            <strong>W = ΔK + ΔU = {fmt(result.userWorkJ, 1)} J</strong>
          </div>
          <div className="stat-card stat-card--wide">
            <span>Potencia instantánea P = τ·ω</span>
            <strong>{fmt(result.powerW, 1)} W</strong>
          </div>
        </div>

        <div className="equation-box">
          <div>
            <strong>Modelo:</strong> τ<sub>pierna</sub> = I·α − τ
            <sub>gravedad</sub>
          </div>
          <div>
            F<sub>empuje</sub> = τ<sub>pierna</sub> / d<sub>pedal</sub>
          </div>
          <div>
            Peso equivalente = |τ<sub>gravedad</sub>| / (g · d<sub>pedal</sub>)
          </div>
          <div>
            Teorema de las fuerzas vivas: W<sub>piernas</sub> = ΔK + ΔU
          </div>
          <div className="hint">
            Flechas: rojo = peso placas (N); naranja = empuje piernas (N / kgf);
            azul = resistencia equivalente (N / kg eq.). Longitud ∝ fuerza.
          </div>
        </div>
      </aside>
    </main>
  );
}
