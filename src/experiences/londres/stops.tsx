import { useMemo, type ReactNode } from 'react';
import { Atmosphere, Bus, Lamp, LightPoints, Pavement, Rain, RoadMarks, Row, Sky, WetGround, catenary } from './kit';
import {
  ArcadeRoof,
  BigBen,
  Eros,
  Fortnum,
  LightCurtains,
  LondonEye,
  PiccadillyCorner,
  Selfridges,
  Skyline,
  StPauls,
  TowerBridge,
  Trafalgar,
  angelLights,
} from './landmarks';
import { Bench, Bollards, Forest, PhoneBox, PostBox } from './props';
import type { FacadeStyle } from './textures';

export type Stop = {
  id: string;
  nombre: string;
  cuando: string;
  texto: string;
  /** Posición de la cámara y hacia dónde mira al llegar (radianes; 0 = calle adelante). */
  cam: [number, number, number];
  yaw: number;
  pitch: number;
  photo?: string;
  photoCap?: string;
  Scene: () => ReactNode;
};

const portland: FacadeStyle = { stone: '#a8987e', lit: 0.45, bays: 4, floorH: 3.4, ground: 4.4 };
const portlandWarm: FacadeStyle = { stone: '#b5a283', lit: 0.55, bays: 5, floorH: 3.3, ground: 4.4 };
const brick: FacadeStyle = { stone: '#5a3a2c', lit: 0.4, bays: 4, floorH: 3.1, ground: 4, brick: true };
const regency: FacadeStyle = { stone: '#bcae92', lit: 0.5, bays: 5, floorH: 3.6, ground: 5 };
const cream: FacadeStyle = { stone: '#cfc3ab', lit: 0.7, bays: 6, floorH: 2.6, ground: 4.2 };

/** Lluvia + ambiente nocturno de calle londinense. */
function Night({ fog = '#1d1620', density = 0.03, rain = 1, children }: { fog?: string; density?: number; rain?: number; children?: ReactNode }) {
  return (
    <Atmosphere fog={fog} density={density}>
      <Sky top="#05070f" mid="#1a1828" low="#5a3a3a" cloud="#b0705a" />
      {rain > 0 && <Rain amount={rain} />}
      {children}
    </Atmosphere>
  );
}

function lampsAlong(x: number, from: number, to: number, step: number, lightsEvery = 2): ReactNode[] {
  const out: ReactNode[] = [];
  let i = 0;
  for (let z = from; z > to; z -= step, i++) out.push(<Lamp key={`${x}${z}`} position={[x, 0, z]} light={i % lightsEvery === 0 && z > -40 && z < 30} />);
  return out;
}

/** Fila de edificios que cierra la escena por un lado, mirando hacia la cámara. */
function Backdrop({ z, half = 50, style, seed, hmin = 18, hmax = 24 }: { z: number; half?: number; style: FacadeStyle | FacadeStyle[]; seed: number; hmin?: number; hmax?: number }) {
  return (
    <group position={[0, 0, z]} rotation-y={Math.PI / 2}>
      <Row side={-1} x={0} from={half} to={-half} hmin={hmin} hmax={hmax} style={style} seed={seed} />
    </group>
  );
}

/* ─────────────── 1 · Fortnum & Mason ─────────────── */

function FortnumScene() {
  const garlands = useMemo(() => {
    const out: number[] = [];
    for (let z = 12; z > -20; z -= 5) catenary(out, -24, 24, z, 9, 1.4, 0.35);
    return out;
  }, []);
  return (
    <Night density={0.022}>
      <WetGround size={[160, 120]} center={[0, -4]} />
      <group position={[0, 0, -11]} rotation-y={Math.PI / 2}>
        <RoadMarks half={6} from={70} to={-70} />
        <Pavement x={-9} width={6} from={70} to={-70} />
        <Pavement x={9} width={6} from={70} to={-70} />
        <Bus lane={-2.6} speed={6.5} zMin={-70} zMax={70} start={-25} />
        <Bus lane={2.6} speed={-5} zMin={-70} zMax={70} start={20} />
        {[-30, -18, -6, 6, 18, 30].map((z) => (
          <Lamp key={z} position={[-6.6, 0, z]} light={Math.abs(z) < 10} />
        ))}
      </group>
      <Fortnum z={-24} />
      <PhoneBox position={[-5, 0.14, 19]} rotation={0.3} />
      <PostBox position={[3.5, 0.14, 18.5]} />
      <LightPoints points={garlands} size={0.1} intensity={2.8} />
      {/* la acera de enfrente: detrás de la cámara */}
      <Backdrop z={24} style={[portland, portlandWarm]} seed={5} half={60} />
      <Row side={-1} x={-26} from={22} to={-8} hmin={18} hmax={22} style={portland} seed={3} />
      <Row side={1} x={26} from={22} to={-8} hmin={18} hmax={22} style={portland} seed={4} />
    </Night>
  );
}

