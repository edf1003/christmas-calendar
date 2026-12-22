# Contenido de Invernadero

Todos los textos están en `src/content/doors.ts` (puertas) y `src/content/experiencias.ts` (juegos). Esta guía es lo que te queda por preparar.

- Para revisarlo todo: `/sju6w4-gbkaf4-fn8ymp` (ruta secreta, en `config.ts`)
- Para ver qué falta: `npm run pendientes`
- Formato de texto: `**negrita**`, `*cursiva*`, `==resaltado en dorado==`, línea en blanco = párrafo nuevo.

## Calendario completo

| Día | Agenda | Puerta | Estado |
| --- | --- | --- | --- |
| Mar 1 | Libre | Carta de bienvenida, foto y primera semilla del jardín | Falta foto, su pie y programar el jardín |
| Mié 2 | Entreno con Audi 18:45 | Pregunta para después del entreno y vale por un abrazo | Listo |
| Jue 3 | Libre | Flor hecha con las letras de *Me encanta cómo te ríes* | Listo |
| Vie 4 | Libre | Wordle: MIMOS | Listo |
| Sáb 5 | Víspera | «Mañana volvemos a casa por un rato» y cuenta atrás | Falta la hora de salida |
| Dom 6 | Viaje a casa por la tarde | Baraja de 18 preguntas para el camino | Listo |
| Lun 7 | Burgos | Fotos de Londres: «Qué ganas de organizar nuestro próximo viaje… Andorra, eres la siguiente» | Faltan 5 fotos |
| Mar 8 | Burgos, último día | Carta antes de los exámenes, con *no te rindes* y *Me haces muy feliz* resaltadas | Falta foto (opcional) |
| Mié 9 | Estudio | Modo estudio: 25 minutos con una flor que crece, con pausa | Listo |
| Jue 10 | Víspera de examen | Carta de 10 líneas y vale por una pausa con llamada | Listo |
| Vie 11 | **Examen 10:00** | Ficha «Estudio de mercado»: ¿Aprueba Emma? Sí, 100 % | Listo |
| Sáb 12 | Descanso | Lista de Spotify para estudiar | Falta el enlace |
| Dom 13 | Repaso | Cuatro sobres «Ábrelo cuando…» | Listo |
| Lun 14 | **Examen 10:00** | Ficha «Oferta y demanda» de ánimos | Listo |
| Mar 15 | **Examen 10:00** | Ficha «Votación del jurado europeo»: 12 puntos para Emma | Listo |
| Mié 16 | **Examen 12:30** | Ficha «Tu DAFO de hoy» | Listo |
| Jue 17 | **Examen 13:00** | Ficha «Las cuatro P» | Listo |
| Vie 18 | **Exámenes 10:00 y 12:30** · luces de Torrejón | Un solo mensaje y luces en morse | Falta programar las luces |
| Sáb 19 | Recuperación | Día sin deberes, vale de sofá y pista de mañana | Falta la pista |
| Dom 20 | **Primer mes** | 31 flores y carta (Oxford Street, viendo las luces) | Falta la foto y programar las 31 flores |
| Lun 21 | **Último examen 10:00** | Ficha «Balance de diciembre»: 8 hechos, 0 pendientes | Listo |
| Mar 22 | Trabajas · viaje por la tarde | Paseo en 3D de Madrid a Burgos con un recuerdo y fotos por parada (`viaje.ts`) | Fotos y textos |
| Mié 23 | Víspera de Nochebuena | Decorar galletas de jengibre (`galletas.ts`) | Revisar mensaje |
| Jue 24 | **Gran final** | Derretir la nieve con el dedo, 24 flores, ramo, amanecer y carta (`jardin.ts`) | Revisar textos |

## Fotos

Van en `public/media/` con estos nombres exactos. JPG de unos 1200 px de ancho; en el iPhone pon Ajustes → Cámara → Formatos → **Más compatible** para que no salgan en `.heic`.

| Archivo | Para |
| --- | --- |
| `01-nosotros.jpg` | Día 1. Vuestra foto favorita. |
| `londres-1.jpg` … `londres-5.jpg` | Día 7. Fotos de Londres, mejor en vertical. Si quieres más o menos, añade o quita líneas en el día 7. |
| `08-burgos.jpg` | Día 8. Una del viaje; súbela la noche del 7. |
| `20-oxford-street.jpg` | Día 20. La foto de Oxford Street viendo las luces. |
| `24-nosotros.jpg` | Día 24. La mejor de diciembre. |

Si alguna no te convence, borra ese bloque `{ type: 'photo', … }` en `doors.ts`.

## Textos que faltan

1. **Día 1:** pie de la foto (`doors.ts`).
2. **Día 5:** hora de salida por la tarde (`experiencias.ts`, `cuentaAtras.objetivo`). Si no la pones, cuenta hasta las 16:00.
3. **Día 12:** enlace de Spotify. En Spotify, Compartir → Copiar enlace; de `https://open.spotify.com/playlist/ABC123?si=…` copia `playlist/ABC123`.
4. **Día 19:** pista del plan del día 20.

## Fechas límite

| Antes de… | Tener listo |
| --- | --- |
| **30 nov** | Foto del día 1, hora del día 5, Spotify y fotos de Londres. Mandarle el enlace. |
| **Noche del 7** | Foto `08-burgos.jpg`. |
| **18 dic** | Pista del día 19 y foto de Oxford Street. |
| **23 dic** | Foto del día 24. |

Cada puerta se abre a las 00:00, así que lo de cada día tiene que estar subido la noche anterior.
