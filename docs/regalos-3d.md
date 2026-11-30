# Guía de diseño · Regalos 3D de cada día

Cada casilla del calendario se convierte, al abrirla por primera vez, en un regalo 3D
con **su misma forma y su mismo color**. El regalo despega de la casilla, flota al
centro, se sacude, se abre con una animación propia de ese día y una luz cálida
llena la pantalla justo antes de que suba la hoja con el contenido.

Esta guía fija las reglas para que los 24 regalos sean de la misma familia que el
regalo de bienvenida y para añadir animaciones nuevas sin romper la coherencia.

---

## 1. Principios

1. **El regalo *es* la casilla.** El primer fotograma del 3D coincide en tamaño y
   posición con la casilla pulsada (sin cortes ni saltos). El color del papel sale
   del color real de la casilla (`getComputedStyle(tile).backgroundColor`), aclarado
   para que el 3D lea bien de noche.
2. **Misma artesanía que el regalo de inicio.** Nada de cubos: aristas y esquinas
   redondeadas por barrido de perfil, cintas que siguen la silueta, lazo de satén con
   lazadas, nudo y colas con corte en V, interior hueco con forro.
3. **Una sola coreografía, cinco finales.** Todos los días comparten entrada
   (despegue + sacudida) y salida (destello + hoja). Lo que cambia es la apertura.
4. **Corto y saltable.** ~3,5 s en total. Tocar en cualquier punto salta al contenido.
   Solo se reproduce la **primera vez** que se abre una puerta; después la hoja sale
   directamente. Con «reducir movimiento» no se reproduce nunca.
5. **Pantalla completa.** El lienzo ocupa toda la pantalla (como la bienvenida), así
   que nada se recorta por márgenes.

---

## 2. Forma: de casilla a caja

| Casilla | Rejilla | Cuerpo (ancho × alto × fondo) | Lectura frontal |
|---|---|---|---|
| `s`  | 1×1 | 0,90 × 0,62 × 0,90 | cuadrada |
| `m`  | 2×1 | 1,70 × 0,62 × 0,90 | apaisada 2:1 |
| `l`  | 1×2 | 0,90 × 1,45 × 0,90 | alta 1:2 |
| `xl` | 2×2 | 1,70 × 1,25 × 1,30 | cuadrada grande |

La tapa (alto 0,17, 0,2 en `xl`) se suma al alto. El ancho frontal de la caja
(con el vuelo de la tapa) se escala para medir exactamente lo mismo que la casilla en
píxeles en el primer fotograma.

Geometría: `src/components/gift3d/parametric.ts` (`giftSpec(size)`,
`buildBoxGeometry(spec)`, `buildBowGeometry()`, `buildShellGeometry(spec)`).

---

## 3. Color y papel

- **Base:** color de la casilla, pasado a HSL con luminosidad mínima 0,30 y saturación
  ×1,35. Así el granate, ciruela o índigo de la casilla se reconoce en el papel.
- **Estampado por día** (`day % 5`): corazones · lunares · rayas diagonales ·
  estrellas · copos. Siempre en dorado (`#e7c477`) con algo de crema.
- **Cinta por día** (`day % 3`): oro `#d6ad57` · oro rosa `#e3a5ad` · marfil `#efe4d0`.
  Material de satén (sheen + clearcoat).
- **Etiqueta** con el número del día (Fraunces) apoyada en la tapa, delante del lazo:
  es el mismo número que se leía en la casilla.
- **Día 24:** papel con el degradado dorado de su casilla y cinta oro.

---

## 4. Coreografía (segundos)

