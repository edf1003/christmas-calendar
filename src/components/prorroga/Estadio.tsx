import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Lienzo } from '../../experiences/camino/Lienzo';
import { rng } from '../../lib/seed';
import { Arbitro } from './Arbitro';
import { camara, pulso, T, tramo } from './guion';

type Reloj = MutableRefObject<number>;

function lienzo(w: number, h: number, pintar: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  pintar(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Luz de los focos en `t`: cada torre se enciende con un parpadeo. */
const encendido = (t: number, i: number) => {
  const s = t - T.focos[i];
  if (s < 0) return 0;
  return s < 0.22 ? (Math.sin(s * 90) > 0 ? 0.9 : 0.25) : 1;
};
/** Emoción de la grada, 0–1. */
const emocion = (t: number) =>
  Math.max(0.1, tramo(t, T.ocho, T.ocho + 0.2) * (1 - 0.6 * tramo(t, T.finBaile, T.fin)));

/** Césped a franjas con la línea de banda y el círculo central. */
function Cesped() {
  const tex = useMemo(
    () =>
      lienzo(1024, 1024, (g) => {
        for (let i = 0; i < 16; i++) {
          g.fillStyle = i % 2 ? '#2c7a4c' : '#236640';
          g.fillRect(i * 64, 0, 64, 1024);
        }
        const r = rng(24);
        for (let i = 0; i < 26000; i++) {
          g.fillStyle = r() > 0.5 ? 'rgba(160,230,150,0.10)' : 'rgba(4,30,20,0.16)';
          g.fillRect(r() * 1024, r() * 1024, 1.4, 3 + r() * 4);
        }
        g.strokeStyle = 'rgba(245,250,240,0.85)';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(0, 512);
        g.lineTo(1024, 512);
        g.stroke();
        g.beginPath();
        g.arc(512, 512, 92, 0, Math.PI * 2);
        g.stroke();
      }),
    [],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-z={-1.4} receiveShadow>
      <planeGeometry args={[36, 36]} />
      <meshStandardMaterial map={tex} roughness={0.95} />
    </mesh>
  );
}

const FILAS = 15;
const CENTRO = 5;

/** Público: cápsulas instanciadas que botan en el sombreador, según la emoción del momento. */
function Grada({ reloj }: { reloj: Reloj }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const uniforms = useMemo(() => ({ uT: { value: 0 }, uE: { value: 0 } }), []);
  const { pos, fase, col } = useMemo(() => {
    const r = rng(811);
    const pos: THREE.Matrix4[] = [];
    const fase: number[] = [];
    const col: THREE.Color[] = [];
    const paleta = ['#8d2f4a', '#e7c477', '#f2c4ce', '#3a3f78', '#f5ead8', '#5b3a72', '#c4566d', '#2f5a58'];
    for (let f = 0; f < FILAS; f++) {
      const radio = 15.5 + f * 1.05;
      const n = Math.floor(radio * 5.2);
      for (let i = 0; i < n; i++) {
        if (r() < 0.05) continue;
        const a = -Math.PI / 2 + ((i + (f % 2) * 0.5) / n - 0.5) * Math.PI * 1.12 + (r() - 0.5) * 0.008;
        const m = new THREE.Matrix4().makeRotationY(-a - Math.PI / 2);
        m.setPosition(Math.cos(a) * radio, 1.66 + f * 0.82, Math.sin(a) * radio + CENTRO);
        m.scale(new THREE.Vector3(1, 0.9 + r() * 0.25, 1));
        pos.push(m);
        fase.push(r() * 6.28);
        col.push(new THREE.Color(paleta[Math.floor(r() * paleta.length)]).multiplyScalar(0.62 + r() * 0.4));
      }
    }
    return { pos, fase, col };
  }, []);

  const [cuerpo, material] = useMemo(() => {
    // cuerpo con hombros y cabeza aparte; `aCara` distingue la piel de la ropa
    const marca = (q: THREE.BufferGeometry, v: number) => {
      q.setAttribute('aCara', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(v), 1));
      return q;
    };
    const g = mergeGeometries([
      marca(new THREE.CapsuleGeometry(0.21, 0.34, 3, 10).scale(1, 1, 0.75).translate(0, -0.1, 0), 0),
      marca(new THREE.SphereGeometry(0.155, 10, 8).translate(0, 0.42, 0), 1),
    ])!;
    g.setAttribute('aFase', new THREE.InstancedBufferAttribute(new Float32Array(fase), 1));
    const m = new THREE.MeshLambertMaterial();
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aFase;\nattribute float aCara;\nuniform float uT;\nuniform float uE;\nvarying float vCara;')
        .replace(
          '#include <begin_vertex>',
          `vec3 transformed = position;
           vCara = aCara;
           transformed.y += abs(sin(uT * (4.0 + aFase * 0.4) + aFase)) * uE * 0.42;
           transformed.x += sin(uT * 2.0 + aFase) * 0.04;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vCara;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.6, 0.46) * (0.7 + 0.3 * diffuseColor.r), vCara);');
    };
    return [g, m];
  }, [fase, uniforms]);

  useEffect(() => {
    const m = ref.current!;
    pos.forEach((p, i) => {
      m.setMatrixAt(i, p);
      m.setColorAt(i, col[i]);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    return () => {
      cuerpo.dispose();
      material.dispose();
    };
  }, [pos, col, cuerpo, material]);

  useFrame(() => {
    uniforms.uT.value = reloj.current;
    uniforms.uE.value = emocion(reloj.current);
  });

  return (
    <>
      <instancedMesh ref={ref} args={[cuerpo, material, pos.length]} frustumCulled={false} />
      {/* graderío */}
      {Array.from({ length: FILAS }, (_, f) => (
        <mesh key={f} position={[0, 0.72 + f * 0.82, CENTRO]}>
          <cylinderGeometry args={[15.05 + f * 1.05, 15.05 + f * 1.05, 0.84, 64, 1, true, Math.PI * 0.42, Math.PI * 1.16]} />
          <meshLambertMaterial color={f % 2 ? '#2a2348' : '#231d3e'} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </>
  );
}

/** Flashes de los móviles entre el público. */
function Flashes({ reloj }: { reloj: Reloj }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const geo = useMemo(() => {
    const r = rng(77);
    const p: number[] = [];
    const f: number[] = [];
    for (let i = 0; i < 260; i++) {
      const fila = r() * FILAS;
      const radio = 15 + fila * 1.05;
      const a = -Math.PI / 2 + (r() - 0.5) * Math.PI * 1.05;
      p.push(Math.cos(a) * radio, 2.1 + fila * 0.82, Math.sin(a) * radio + CENTRO);
      f.push(r());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aF', new THREE.Float32BufferAttribute(f, 1));
    return g;
  }, []);
  const uniforms = useMemo(() => ({ uT: { value: 0 }, uE: { value: 0 }, uP: { value: 1 } }), []);
  const dpr = useThree((s) => s.viewport.dpr);
  useFrame(() => {
    uniforms.uT.value = reloj.current;
    uniforms.uE.value = emocion(reloj.current);
    uniforms.uP.value = dpr;
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={`attribute float aF; uniform float uT; uniform float uE; uniform float uP; varying float vB;
          void main() {
            float c = fract(uT * (0.35 + aF * 0.5) + aF * 17.0);
            vB = step(aF, uE) * smoothstep(0.0, 0.02, c) * (1.0 - smoothstep(0.02, 0.12, c));
            vec4 m = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = 150.0 * uP * (0.4 + vB) / -m.z;
            gl_Position = projectionMatrix * m;
          }`}
        fragmentShader={`varying float vB;
          void main() {
            vec2 p = gl_PointCoord - 0.5;
            float d = length(p);
            float e = smoothstep(0.5, 0.0, d);
            float cruz = max(0.0, 1.0 - abs(p.x) * 26.0) * e + max(0.0, 1.0 - abs(p.y) * 26.0) * e;
            gl_FragColor = vec4(vec3(1.0, 0.97, 0.9) * 3.0, clamp((pow(max(e, 0.0), 5.0) + cruz * 0.7) * vB, 0.0, 1.0));
          }`}
      />
    </points>
  );
}

/** Lo que se lee en las vallas: antes del +8, nada que lo adelante. */
const VALLAS: [string, string][][] = [
  [['EMMA  ♥  KIKE', '#f2c4ce'], ['CALENDARIO DE ADVIENTO', '#e7c477'], ['24 PUERTAS', '#f5ead8'], ['FELIZ NAVIDAD', '#ff9db0']],
  [['TIEMPO AÑADIDO', '#8dffbb'], ['EMMA  ♥  KIKE', '#f2c4ce'], ['+8', '#8dffbb'], ['ESTO SIGUE', '#e7c477'], ['+8', '#8dffbb']],
];

/** Vallas de publicidad: una sola cinta que corre alrededor del campo y cambia con el +8. */
function Vallas({ reloj }: { reloj: Reloj }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const cintas = useMemo(
    () =>
      VALLAS.map((textos) => {
        const t = lienzo(2048, 96, (g) => {
          g.fillStyle = '#150d24';
          g.fillRect(0, 0, 2048, 96);
          g.textBaseline = 'middle';
          g.font = '700 48px "DM Sans", Arial, sans-serif';
          // el hueco se reparte para que la cinta dé la vuelta sin cortar ninguna palabra
          const hueco = (2048 - textos.reduce((n, [s]) => n + g.measureText(s).width, 0)) / textos.length;
          let x = hueco / 2;
          for (const [s, c] of textos) {
            g.fillStyle = c;
            g.fillText(s, x, 50);
            x += g.measureText(s).width + hueco;
          }
        });
        t.wrapS = THREE.RepeatWrapping;
        t.repeat.set(-2, 1);
        return t;
      }),
    [],
  );
  useEffect(() => () => cintas.forEach((t) => t.dispose()), [cintas]);
  useFrame(() => {
    const t = reloj.current;
    const m = mat.current!;
    m.map = cintas[t < T.ocho ? 0 : 1];
    m.map.offset.x = t * 0.025;
    // fogonazo al cambiar
    m.color.setScalar(1.15 + pulso(t, T.ocho - 0.05, 0.5) * 1.6);
  });
  return (
    <mesh position={[0, 0.5, CENTRO]}>
      <cylinderGeometry args={[14.2, 14.2, 1, 80, 1, true, Math.PI * 0.45, Math.PI * 1.1]} />
      <meshBasicMaterial ref={mat} map={cintas[0]} side={THREE.BackSide} />
    </mesh>
  );
}

const TORRES: [number, number, number][] = [
  [-7.2, 12.2, -11],
  [7.2, 12.2, -11],
  [-2.7, 12.8, -13],
  [2.7, 12.8, -13],
];

/** Torres de focos con su haz de luz. */
function Focos({ reloj }: { reloj: Reloj }) {
  const lamparas = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const haces = useRef<(THREE.ShaderMaterial | null)[]>([]);
  const tex = useMemo(
    () =>
      lienzo(256, 128, (g) => {
        g.fillStyle = '#0e0b1c';
        g.fillRect(0, 0, 256, 128);
        for (let y = 0; y < 3; y++)
          for (let x = 0; x < 6; x++) {
            const [cx, cy] = [x * 41 + 25, y * 40 + 24];
            const r = g.createRadialGradient(cx, cy, 1, cx, cy, 18);
            r.addColorStop(0, '#fff');
            r.addColorStop(0.65, '#fff6de');
            r.addColorStop(1, '#0e0b1c');
            g.fillStyle = r;
            g.beginPath();
            g.arc(cx, cy, 18, 0, 7);
            g.fill();
          }
      }),
    [],
  );
  const giros = useMemo(() => TORRES.map((p) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...p).sub(new THREE.Vector3(p[0] * 0.12, 0, 0.5)).normalize())), []);
  useEffect(() => () => tex.dispose(), [tex]);
  useFrame(() => {
    TORRES.forEach((_, i) => {
      const e = encendido(reloj.current, i);
      lamparas.current[i]?.color.setScalar(0.08 + e * 3);
      if (haces.current[i]) haces.current[i]!.uniforms.uI.value = e * 0.15;
    });
  });
  return (
    <>
      {TORRES.map((p, i) => (
        <group key={i}>
          <mesh position={p} rotation={[0.35, -p[0] * 0.04, 0]}>
            <planeGeometry args={[2.5, 1.2]} />
            <meshBasicMaterial ref={(m) => void (lamparas.current[i] = m)} map={tex} toneMapped={false} />
          </mesh>
          <group position={[p[0] * 0.12, 0, 0.5]} quaternion={giros[i]}>
            <mesh position-y={7.8}>
              <cylinderGeometry args={[0.7, 3.4, 15.6, 32, 1, true]} />
              <shaderMaterial
                ref={(m) => void (haces.current[i] = m)}
                uniforms={{ uI: { value: 0 } }}
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                vertexShader="varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ vU = uv; vec4 m = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }"
                fragmentShader="uniform float uI; varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ float b = pow(clamp(abs(dot(vN, vV)) / max(0.001, length(vN) * length(vV)), 0.001, 1.0), 2.2); gl_FragColor = vec4(vec3(1.0,0.94,0.82), clamp(uI * b * pow(clamp(vU.y, 0.001, 1.0), 1.6), 0.0, 1.0)); }"
              />
            </mesh>
          </group>
        </group>
      ))}
    </>
  );
}

/** Nieve fina que cruza los haces. */
function Nieve({ reloj }: { reloj: Reloj }) {
  const N = 220;
  const ref = useRef<THREE.Points>(null);
  const semilla = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: N }, () => [(r() - 0.5) * 9, r() * 7, (r() - 0.6) * 9, 0.35 + r() * 0.5, r() * 6]);
  }, []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return g;
  }, []);
  const tex = useMemo(
    () =>
      lienzo(32, 32, (g) => {
        const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        r.addColorStop(0, '#fff');
        r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 32, 32);
      }),
    [],
  );
  useFrame(() => {
    const p = geo.attributes.position as THREE.BufferAttribute;
    const t = reloj.current;
    semilla.forEach(([x, y, z, v, f], i) => p.setXYZ(i, x + Math.sin(t * 0.7 + f) * 0.3, (((y - t * v) % 7) + 7) % 7, z));
    p.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial map={tex} size={0.055} transparent depthWrite={false} opacity={0.8} />
    </points>
  );
}

function Direccion({ reloj, parado, onSuceso }: { reloj: Reloj; parado: MutableRefObject<boolean>; onSuceso: (t: number, antes: number) => void }) {
  const { camera, size, scene } = useThree();
  const amb = useRef<THREE.HemisphereLight>(null);
  const clave = useRef<THREE.DirectionalLight>(null);
  const contra = useRef<THREE.DirectionalLight>(null);
  const verde = useRef<THREE.PointLight>(null);
  const mira = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    scene.background = new THREE.Color('#0b0919');
    scene.fog = new THREE.Fog('#15102b', 15, 42);
  }, [scene]);

  useFrame((_, dt) => {
    const antes = reloj.current;
    if (!parado.current) reloj.current = Math.min(T.fin, antes + Math.min(dt, 0.1));
    const t = reloj.current;
    if (t !== antes) onSuceso(t, antes);
    // el cartel mide 1,36: que quepa a lo ancho y que quepa el cuerpo a lo alto
    const aspecto = size.width / size.height;
    const tan = Math.tan(THREE.MathUtils.degToRad(25));
    camara(t, Math.max(4.1, 1.12 / (tan * aspecto)), camera.position, mira);
    camera.lookAt(mira);
    const e = (encendido(t, 0) + encendido(t, 1) + encendido(t, 2) + encendido(t, 3)) / 4;
    amb.current!.intensity = 0.12 + e * 0.85;
    clave.current!.intensity = e * 2.5;
    contra.current!.intensity = e * 1.7;
    verde.current!.intensity = tramo(t, T.ocho, T.ocho + 0.3) * (2.2 + pulso(t, T.ocho, 0.6) * 5);
  });

  return (
    <>
      <hemisphereLight ref={amb} args={['#cdd2ff', '#2f5c46', 0]} />
      <directionalLight ref={clave} position={[-3.2, 6.5, 6]} color="#fff1d8" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.025} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={5} shadow-camera-bottom={-2} shadow-camera-far={22} />
      <directionalLight ref={contra} position={[4, 6, -7]} color="#a9b9ff" />
      <pointLight ref={verde} position={[0, 2.5, 1.1]} color="#7dffb0" distance={4} decay={1.6} />
    </>
  );
}

/** El estadio completo. `reloj` lo mueve la propia escena; `parado` lo congela durante el VAR. */
export default function Estadio({ reloj, parado, onSuceso, onListo }: { reloj: Reloj; parado: MutableRefObject<boolean>; onSuceso: (t: number, antes: number) => void; onListo: () => void }) {
  return (
    <Lienzo>
      {() => (
        <>
          <Direccion reloj={reloj} parado={parado} onSuceso={onSuceso} />
          <Focos reloj={reloj} />
          <Cesped />
          <Vallas reloj={reloj} />
          <Grada reloj={reloj} />
          <Flashes reloj={reloj} />
          <Nieve reloj={reloj} />
          <Arbitro reloj={reloj} />
          <Listo onListo={onListo} />
        </>
      )}
    </Lienzo>
  );
}

/** Avisa cuando ya se han pintado un par de fotogramas (sombreadores compilados). */
function Listo({ onListo }: { onListo: () => void }) {
  const n = useRef(0);
  useFrame(() => {
    if (++n.current === 3) onListo();
  });
  return null;
}
