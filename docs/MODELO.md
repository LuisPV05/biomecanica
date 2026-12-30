# Modelo Biomecánico — Simplificaciones y Supuestos

## Supuestos iniciales (v1)
1. Modelo 2D por cadena cinemática en el plano sagital (o frontal según ejercicio).
2. Segmentos rígidos con longitud antropométrica configurable.
3. Articulaciones ideales (sin fricción ni holgura), modeladas como pivotes.
4. Masa de segmentos concentrada en su centro de masas.
5. Gravedad constante g = 9.81 m/s².
6. Poleas ideales: tensión constante en el cable y dirección definida por el ángulo de la polea.
7. Máquinas de resistencia variable: modeladas mediante función de par/leva o perfil de resistencia.
8. Activación muscular: estimada mediante curvas de referencia de literatura EMG normalizada (sin captura EMG propia).

## Magnitudes calculadas
- Cinemática: ángulo articular θ(t), velocidad angular ω(t), aceleración angular α(t).
- Cinética: torque externo τ_ext = F_ext · d_perp, torque muscular estimado, fuerzas de reacción articular.
- Trabajo mecánico W = ∫ τ dθ, potencia P = τ · ω, energía mecánica.
