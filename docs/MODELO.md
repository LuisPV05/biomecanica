# Modelo Biomecánico 3D — Simplificaciones y Supuestos

## Sistema de coordenadas
- x: lateral derecha
- y: vertical hacia arriba
- z: anterior / adelante
- Curl de bíceps modelado en el plano sagital (y-z).
- Eje de flexión del codo: a = (-1, 0, 0), de modo que la flexión positiva
  corresponde a llevar el antebrazo hacia adelante/arriba.

## Supuestos v1
1. Segmentos rígidos con longitud antropométrica configurable.
2. Articulaciones ideales: pivotes sin fricción ni holgura.
3. Masa de cada segmento concentrada en su centro de masas.
4. Gravedad vectorial constante: g = (0, -9.81, 0) m/s².
5. Poleas ideales: tensión constante y dirección definida por la geometría.
6. Máquinas de resistencia variable: función de par/leva o perfil de resistencia.
7. Activación muscular estimada con curvas de literatura EMG normalizada
   (sin captura EMG propia).

## Cálculo
- Par externo sobre una articulación:
  τ = Σ (r_i × F_i)
- Componente sobre el eje articular:
  τ_axis = τ · a
- Par muscular estático necesario:
  τ_músculo = -τ_ext,axis
- Momento de palanca efectivo:
  d_eff = |τ_ext,axis| / Σ|F_vertical|
- Inercia del antebrazo + mancuerna:
  I = (1/3) m_fore L² + m_db L²
