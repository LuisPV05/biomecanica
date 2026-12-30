import { useState } from 'react';
import { BicepsCurlView } from './views/BicepsCurlView';
import { PendulumPressView } from './views/PendulumPressView';
import { LatPulldownView } from './views/LatPulldownView';
import { LegExtensionView } from './views/LegExtensionView';
import { ReportsView } from './views/ReportsView';
import { ComparatorView } from './views/ComparatorView';
import './App.css';

type ExerciseId = 'pendulum' | 'biceps' | 'pulldown' | 'legext';
type SectionId = 'simulator' | 'comparator' | 'reports';

function App() {
  const [section, setSection] = useState<SectionId>('simulator');
  const [exercise, setExercise] = useState<ExerciseId>('pendulum');

  return (
    <div className="app">
      <header className="header header--row">
        <div>
          <h1>Biomecánica 3D del Ejercicio — TFG</h1>
          <p>Motor 3D · cinemática, cinética, fuerzas vivas y resistencia variable</p>
        </div>

        <nav className="tabs">
          <button
            type="button"
            className={`tab-btn ${section === 'simulator' ? 'tab-btn--active' : ''}`}
            onClick={() => setSection('simulator')}
          >
            🏋️ Simulador
          </button>
          <button
            type="button"
            className={`tab-btn ${section === 'comparator' ? 'tab-btn--active' : ''}`}
            onClick={() => setSection('comparator')}
          >
            📊 Comparador
          </button>
          <button
            type="button"
            className={`tab-btn ${section === 'reports' ? 'tab-btn--active' : ''}`}
            onClick={() => setSection('reports')}
          >
            🗂 Informes
          </button>
        </nav>
      </header>

      {section === 'simulator' && (
        <>
          <div className="subheader">
            <label className="exercise-select">
              <span>Ejercicio de gimnasio</span>
              <select
                value={exercise}
                onChange={(e) => setExercise(e.target.value as ExerciseId)}
              >
                <option value="pendulum">Prensa pendular (máquina de placas)</option>
                <option value="biceps">Curl de bíceps con mancuerna (peso libre)</option>
                <option value="pulldown">Jalón al pecho en polea alta (polea)</option>
                <option value="legext">Extensión de cuádriceps en máquina (leva)</option>
              </select>
            </label>
          </div>

          {exercise === 'pendulum' && <PendulumPressView />}
          {exercise === 'biceps' && <BicepsCurlView />}
          {exercise === 'pulldown' && <LatPulldownView />}
          {exercise === 'legext' && <LegExtensionView />}
        </>
      )}

      {section === 'comparator' && <ComparatorView />}
      {section === 'reports' && <ReportsView />}
    </div>
  );
}

export default App;