/* ─────────────── 2 · Burlington Arcade ─────────────── */

function BurlingtonScene() {
  return (
    <Atmosphere fog="#2a1d16" density={0.035} hemi={['#c8a880', '#3a2416']} hemiI={1.1} moon={false}>
      <Sky top="#120c08" mid="#1a120c" low="#2a1a10" cloud="#000000" clouds={0} />
      <WetGround size={[7, 130]} center={[0, -15]} color="#6a5a4c" strength={5} />
      <Row side={-1} x={-3.4} from={48} to={-62} hmin={6.3} hmax={6.5} style={cream} seed={21} minW={4} maxW={6} roofs={['flat']} shops={['#ffe6bc', '#fff2dc', '#ffd9a0']} />
      <Row side={1} x={3.4} from={48} to={-62} hmin={6.3} hmax={6.5} style={cream} seed={22} minW={4} maxW={6} roofs={['flat']} shops={['#ffe6bc', '#fff2dc', '#ffd9a0']} />
      <ArcadeRoof half={3.4} from={46} to={-60} y={6.4} />
      {/* la otra entrada, a la espalda */}
      <mesh position={[0, 3.3, 47]} rotation-y={Math.PI}>
        <planeGeometry args={[6.8, 6.6]} />
        <meshStandardMaterial color="#000" emissive="#ffd9a6" emissiveIntensity={2} toneMapped={false} />
      </mesh>
      {/* luz cálida y pareja a los dos lados, como la de los farolillos */}
      {[20, 8, -4, -16, -28].map((z) => (
        <pointLight key={z} position={[0, 5.2, z]} intensity={16} distance={16} decay={1.6} color="#ffcf8a" />
      ))}
    </Atmosphere>
  );
}

/* ─────────────── 3 · Oxford Street y Selfridges ─────────────── */

function OxfordScene() {
  return (
    <Night density={0.026}>
      <WetGround size={[30, 330]} center={[0, -80]} />
      <RoadMarks half={9.5} from={80} to={-200} />
      <Pavement x={-11.3} width={3.6} from={80} to={-200} />
      <Pavement x={11.3} width={3.6} from={80} to={-200} />
      <Row side={-1} x={-13} from={80} to={-160} hmin={20} hmax={28} style={[portland, brick, portlandWarm]} seed={31} />
      <Row side={1} x={13} from={80} to={-6} hmin={20} hmax={24} style={[portland, brick]} seed={32} />
      <Selfridges x={13} from={-6} to={-70} />
      <Row side={1} x={13} from={-70} to={-160} hmin={20} hmax={28} style={[portland, brick]} seed={33} />
      <LightCurtains half={13} from={70} to={-130} />
      <PhoneBox position={[-11.2, 0.14, -6]} rotation={Math.PI / 2} />
      <PostBox position={[10.6, 0.14, -2]} />
      <Bollards x={-9.9} from={30} to={-30} step={3} seed={3} />
      <Bus lane={-4.2} speed={-4.5} zMin={-140} zMax={70} start={-30} />
      <Bus lane={4.2} speed={5} zMin={-140} zMax={70} start={-80} />
      {lampsAlong(-9.8, 70, -120, 16)}
      {lampsAlong(9.8, 62, -120, 16)}
    </Night>
  );
}

/* ─────────────── 4 · Regent Street: los ángeles ─────────────── */

