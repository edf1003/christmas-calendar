# Invernadero

Un calendario de Adviento que florece: 24 puertas del 1 al 24 de diciembre de 2026. Cada puerta abierta añade una flor al jardín; el día 24 el jardín entero es un ramo.

Web estática (Vite + React 18 + TypeScript). Sin backend, sin cuentas, sin analítica.

## Desarrollo

```bash
npm install
npm run dev          # http://localhost:5173 (también accesible desde el móvil en la misma red)
npm run build        # comprueba tipos y genera dist/
npm run pendientes   # lista todos los textos [[ESCRIBIR: ...]] que faltan
```

## Vista previa

| URL | Qué hace |
| --- | --- |
| `/<ruta secreta>` | Las 24 puertas en lista, con todo su contenido |
| `/<ruta secreta>?vista=rejilla` | La rejilla como la ve Emma, todo abierto |
| `/<ruta secreta>?now=2026-12-18T19:00` | Simula esa fecha y hora de Madrid |

La ruta secreta está en `src/content/config.ts` (`previewPath`). Cualquier otra ruta muestra el calendario de Emma.

La vista previa muestra una banda dorada con el número de pendientes y un botón **Reiniciar** (vuelve a enseñar el sobre y olvida lo abierto). Guarda su estado aparte, así que no afecta a lo que se abra de verdad.

Para probar la prórroga (25 de diciembre – 1 de enero):

| URL | Qué hace |
| --- | --- |
| `?vista=rejilla` → **Reiniciar** | Empieza de cero: hay que abrir y cerrar la 24 para que salga el silbato |
| `?vista=rejilla&now=2026-12-31T14:00&zona=Australia/Sydney` | Como si su móvil estuviera en Sídney (`now` es hora de Madrid) |
| Lista de puertas → **Ver al árbitro** | Solo la animación |

## En producción

| Para | Enlace |
| --- | --- |
| Emma | https://24dias2026.vercel.app |
| Revisar todo (solo tú) | https://24dias2026.vercel.app/sju6w4-gbkaf4-fn8ymp |
| Ver como un día y hora concretos | https://24dias2026.vercel.app/sju6w4-gbkaf4-fn8ymp?now=2026-12-18T19:00 |

Cada push a `main` se publica solo en Vercel. Si el build falla, sigue online la versión anterior.

### Editar desde el móvil

1. En Safari, entra en github.com con la cuenta `edf1003` y abre el repo `christmas-calendar`.
2. Texto: abre `src/content/doors.ts` → lápiz (Edit) → cambia lo que quieras → **Commit changes**.
3. Fotos y audios: abre `public/media` → **Add file → Upload files** → elige de Fotos o Archivos → **Commit changes**. Comprueba que la foto acaba en `.jpg` (no `.heic`).
4. Espera 1–2 minutos y recarga el enlace de revisión.

## Dónde se edita cada cosa

| Archivo | Contenido |
| --- | --- |
| `src/content/config.ts` | Su nombre, el tuyo y tu número de WhatsApp |
| `src/content/doors.ts` | Las 24 puertas: orden de la rejilla, tamaño y bloques |
| `src/content/prorroga.ts` | La prórroga entera: árbitro, VAR y los 8 días (guion en `docs/prorroga.md`) |
| `src/content/types.ts` | Tipos de bloque disponibles |
| `public/media/` | Fotos y notas de voz (se referencian como `/media/archivo.jpg`) |
| `src/experiences/registry.ts` | Registro de experiencias interactivas (carga diferida) |

Tipos de bloque:

```ts
{ type: 'text', md: 'Párrafo con **negrita** y *cursiva*' }
{ type: 'photo', src: '/media/foto.jpg', caption: 'Pie' }
{ type: 'voice', src: '/media/voz.m4a', label: 'Título' }
{ type: 'embed', provider: 'spotify', id: 'playlist/XXXX' }   // o 'youtube' con el id del vídeo
{ type: 'voucher', id: 'unico', label: 'Vale por…', whatsappText: 'Canjeo el vale…' }
{ type: 'experience', name: 'flor-de-texto' }
```

Una puerta puede tener `phases`: el mismo día solo se ve la fase de la hora actual, y cuando el día ya ha pasado se ven todas (ejemplo: la puerta 18).

Los tamaños `s` (1×1), `m` (2×1), `l` (1×2) y `xl` (2×2) están elegidos para que la rejilla de 4 columnas quede sin huecos. Si cambias alguno, que el total de celdas siga siendo múltiplo de 4 y revísalo en la vista previa.

## Cómo funcionan las fechas

Las puertas 1–24 se abren cuando la fecha en Madrid es igual o posterior al N de diciembre. Las de la prórroga (25–31 y 1 de enero) se abren a medianoche **en la zona horaria del móvil**, y una vez abiertas no se vuelven a cerrar. Todo se calcula con el reloj del dispositivo. Lo abierto, el sobre y los vales canjeados se guardan en `localStorage` con el prefijo `invernadero:`.

## Hitos

- [x] **1.** Proyecto, fechas, vista previa, sobre, rejilla, hoja de puerta, tipos de bloque y las 24 puertas con contenido provisional
- [ ] **2.** Flor de texto y Jardín
- [ ] **3.** Resto de experiencias y piezas de examen
- [ ] **4.** Despliegue en Vercel y repaso en el móvil
