import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { LegExtensionScene } from '../components/LegExtensionScene';
import { LegExtensionChart } from '../components/LegExtensionChart';
import { ZoomController, type ViewCommand } from '../components/ZoomController';
import {
  computeLegExtensionCurve,
  computeLegExtensionState,
  defaultLegExtensionParams,
  type LegExtensionParams,
} from '../physics/legExtension';
import { downloadJsonReport, saveReport } from '../api/client';

const fmt = (n: number, digits = 1) =>
  n.toLocaleString('es-ES', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const INITIAL_CAMERA: [number, number, number] = [1.9, 1.5, 2.4];
const INITIAL_TARGET: [number, number, number] = [0, 0.7, 0.25];

export function LegExtensionView() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [phase, setPhase] = useState(0);
  const [cycleSec, setCycleSec] = useState(3.2);
  const [platesMassKg, setPlatesMassKg] = useState(defaultLegExtensionParams.platesMassKg);
  const [camAmplitudeM, setCamAmplitudeM] = useState(defaultLegExtensionParams.camAmplitudeM);
  const [showKinematics, setShowKinematics] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [viewCommand, setViewCommand] = useState<ViewCommand | null>(null);
  const [saveStatus, setSaveStatus] = useState<string>('');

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
  const d2sDt2 = isPlaying ? 0.5 * omegaPhase * omegaPhase * Math.cos(phase) : 0;

  const extensionDeg = 5 + s * 80;
  const omegaRadS = 80 * dsDt;
  const alphaRadS2 = 80 * d2sDt2;

  const params: LegExtensionParams = useMemo(
    () => ({
      ...defaultLegExtensionParams,
      platesMassKg,
      camAmplitudeM,
      extensionDeg,
      omegaRadS,
      alphaRadS2,
    }),
    [platesMassKg, camAmplitudeM, extensionDeg, omegaRadS, alphaRadS2],
  );

  const result = useMemo(() => computeLegExtensionState(params), [params]);

  const curve = useMemo(
    () =>
      computeLegExtensionCurve(
        { ...defaultLegExtensionParams, platesMassKg, camAmplitudeM },
        91,
      ),
    [platesMassKg, camAmplitudeM],
  );

  const handleManualS = (value: number) => {
    setIsPlaying(false);
    const clamped = Math.min(1, Math.max(0, value));
    setPhase(Math.acos(Math.min(1, Math.max(-1, 1 - 2 * clamped))));
  };

  const handleSaveReport = async () => {
    const payload = {
      exerciseId: 'leg-extension',
      params: {
        platesMassKg,
        camAmplitudeM,
        extensionDeg: result.extensionDeg,
        omegaRadS,
        alphaRadS2,
      },
      metrics: {
        effectiveResistanceKg: result.effectiveResistanceKg,
        padForceMagnitudeN: result.padForceMagnitudeN,
        muscleTorqueNm: result.muscleTorqueMagnitudeNm,
        kineticEnergyJ: result.kineticEnergyJ,
        deltaPotentialEnergyJ: result.deltaPotentialEnergyJ,
        userWorkJ: result.userWorkJ,
        powerW: result.powerW,
        camRadiusM: result.camRadiusM,
      },
      curve: curve.map((c) => ({
        extensionDeg: c.extensionDeg,
        effectiveResistanceKg: c.effectiveResistanceKg,
        camRadiusM: c.camRadiusM,
      })),
    };

    setSaveStatus('Guardando...');
    const saved = await saveReport(payload);
    if (saved) {
      setSaveStatus(`Informe guardado en backend (ID ${saved.id})`);
    } else {
      downloadJsonReport('informe-leg-extension.json', payload);
      setSaveStatus('Backend no disponible: descargado JSON local');
    }
  };

  return (
    <main className="layout">
      <section className="viewport viewport--pendulum">
        <div className="viewport-wrapper">
          <Canvas camera={{ position: INITIAL_CAMERA, fov: 42 }} dpr={[1, 2]}>
            <color attach="background" args={['#0b1020']} />
            <LegExtensionScene
              params={params}
              result={result}
              showLabels={showLabels}
              showKinematics={showKinematics}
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
          <label className="toggle-row">
            <input type="checkbox" checked={showKinematics} onChange={(e) => setShowKinematics(e.target.checked)} />
            v / a
          </label>
        </div>

        <button type="button" className="btn" onClick={handleSaveReport}>
          💾 Guardar informe
        </button>
        {saveStatus && <div className="hint">{saveStatus}</div>}

        <label>
          Recorrido manual: <strong>{fmt(s * 100, 0)}%</strong>
          <input type="range" min={0} max={1} step={0.005} value={s} onChange={(e) => handleManualS(Number(e.target.value))} />
        </label>

        <label>
          Duración del ciclo: <strong>{fmt(cycleSec, 1)} s</strong>
          <input type="range" min={2} max={7} step={0.2} value={cycleSec} onChange={(e) => setCycleSec(Number(e.target.value))} />
        </label>

        <label>
          Peso de placas: <strong>{fmt(platesMassKg, 0)} kg</strong>
          <input type="range" min={10} max={180} step={5} value={platesMassKg} onChange={(e) => setPlatesMassKg(Number(e.target.value))} />
        </label>

        <label>
          Perfil de leva (amplitud): <strong>{fmt(camAmplitudeM * 100, 1)} cm</strong>
          <input type="range" min={0} max={0.09} step={0.005} value={camAmplitudeM} onChange={(e) => setCamAmplitudeM(Number(e.target.value))} />
        </label>

        <LegExtensionChart curve={curve} currentExtDeg={result.extensionDeg} currentKg={result.effectiveResistanceKg} />

        <div className="stats-grid">
          <div className="stat-card">
            <span>Radio de leva actual</span>
            <strong>{fmt(result.camRadiusM, 3)} m</strong>
          </div>
          <div className="stat-card">
            <span>Peso equivalente rodillo</span>
            <strong>{fmt(result.effectiveResistanceKg, 1)} kg · {fmt(result.padForceMagnitudeN, 0)} N</strong>
          </div>
          <div className="stat-card">
            <span>Par resistencia leva</span>
            <strong>{fmt(result.camTorqueX, 1)} N·m</strong>
          </div>
          <div className="stat-card">
            <span>Par muscular cuádriceps</span>
            <strong>{fmt(result.muscleTorqueMagnitudeNm, 1)} N·m</strong>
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
            <span>Trabajo muscular (fuerzas vivas)</span>
            <strong>W = ΔK + ΔU = {fmt(result.userWorkJ, 1)} J</strong>
          </div>
          <div className="stat-card stat-card--wide">
            <span>Potencia instantánea</span>
            <strong>{fmt(result.powerW, 1)} W</strong>
          </div>
        </div>

        <div className="equation-box">
          <div><strong>Leva:</strong> r(φ) = r₀ + A·sin(π·φ/90°)</div>
          <div>τ<sub>leva</sub> = m<sub>placas</sub>·g·r(φ)</div>
          <div>F<sub>rodillo</sub> = τ<sub>leva</sub> / L<sub>rodillo</sub></div>
          <div>τ<sub>cuádriceps</sub> = I·α + τ<sub>leva</sub> + τ<sub>pierna</sub></div>
        </div>
      </aside>
    </main>
  );
}
