# Modelo Biomecánico 3D — Simplificaciones y Supuestos

## Sistema de coordenadas
- x: lateral derecha
- y: vertical hacia arriba
- z: anterior / hacia el asiento de la prensa
- Gravedad: g = (0, -9.81, 0) m/s²

## Curl de bíceps con mancuerna
- Modelado en el plano sagital (y-z).
- Eje de flexión del codo: a = (-1, 0, 0).
- Segmentos rígidos, antebrazo + mancuerna.
- Par externo: τ = Σ (r_i × F_i); componente sobre eje: τ_axis = τ · a.
- Par muscular estimado: τ_músculo = -τ_ext,axis.

## Prensa pendular de placas
- Brazo móvil que gira alrededor de un pivote lateral (eje X).
- Pedal en el extremo del brazo (r_f), placas en una manivela cerca del pivote (r_p).
- Dirección de empuje del pedal: n_local perpendicular al brazo, rotada con el brazo.
- Ángulo de la máquina θ(t) alrededor de +X:
  - θ_bottom > 0 (posición abajo/flexión)
  - θ_top < 0 (posición arriba/extensión)
- Cinemática durante la reproducción:
  - s(t) = 0.5 - 0.5·cos(Ωt), Ω = 2π/T
  - θ(t) = θ_bottom + s(t)·(θ_top - θ_bottom)
  - ω = dθ/dt, α = d²θ/dt²
- Gravedad:
  - F_g,placas = (0, -m_p·g, 0)
  - τ_g,x = (r_p × F_g)_x + (r_f × F_extra)_x
  - El brazo horizontal de las placas es |r_p,z|; por eso el peso efectivo cambia con el recorrido.
- Dinámica:
  - I_total = I_brazo + m_p·|r_p|² + m_extra·|r_f|²
  - τ_pierna,x = I_total·α - τ_g,x
  - Empuje del pedal: F_empuje = τ_pierna,x / (r_f × n)_x
  - Resistencia equivalente estática: F_eq = |τ_g,x| / d_efectivo
  - Peso equivalente percibido: m_eq = F_eq / g
- Teorema de las fuerzas vivas:
  - K = 1/2·I_total·ω²
  - ΔU = m_p·g·Δy_p + m_extra·g·Δy_f
  - W_piernas = ΔK + ΔU (sin disipación)
  - P = τ_pierna,x · ω
- Simplificaciones:
  - Segmentos rígidos, pivote ideal sin fricción.
  - Masa del brazo representada como inercia equivalente; su peso se supone compensado.
  - Placas concentradas en su centro de masas en el cuerno/manivela.
  - Sin elasticidad de cable ni holguras; máquina de placas directa.
  - Activación muscular estimada con literatura EMG normalizada (sin EMG propio).
