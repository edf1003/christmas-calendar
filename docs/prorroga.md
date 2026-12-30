# La prórroga: del 25 de diciembre al 1 de enero

Emma dijo «ojalá no se acabara nunca». Esto es la respuesta. Cada apartado es el guion de una pieza:
se construye contra él y se revisa contra él. Si algo no cumple su «Se da por bueno si…», no está terminado.

## Reglas comunes

- Mismo mundo que el resto: noche, granate, dorado, Fraunces y DM Sans. La prórroga añade **azul de medianoche** y **verde LED** (`--led`), que solo se usa en marcadores.
- No hay regalos físicos: recuerdos, mensajes y risas. Nada pide deberes ni caduca.
- Todos los textos están en `src/content/prorroga.ts`. No puede quedar ningún marcador pendiente: lo ve ella.
- Pensado para iPhone en vertical (390 × 844). Todo lo que se toca mide 44 px o más.
- Con «reducir movimiento» cada pieza enseña su final sin animar. Si el 3D falla, hay versión plana.
- El sonido es sintetizado, bajo, y solo suena después de un toque. Botón de silencio en el árbitro.

## 1 · El silbato

**Guion.** Al cerrar la puerta 24 y volver a la rejilla, pasa un segundo de calma. Entonces entra rodando un silbato dorado por abajo, frena, y pita dos veces solo: tiembla y salen ondas. Al lado: «La última puerta. Toca para pitar el final». No adelanta nada.
**Se da por bueno si** se ve sin hacer scroll, no tapa la puerta 24 y sigue ahí si recarga la página.

## 2 · El árbitro (3D, unos 30 s, se puede saltar)

Un único reloj (`guion.ts`) mueve cuerpo, cartel, cámara, sonido y subtítulos. Brazos y piernas por cinemática inversa: las manos tocan de verdad el cartel, el silbato y la oreja.

| s | Qué pasa |
| --- | --- |
| 0–1,6 | Negro. Los focos se encienden por torres, con su golpe |
| 1,4–4 | Entra corriendo por la izquierda y derrapa |
| 4,5–5,8 | Pita tres veces: el final |
| 6,1–8,1 | Cruza y abre los brazos: **se acaba el calendario** |
| 8,9–11,4 | Pitido en el pinganillo. Abre mucho los ojos y se toca la oreja |
| 11,4–13,6 | Dibuja la pantalla del VAR. La cámara entra en ella |
| VAR | Foto, vídeo a cámara lenta, tres preguntas y la decisión: no se acaba |
| 14–15,9 | Se saca de detrás de la espalda un cartel más grande que él y lo levanta |
| 16,3–20,4 | El LED parpadea y se enciende: **+8**. Confeti, flashes y baile |
| 20,9–22,8 | Pita, señala hacia abajo y la cámara cae hacia el calendario |

Hasta el +8 nada adelanta lo que viene: las vallas hablan solo de Adviento y cambian al encenderse el cartel.

**Se da por bueno si** se entiende sin sonido, el cartel se lee en un móvil y las manos nunca se separan del cartel.

## 3 · El calendario se alarga

Bajo la rejilla se abre «Tiempo añadido»: raya de cal que se dibuja, marcador LED que cuenta de +0 a +8, y una casilla por cada número. 16 celdas exactas: 4 × 4 en móvil, 8 × 2 en ordenador. Cada casilla lleva su minuto (+1…+8). La primera vez la página baja sola hasta ahí.

## 4 · Horario

- Puertas 1–24: hora de Madrid, como siempre.
- Puertas 25–1: **medianoche del móvil de ella**, esté donde esté. El iPhone cambia de hora al aterrizar; no hay que configurar ciudad.
- Una puerta ya abierta no se vuelve a cerrar aunque cambie de zona.
- Para probarlo: `?vista=rejilla&now=2026-12-31T14:00&zona=Australia/Sydney` (`now` es hora de Madrid).

## 5 · Los ocho días

1. **25 · Papá Noel, después del turno.** Los regalos ya están abiertos y él duerme en el sillón, con una bota fuera. Ella toca lo que se ha dejado (galletas, lista, bota, papeles) sin despertarlo. En el saco hay algo: se despierta, huye por la chimenea y se le cae la carta que Kike le escribió a él. **Se da por bueno si** respira, ronca y se ríe uno antes de leer nada, y la escena y el texto caben juntos en pantalla.
2. **26 · Tarjeta de embarque.** Se corta el resguardo arrastrando. Al romperse, un globo de puntos gira y un avión dibuja la ruta de Madrid a Australia, con escala en Pekín: aterriza, gira y vuelve a salir.
3. **27 · Allí y aquí.** Un planeta con Kike de pie en un lado y Emma en el otro. El sol gira de verdad con la hora. Mando para buscar la hora de llamarse y botón para ver quién está boca abajo.
4. **28 · La moviola.** Cinco jugadas del mes con sus fotos: rebobinado, cámara lenta y trazos de telestrator.
5. **29 · Comité de disciplina.** El árbitro saca tarjeta por cada falta. Se puede recurrir; el recurso no prospera.
6. **30 · La máquina de gancho.** Feria en 3D: arrastra el gancho, baja y saca koalas, canguros y cápsulas con mensaje. Las bolas tienen física de verdad. La primera se escapa a propósito; el resto, premio seguro.
7. **31 · Las campanadas.** Dos cuentas atrás y una Puerta del Sol de bolsillo. Baja la bola, suenan los cuartos y luego las doce: cada campanada deja caer una uva grande con su número y un aro que marca el tiempo. Al tocarla revienta, el deseo sale encima y la uva se coloca en su hora del reloj. Al final, la foto del beso y la parra con los doce deseos; las uvas que falten se pueden comer ahí. **Se da por bueno si** torre, uva y deseo se ven a la vez sin mover la página, y los doce deseos se leen de un vistazo.
8. **1 · El primer amanecer de 2027.** A pantalla completa, sobre la bahía de Sídney. Es medianoche y ella lanza tres cohetes: el año escrito, dos corazones y la traca. Después, 5.104 drones forman el ramo de lirios, que florece y se gira con el dedo (los sitios salen de `scripts/drones.mjs`). Del mar suben 32 luces, una por puerta, y seis farolillos con fotos. La carta se lee párrafo a párrafo mientras clarea, sale el sol por dentro del arco del puente y aparecen las fechas del año. Al preguntar si se acaba, las 32 luces dibujan un infinito. Después, la carta y las fechas se quedan en la puerta para releerlas. **Se da por bueno si** el amanecer lo provoca ella al leer, el texto se lee siempre bien sobre el cielo y se puede salir en cualquier momento.