function RegentScene() {
  const angels = useMemo(() => {
    const p: number[] = [], c: number[] = [];
    for (const z of [42, 24, 6, -18, -36]) {
      const a = angelLights(0, 11.2, z, 1.0);
      p.push(...a.pts);
      c.push(...a.cols);
    }
    return { p, c };
  }, []);
  const angelsB = useMemo(() => {
    const p: number[] = [], c: number[] = [];
    for (const z of [-20, -40]) {
      const a = angelLights(0, 11.2, z, 1.0);
      p.push(...a.pts);
      c.push(...a.cols);
    }
    return { p, c };
  }, []);
  return (
    <Night density={0.022} fog="#1f1822">
      <WetGround size={[160, 340]} center={[0, -90]} />
      <RoadMarks half={8.6} from={70} to={-52} />
      <Pavement x={-10.3} width={3.4} from={70} to={-52} />
      <Pavement x={10.3} width={3.4} from={70} to={-52} />
      <Row side={-1} x={-12} from={70} to={-52} hmin={21} hmax={22.5} style={regency} seed={41} roofs={['mansard']} />
      <Row side={1} x={12} from={70} to={-52} hmin={21} hmax={22.5} style={regency} seed={42} roofs={['mansard']} />
      <PhoneBox position={[-10.6, 0.14, 8]} rotation={Math.PI / 2} />
      <PostBox position={[9.8, 0.14, 11]} />
      <LightPoints points={angels.p} colors={angels.c} size={0.075} intensity={3.4} twinkle={0.55} />
      <Bus lane={-3.8} speed={-4} zMin={-50} zMax={65} start={-20} />
      <Bus lane={3.8} speed={4.5} zMin={-50} zMax={65} start={30} />
      {lampsAlong(-8.8, 64, -50, 14)}
      {lampsAlong(8.8, 58, -50, 14)}
      {/* la curva: el segundo tramo gira a la derecha */}
      <group position={[0, 0, -52]} rotation-y={-0.42}>
        <RoadMarks half={8.6} from={2} to={-80} />
        <Pavement x={-10.3} width={3.4} from={6} to={-80} />
        <Pavement x={10.3} width={3.4} from={2} to={-80} />
        <Row side={-1} x={-12} from={8} to={-80} hmin={21} hmax={22.5} style={regency} seed={43} roofs={['mansard']} />
        <Row side={1} x={12} from={0} to={-80} hmin={21} hmax={22.5} style={regency} seed={44} roofs={['mansard']} />
        <LightPoints points={angelsB.p} colors={angelsB.c} size={0.075} intensity={3.4} twinkle={0.55} />
        {lampsAlong(-8.8, -4, -70, 14, 99)}
      </group>
    </Night>
  );
}

/* ─────────────── 6 · Piccadilly Circus ─────────────── */

function PiccadillyScene() {
  // calle principal a lo largo de z; la que cruza (Coventry St / Shaftesbury Ave) va a lo largo de x en z = −26
  return (
    <Night density={0.016} fog="#24182a">
      <WetGround size={[200, 200]} center={[0, -10]} />
      <RoadMarks half={9} from={70} to={-19} />
      <RoadMarks half={9} from={-33} to={-90} />
      <Pavement x={-11.3} width={3.6} from={70} to={-19} />
      <Pavement x={11.3} width={3.6} from={70} to={-19} />
      <group position={[0, 0, -26]} rotation-y={Math.PI / 2}>
        <RoadMarks half={7} from={90} to={-90} center={false} />
        <Bus lane={-2.6} speed={5.5} zMin={-90} zMax={90} start={-30} />
        <Bus lane={2.6} speed={-6} zMin={-90} zMax={90} start={25} />
        {/* fachadas de la calle que cruza, a los dos lados */}
        <Row side={-1} x={-9} from={90} to={17} hmin={20} hmax={24} style={[portland, portlandWarm]} seed={64} />
        <Row side={1} x={9} from={90} to={29} hmin={20} hmax={24} style={[portland, brick]} seed={65} />
        <Row side={-1} x={-9} from={-15} to={-90} hmin={20} hmax={24} style={[portland, portlandWarm]} seed={66} />
        <Row side={1} x={9} from={-15} to={-90} hmin={20} hmax={24} style={[portland, brick]} seed={67} />
      </group>
      <Row side={-1} x={-15} from={70} to={-17} hmin={20} hmax={24} style={[portland, portlandWarm]} seed={61} />
      <Row side={-1} x={-15} from={-35} to={-90} hmin={20} hmax={24} style={[portland, brick]} seed={62} />
      <Row side={1} x={15} from={70} to={-17} hmin={20} hmax={24} style={[portland, portlandWarm]} seed={63} />
      <Row side={1} x={15} from={-47} to={-90} hmin={22} hmax={26} style={[portland, brick]} seed={68} />
      {/* la esquina curva con la pantalla gigante y nuestras fotos */}
      <PiccadillyCorner center={[29, -47]} R={14} />
      <Eros position={[-1, 0, -12]} />
      <Bollards x={-9.8} from={4} to={-17} step={2.2} seed={6} />
      <PostBox position={[-11, 0.14, 2]} />
      <PhoneBox position={[-12.2, 0.14, -8]} rotation={Math.PI / 2} />
      {lampsAlong(-10, 60, -18, 12)}
      {lampsAlong(10, 54, -18, 12)}
    </Night>
  );
}

