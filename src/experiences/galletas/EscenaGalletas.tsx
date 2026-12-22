import { useFrame } from '@react-three/fiber';
import { useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { Lienzo } from '../camino/Lienzo';
import type { Galleta } from './adornos';
import { Burgos3D } from './Burgos3D';
import { Horno3D, LucesCocina, Mesa } from './Cocina3D';

export type Paso = 'decorar' | 'horno' | 'burgos';

/** Lo que tiene que verse entero en cada paso: centro, tamaño y desde dónde se mira. */
const planos: Record<Paso, { centro: [number, number, number]; w: number; h: number; dir: [number, number, number]; fov: number }> = {
  decorar: { centro: [0, 0.12, 0], w: 3, h: 3.5, dir: [0.05, 0.16, 1], fov: 34 },
  horno: { centro: [0, 0.4, 0.6], w: 5.1, h: 4.6, dir: [0.12, 0.1, 1], fov: 34 },
  burgos: { centro: [0.05, 2.45, 1.6], w: 4.9, h: 6.2, dir: [0.02, 0.09, 1], fov: 46 },
};

/** Encuadra la escena en el hueco que dejan los controles, sea cual sea la pantalla. */
function Camara({ paso, hueco }: { paso: Paso; hueco: RefObject<HTMLElement> }) {
  const lista = useRef<Paso | null>(null);
  const libre = useRef({ x: 0, y: 0, w: 1, h: 1 });

  useFrame(({ camera, size, clock }) => {
    const r = hueco.current?.getBoundingClientRect();
    const l = libre.current;
    if (r && r.width > 0 && r.height > 0) {
      const k = lista.current === paso ? 0.15 : 1;
      l.x += (r.left + r.width / 2 - l.x) * k;
      l.y += (r.top + r.height / 2 - l.y) * k;
      l.w += (r.width - l.w) * k;
      l.h += (r.height - l.h) * k;
      lista.current = paso;
    }
    const p = planos[paso];
    const cam = camera as THREE.PerspectiveCamera;
    const tan = Math.tan(THREE.MathUtils.degToRad(p.fov / 2));
    // unidades por píxel para que quepa a lo alto y a lo ancho
    const u = Math.max(p.h / l.h, p.w / l.w);
    const d = (u * size.height) / (2 * tan);
    const t = clock.elapsedTime * 0.3;
    const dir = new THREE.Vector3(p.dir[0] + Math.sin(t) * 0.035, p.dir[1] + Math.sin(t * 0.8) * 0.01, p.dir[2]).normalize();
    const centro = new THREE.Vector3(...p.centro);
    cam.position.copy(centro).addScaledVector(dir, d);
    cam.lookAt(centro);
    cam.fov = p.fov;
    cam.setViewOffset(size.width, size.height, size.width / 2 - l.x, size.height / 2 - l.y, size.width, size.height);
  }, -1);
  return null;
}

export function EscenaGalletas({ paso, hechas, quien, ms, hueco }: { paso: Paso; hechas: Galleta[]; quien: number; ms: number; hueco: RefObject<HTMLElement> }) {
  return (
    <Lienzo>
      {(sombras) => (
        <>
          <Camara paso={paso} hueco={hueco} />
          {paso === 'burgos' ? (
            <Burgos3D hechas={hechas} sombras={sombras} />
          ) : (
            <>
              <color attach="background" args={['#3a1a2a']} />
              <LucesCocina sombras={sombras} />
              {paso === 'decorar' ? <Mesa g={hechas[quien]} quien={quien} /> : <Horno3D hechas={hechas} ms={ms} />}
            </>
          )}
        </>
      )}
    </Lienzo>
  );
}
