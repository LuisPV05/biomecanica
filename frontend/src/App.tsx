import { useState } from 'react';
import { BicepsCurlView } from './views/BicepsCurlView';
import { PendulumPressView } from './views/PendulumPressView';
import { LatPulldownView } from './views/LatPulldownView';
import { LegExtensionView } from './views/LegExtensionView';
import './App.css';

type ExerciseId = 'pendulum' | 'biceps' | 'pulldown' | 'legext';

function App() {
  const [exercise, setExercise] = useState<ExerciseId>('pendulum');

  return (
    <div className="app">
      <header className="header header--row">
        <div>
          <h1>Biomecánica 3D del Ejercicio — TFG</h1>
          <p>Motor 3D · cinemática, cinética, fuerzas vivas y resistencia variable</p>
        </div>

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
      </header>

      {exercise === 'pendulum' && <PendulumPressView />}
      {exercise === 'biceps' && <BicepsCurlView />}
      {exercise === 'pulldown' && <LatPulldownView />}
      {exercise === 'legext' && <LegExtensionView />}
    </div>
  );
}

export default App;