/* ─────────────── 7 · Trafalgar Square ─────────────── */

const TRAFALGAR_FOREST: [number, number, number, number][] = [
  [-80, -24, -64, 70],
  [24, 80, -64, 70],
  [-24, 24, 22, 70],
];

function TrafalgarScene() {
  return (
    <Night density={0.014} fog="#1c1826">
      <WetGround size={[54, 94]} center={[0, -21]} color="#4a4540" strength={3} />
      <Trafalgar />
      <Bench position={[-6, 0, 4]} rotation={0.2} />
      <Bench position={[6, 0, 4]} rotation={-0.2} />
      {/* alrededor de la plaza, bosque en vez de fachadas */}
      <Forest areas={TRAFALGAR_FOREST} spacing={4.4} seed={71} lit={0.14} />
      <WetGround size={[260, 260]} center={[0, 0]} y={-0.02} color="#1b1d17" strength={1} />
      {lampsAlong(-14, 40, -50, 12, 3)}
      {lampsAlong(14, 40, -50, 12, 3)}
    </Night>
  );
}

/* ─────────────── 8 · Westminster Bridge y Big Ben ─────────────── */

function WestminsterScene() {
  const lamps: ReactNode[] = [];
  for (let z = 70; z > -110; z -= 12)
    for (const s of [-1, 1]) lamps.push(<Lamp key={`${s}${z}`} position={[s * 8.6, 1.1, z]} triple light={Math.abs(z) < 20 && s > 0} height={4.2} />);
  return (
    <Atmosphere fog="#141a2c" density={0.008} hemi={['#6a7aa8', '#1a1420']} hemiI={0.9}>
      <Sky top="#070c22" mid="#1c2650" low="#6a4a6a" cloud="#8a6a8a" clouds={0.5} />
      <Rain amount={0.5} />
      <WetGround size={[18, 190]} center={[0, -20]} />
      <RoadMarks half={6} from={74} to={-110} />
      <Pavement x={-7.6} width={2.6} from={74} to={-110} />
      <Pavement x={7.6} width={2.6} from={74} to={-110} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 9, 0.6, -20]}>
          <boxGeometry args={[0.5, 1.2, 190]} />
          <meshStandardMaterial color="#2e4a3a" roughness={0.6} metalness={0.2} />
        </mesh>
      ))}
      {lamps}
      <WetGround size={[900, 900]} center={[0, -100]} y={-9} color="#0b0f16" strength={5} />
      <BigBen position={[30, -9, -100]} />
      <LondonEye position={[-80, -9, 30]} />
      <Skyline z={-330} seed={8} />
      {/* la orilla sur, a la espalda */}
      <group rotation-y={Math.PI}>
        <Skyline z={-180} seed={18} spread={400} count={20} />
      </group>
      <Bus lane={-3} speed={-4} zMin={-110} zMax={70} start={-40} />
      <Bus lane={3} speed={4} zMin={-110} zMax={70} start={20} />
    </Atmosphere>
  );
}

/* ─────────────── 9 · St Paul's ─────────────── */

function StPaulsScene() {
  return (
    <Night density={0.016} fog="#1a1824">
      <WetGround size={[40, 210]} center={[0, -20]} />
      <RoadMarks half={6.6} from={80} to={-62} />
      <Pavement x={-8.3} width={3.4} from={80} to={-62} />
      <Pavement x={8.3} width={3.4} from={80} to={-62} />
      <Row side={-1} x={-10} from={80} to={-58} hmin={15} hmax={20} style={[portland, brick, portlandWarm]} seed={91} />
      <Row side={1} x={10} from={80} to={-58} hmin={15} hmax={20} style={[portland, brick]} seed={92} />
      <StPauls z={-80} />
      <PhoneBox position={[-8, 0.14, -4]} rotation={Math.PI / 2} />
      <Bollards x={6.4} from={20} to={-40} step={3} seed={9} />
      <Bus lane={3} speed={-3} zMin={-62} zMax={70} start={-35} />
      {lampsAlong(-7, 70, -58, 13)}
      {lampsAlong(7, 64, -58, 13)}
    </Night>
  );
}

/* ─────────────── 10 · Tower Bridge ─────────────── */

