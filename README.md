# Biomecánica del Ejercicio — TFG (3D)

Simulador web 3D interactivo para visualizar biomecánica, cinemática y cinética
del ejercicio en peso libre, mancuernas, poleas y máquinas.

## Stack
- **Frontend:** React + TypeScript + Vite + Three.js + @react-three/fiber + @react-three/drei + D3.js
- **Backend:** FastAPI (Python)
- **Física:** motor 3D propio basado en vectores, pares y ejes articulares
- **Testing:** Vitest (física/frontend) + Pytest (backend)

## Estructura
- `frontend/` — app web 3D interactiva
- `backend/` — API de catálogo y persistencia
- `docs/` — memoria técnica y modelo biomecánico

## Estado
Fase 1 — Motor 3D + curl de bíceps con mancuerna.
