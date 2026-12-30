import { useState } from 'react';
import { BicepsCurlView } from './views/BicepsCurlView';
import { PendulumPressView } from './views/PendulumPressView';
import './App.css';

type ExerciseId = 'pendulum' | 'biceps';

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
            <option value="pendulum">Prensa pendular (placas)</option>
            <option value="biceps">Curl de bíceps con mancuerna</option>
          </select>
        </label>
      </header>

      {exercise === 'pendulum' ? <PendulumPressView /> : <BicepsCurlView />}
    </div>
  );
}

export default App;