function TowerScene() {
  const rail: ReactNode[] = [];
  for (const x of [-63, -45, -27, -9, 9, 27, 45, 63]) rail.push(<Lamp key={x} position={[x, 0, -0.5]} light={Math.abs(x) < 20} height={4.4} />);
  return (
    <Atmosphere fog="#2a2236" density={0.004} hemi={['#8a7aa8', '#2a1a20']} hemiI={1}>
      <Sky top="#0e1840" mid="#5a3a6a" low="#ff8a50" cloud="#ff9a7a" clouds={0.65} />
      <WetGround size={[200, 40]} center={[0, 19]} color="#4a4440" strength={3} />
      <mesh position={[0, 0.55, -0.6]}>
        <boxGeometry args={[200, 0.08, 0.08]} />
        <meshStandardMaterial color="#111" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.25, -0.6]}>
        <boxGeometry args={[200, 0.5, 0.3]} />
        <meshStandardMaterial color="#3a3430" roughness={0.8} />
      </mesh>
      {rail}
      <Bench position={[-4, 0, 2]} />
      <Bench position={[5, 0, 2]} />
      <WetGround size={[900, 600]} center={[0, -300]} y={-4} color="#0c1018" strength={6} />
      <group position={[0, -4, 0]}>
        <TowerBridge z={-130} />
      </group>
      <Skyline z={-320} seed={10} spread={500} />
      {/* edificios del paseo, a la espalda */}
      <Backdrop z={34} style={[brick, portland]} seed={101} half={80} hmin={14} hmax={22} />
    </Atmosphere>
  );
}

/* ─────────────── Paradas ─────────────── */

export const STOPS: Stop[] = [
  { id: 'fortnum', nombre: 'Fortnum & Mason', cuando: 'Viernes · Piccadilly', texto: 'Desde 1707 vendiendo té. En Navidad su fachada entera es un calendario de Adviento, como este.', cam: [0, 1.7, 15], yaw: 0, pitch: 0.2, Scene: FortnumScene },
  { id: 'burlington', nombre: 'Burlington Arcade', cuando: 'Viernes · bajo techo', texto: 'Una galería cubierta de 1819, con sus farolillos colgando. Aún la vigilan señores con sombrero de copa.', cam: [0, 1.7, 1], yaw: 0, pitch: 0.04, Scene: BurlingtonScene },
  { id: 'oxford', nombre: 'Oxford Street', cuando: 'Viernes · Selfridges', texto: 'Las columnas de Selfridges y cortinas de luz sobre toda la calle.', cam: [-2, 1.7, 2], yaw: 0.05, pitch: 0.1, Scene: OxfordScene },
  { id: 'regent', nombre: 'Regent Street', cuando: 'Viernes · los ángeles', texto: 'Los ángeles de luz sobre la calle curva. Aquí.', cam: [-1, 1.7, 14], yaw: 0.02, pitch: 0.2, photo: '/media/20-oxford-street.jpg', photoCap: '20 · 11 · 2026', Scene: RegentScene },
  { id: 'piccadilly', nombre: 'Piccadilly Circus', cuando: 'Viernes · fin de la ruta de luces', texto: 'Las pantallas gigantes y la estatua de Eros. Esta noche, en las pantallas, salimos nosotros.', cam: [-3, 1.7, 6], yaw: -0.42, pitch: 0.2, Scene: PiccadillyScene },
  { id: 'trafalgar', nombre: 'Trafalgar Square', cuando: 'Sábado · el árbol de Noruega', texto: 'La columna de Nelson, sus leones y el árbol que Noruega regala a Londres cada Navidad.', cam: [0, 1.7, 8], yaw: -0.12, pitch: 0.22, Scene: TrafalgarScene },
  { id: 'bigben', nombre: 'Big Ben', cuando: 'Sábado · Westminster Bridge', texto: 'El sábado cruzamos este puente. Gírate: a la espalda está el London Eye.', cam: [0, 1.7, 2], yaw: -0.28, pitch: 0.15, Scene: WestminsterScene },
  { id: 'stpauls', nombre: "St Paul's", cuando: 'Sábado · Ludgate Hill', texto: 'La cúpula de St Paul’s, al final de la calle. De camino hacia el río.', cam: [0, 1.7, 4], yaw: 0, pitch: 0.2, Scene: StPaulsScene },
  { id: 'tower', nombre: 'Tower Bridge', cuando: 'Sábado · la foto', texto: 'Y aquí, la foto. Ahora al atardecer, con las luces del puente encendiéndose.', cam: [0, 1.7, 8], yaw: 0, pitch: 0.1, photo: '/media/londres-1.jpg', photoCap: 'Tower Bridge', Scene: TowerScene },
];
