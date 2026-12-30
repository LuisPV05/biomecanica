import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { LatPulldownScene } from '../components/LatPulldownScene';
import { PulleyResistanceChart } from '../components/PulleyResistanceChart';
import { ZoomController, type ViewCommand } from '../components/ZoomController';
import { SaveReportButton } from '../components/SaveReportButton';
import {
  computeLatPulldownCurve,
  computeLatPulldownState,
  defaultLatPulldownParams,
  type LatPulldownParams,
} from '../physics/latPulldown';

const fmt = (n: number, digits = 1) =>
  n.toLocaleString('es-ES', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const INITIAL_CAMERA: [number, number, number] = [2.0, 1.75, 2.6];
const INITIAL_TARGET: [number, number, number] = [0, 1.15, 0.15];

export function LatPulldownView() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [phase, setPhase] = useState(0);
  const [cycleSec, setCycleSec] = useState(3.2);
  const [platesMassKg, setPlatesMassKg] = useState(
    defaultLatPulldownParams.platesMassKg,
  );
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

  const params: LatPulldownParams = useMemo(
    () => ({
      ...defaultLatPulldownParams,
      platesMassKg,
      s,
      dsDt,
      d2sDt2,
    }),
    [platesMassKg, s, dsDt, d2sDt2],
  );

  const result = useMemo(() => computeLatPulldownState(params), [params]);

  const curve = useMemo(
    () =>
      computeLatPulldownCurve(
        {
          ...defaultLatPulldownParams,
          platesMassKg,
        },
        121,
      ),
    [platesMassKg],
  );

  const handleManualS = (value: number) => {
    setIsPlaying(false);
    const clamped = Math.min(1, Math.max(0, value));
    setPhase(Math.acos(Math.min(1, Math.max(-1, 1 - 2 * clamped))));
  };

  return (
    <main className="layout">
      <section className="viewport viewport--pendulum">
        <div className="viewport-wrapper">
          <Canvas camera={{ position: INITIAL_CAMERA, fov: 42 }} dpr={[1, 2]}>
            <color attach="background" args={['#0b1020']} />
            <LatPulldownScene
              params={params}
              result={result}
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
            <button type="button" className="tool-btn" onClick={() => sendViewCommand('in')} title="Acercar">+</button>
            <button type="button" className="tool-btn" onClick={() => sendViewCommand('out')} title="Alejar">−</button>
            <button type="button" className="tool-btn tool-btn--wide" onClick={() => sendViewCommand('reset')} title="Restablecer">Reset</button>
          </div>
        </div>
      </section>

      <aside className="panel">
        <div className="controls-row">
          <button type="button" className="btn btn--primary" onClick={() => setIsPlaying((p) => !p)}>
            {isPlaying ? '⏸ Pausar vídeo' : '▶ Reproducir'}
          </button>
          <label className="toggle-row">
            <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} />
            Etiquetas
          </label>
        </div>

        <SaveReportButton
          payload={{
            exerciseId: 'pulldown',
            params: { platesMassKg, cycleSec, s },
            metrics: {
              tensionN: result.tensionN,
              tensionKg: result.tensionN / params.gravity,
              cableTravelM: result.cableTravelM,
              verticalComponentN: result.cableVerticalComponentN,
              kineticEnergyJ: result.kineticEnergyJ,
              deltaPotentialEnergyJ: result.deltaPotentialEnergyJ,
              userWorkJ: result.userWorkJ,
              powerW: result.powerW,
            },
            curve: curve.map((c) => ({
              s: c.s,
              tensionN: c.tensionN,
              verticalComponentN: c.verticalComponentN,
              effectiveKg: c.effectiveKg,
            })),
          }}
          filename="informe-pulldown.json"
        />

        <label>
          Recorrido manual: <strong>{fmt(s * 100, 0)}%</strong>
          <input type="range" min={0} max={1} step={0.005} value={s} onChange={(e) => handleManualS(Number(e.target.value))} />
        </label>

        <label>
          Duración del ciclo: <strong>{fmt(cycleSec, 1)} s</strong>
          <input type="range" min={2} max={6} step={0.2} value={cycleSec} onChange={(e) => setCycleSec(Number(e.target.value))} />
        </label>

        <label>
          Peso de placas: <strong>{fmt(platesMassKg, 0)} kg</strong>
          <input type="range" min={10} max={150} step={5} value={platesMassKg} onChange={(e) => setPlatesMassKg(Number(e.target.value))} />
        </label>

        <PulleyResistanceChart curve={curve} currentS={s} currentTensionKg={result.tensionN / params.gravity} />

        <div className="stats-grid">
          <div className="stat-card">
            <span>Tensión del cable (constante)</span>
            <strong>{fmt(result.tensionN, 0)} N · {fmt(result.tensionN / params.gravity, 1)} kgf</strong>
          </div>
          <div className="stat-card">
            <span>Componente vertical cable</span>
            <strong>{fmt(result.cableVerticalComponentN, 0)} N</strong>
          </div>
          <div className="stat-card">
            <span>Componente horizontal cable</span>
            <strong>{fmt(result.cableHorizontalComponentN, 0)} N</strong>
          </div>
          <div className="stat-card">
            <span>Recorrido del cable / placas</span>
            <strong>{fmt(result.cableTravelM, 3)} m</strong>
          </div>
          <div className="stat-card">
            <span>Velocidad placas</span>
            <strong>{fmt(result.plateVelocityMS, 2)} m/s</strong>
          </div>
          <div className="stat-card">
            <span>Energía cinética K</span>
            <strong>{fmt(result.kineticEnergyJ, 2)} J</strong>
          </div>
          <div className="stat-card">
            <span>ΔEnergía potencial ΔU</span>
            <strong>{fmt(result.deltaPotentialEnergyJ, 1)} J</strong>
          </div>
          <div className="stat-card">
            <span>Potencia P</span>
            <strong>{fmt(result.powerW, 1)} W</strong>
          </div>
          <div className="stat-card stat-card--wide">
            <span>Trabajo usuario (fuerzas vivas)</span>
            <strong>W = ΔK + ΔU = {fmt(result.userWorkJ, 1)} J</strong>
          </div>
        </div>

        <div className="equation-box">
          <div><strong>Polea ideal:</strong> T = (m<sub>placas</sub> + m<sub>carro</sub>)·g = constante</div>
          <div>F<sub>cable</sub> = T · u<sub>polea-barra</sub> (la dirección sí cambia con el ángulo)</div>
          <div>Trabajo placas: W = T · ΔL<sub>cable</sub> = ΔU + ΔK</div>
          <div className="hint">
            Verde discontinuo en la gráfica = tensión constante; azul = componente vertical (lo que notas como “peso” hacia abajo).
          </div>
        </div>
      </aside>
    </main>
  );
}