| Tramo | Tiempo | Qué pasa |
|---|---|---|
| Despegue | 0 – 0,75 | De la casilla al centro, girando a 3/4 (se ve la tapa), con un pequeño arco hacia la cámara. El fondo se oscurece. |
| Sacudida | 0,75 – 1,40 | Flota, dos sacudidas con aplastamiento (como los tres toques del inicio). |
| Apertura | 1,40 – ~2,9 | Uno de los cinco estilos (abajo). |
| Revelado | según estilo | Chispas 3D, confeti 2D (`celebrate.ts`), luz cálida dentro de la caja. |
| Destello | revelado + 0,35–0,9 s (según estilo) | Un halo crema crece desde el centro y cubre la pantalla. |
| Salida | destello + 0,48 s (~3,5 s en total) | Se marca la puerta como abierta y sube la hoja con el contenido. |

### Estilos de apertura (`STYLE_BY_DAY`)

Se reparten para que dos días seguidos nunca repitan.

1. **`lid` · La tapa vuela.** Se aplasta, la tapa sale disparada girando hacia atrás,
   columna de chispas y confeti clásico.
2. **`spin` · Peonza.** El lazo se deshace girando, la tapa sube en espiral (dos
   vueltas) y las chispas suben en hélice.
3. **`tear` · Se rompe el envoltorio.** El regalo va envuelto en una capa de papel que
   se rasga en jirones irregulares (de arriba abajo) que salen volando y girando;
   debajo aparece una caja de cartón dorado cuya tapa salta.
4. **`pop` · Explota.** La caja se hincha temblando y revienta: todo el papel sale en
   pedazos, destello y gran confeti.
5. **`hearts` · Corazones.** La tapa se levanta sobre su bisagra y salen corazones 3D
   flotando, con lluvia de pétalos.

**Día 24:** `pop` + gran final de confeti (`grandFinale`).

---

## 5. Técnica

- **Mapeo casilla → 3D.** Cámara fija mirando al frente (fov 30, z = 6). Píxeles por
  unidad en el plano z = 0: `alto_px / (2·6·tan 15°)`. Con eso se convierten el centro
  y el ancho de la casilla a mundo y se calcula la escala inicial.
- **Jirones de papel.** Una «cáscara» redondeada (perfil cerrado barrido) con caras
  subdivididas. Cada triángulo se asigna a la semilla más cercana (60 semillas → 60
  jirones de bordes dentados). Por vértice: pivote, dirección, eje y ángulo de giro y
  retardo. El vuelo se hace en el *vertex shader* (`onBeforeCompile`) con un único
  uniforme `uT`, así que cuesta lo mismo que un mesh normal.
- **Chispas:** `gift3d/Sparks.ts` (el mismo pool aditivo del inicio).
- **Corazones:** `InstancedMesh` de un corazón extruido con bisel.
- **Confeti 2D:** `burst`, `hearts`, `bloom`, `grandFinale` de `lib/celebrate.ts`,
  lanzados desde el centro en el instante del revelado.
- **Sin sombras dinámicas** en los regalos del día (solo iluminación de estudio +
  Environment con Lightformers): el regalo flota, no hay suelo, y así va fluido en móvil.

---

## 6. Cómo añadir un estilo nuevo

1. Añade el nombre a `OpenStyle` en `src/components/DayGiftScene.tsx`.
2. En el `useFrame` del director, añade su rama con el tiempo local `s = t - OPEN_AT`.
   Usa `seg(s, a, b)` + easings (`inOutCubic`, `outBack`…) para cada tramo.
3. Llama una vez a `reveal()` en el momento en que «se ve el interior» (lanza el
   confeti, las chispas y programa el destello y la salida).
4. Si necesita piezas nuevas, constrúyelas en `useMemo` y ocúltalas en los demás
   estilos.
5. Inclúyelo en `STYLE_BY_DAY` sin dejar dos iguales seguidos.

### Reglas de movimiento

- Entradas con `outBack` (un pelín de rebote), salidas con `inCubic`.
- Nada debe quedar quieto del todo: flotación suave (±0,02) mientras se espera.
- La apertura no debe pasar de 1,6 s: el contenido es lo importante.
- Siempre algo de oro y crema, nunca blanco puro ni negro puro.
