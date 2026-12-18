import { useMemo, type ReactNode } from 'react';
import { Atmosphere, Bus, Lamp, LightPoints, Pavement, People, Rain, RoadMarks, Row, Sky, WetGround, catenary } from './kit';
import {
  ArcadeRoof,
  BigBen,
  CarnabyArches,
  Eros,
  Fortnum,
  LibertyEnd,
  LightCurtains,
  LondonEye,
  PiccadillyScreens,
  Selfridges,
  Skyline,
  StPauls,
  TowerBridge,
  Trafalgar,
  angelPoints,
} from './landmarks';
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
  /** Lucecita escondida que hay que encontrar. */
  star: [number, number, number];
  photo?: string;
  photoCap?: string;
  Scene: () => ReactNode;
};

const portland: FacadeStyle = { stone: '#a8987e', lit: 0.45, bays: 4, floorH: 3.4, ground: 4.4 };
const portlandWarm: FacadeStyle = { stone: '#b5a283', lit: 0.55, bays: 5, floorH: 3.3, ground: 4.4 };
const brick: FacadeStyle = { stone: '#5a3a2c', lit: 0.4, bays: 4, floorH: 3.1, ground: 4, brick: true };
const regency: FacadeStyle = { stone: '#bcae92', lit: 0.5, bays: 5, floorH: 3.6, ground: 5 };
const cream: FacadeStyle = { stone: '#cfc3ab', lit: 0.7, bays: 6, floorH: 2.6, ground: 4.2 };
const painted = (stone: string): FacadeStyle => ({ stone, lit: 0.5, bays: 4, floorH: 3, ground: 4 });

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
  for (let z = from; z > to; z -= step, i++) out.push(<Lamp key={`${x}${z}`} position={[x, 0, z]} light={i % lightsEvery === 0 && z > -40} />);
  return out;
}

/* ─────────────── 1 · Fortnum & Mason ─────────────── */

function FortnumScene() {
  const garlands = useMemo(() => {
    const out: number[] = [];
    for (let z = -2; z > -20; z -= 5) catenary(out, -24, 24, z, 9, 1.4, 0.35);
    return out;
  }, []);
  return (
    <Night density={0.022}>
      <WetGround size={[140, 90]} center={[0, -18]} />
      <group position={[0, 0, -11]} rotation-y={Math.PI / 2}>
        <RoadMarks half={6} from={60} to={-60} />
        <Pavement x={-8.5} width={5} from={60} to={-60} />
        <Pavement x={9} width={6} from={60} to={-60} />
        <Bus lane={-2.6} speed={6.5} zMin={-60} zMax={60} start={-25} />
        <Bus lane={2.6} speed={-5} zMin={-60} zMax={60} start={20} />
        <People lanes={[[-10.5, -7], [7, 11]]} count={14} zMin={-30} zMax={30} seed={11} />
        {[-18, -6, 6, 18].map((z) => (
          <Lamp key={z} position={[-6.6, 0, z]} light={Math.abs(z) < 10} />
        ))}
      </group>
      <Fortnum z={-24} />
      <LightPoints points={garlands} size={0.1} intensity={2.8} />
      {/* edificios a los lados, detrás de la cámara al girar */}
      <Row side={-1} x={-22} from={20} to={-6} hmin={18} hmax={22} style={portland} seed={3} />
      <Row side={1} x={22} from={20} to={-6} hmin={18} hmax={22} style={portland} seed={4} />
    </Night>
  );
}

/* ─────────────── 2 · Burlington Arcade ─────────────── */

function BurlingtonScene() {
  return (
    <Atmosphere fog="#2a1d16" density={0.035} hemi={['#c8a880', '#3a2416']} hemiI={0.5}>
      <Sky top="#120c08" mid="#1a120c" low="#2a1a10" cloud="#000000" clouds={0} />
      <WetGround size={[7, 80]} center={[0, -30]} color="#5a4a3c" strength={4} />
      <Row side={-1} x={-3.4} from={3} to={-62} hmin={6.3} hmax={6.5} style={cream} seed={21} minW={4} maxW={6} roofs={['flat']} shops={['#ffe6bc', '#fff2dc', '#ffd9a0']} />
      <Row side={1} x={3.4} from={3} to={-62} hmin={6.3} hmax={6.5} style={cream} seed={22} minW={4} maxW={6} roofs={['flat']} shops={['#ffe6bc', '#fff2dc', '#ffd9a0']} />
      <ArcadeRoof half={3.4} from={2} to={-60} y={6.4} />
      <People lanes={[[-2.4, 2.4]]} count={11} zMin={-50} zMax={-5} seed={2} />
      <pointLight position={[0, 5, -4]} intensity={18} distance={14} color="#ffcf8a" />
      <pointLight position={[0, 5, -16]} intensity={18} distance={14} color="#ffcf8a" />
    </Atmosphere>
  );
}

/* ─────────────── 3 · Oxford Street y Selfridges ─────────────── */

function OxfordScene() {
  return (
    <Night density={0.026}>
      <WetGround size={[30, 240]} center={[0, -100]} />
      <RoadMarks half={9.5} from={4} to={-200} />
      <Pavement x={-11.3} width={3.6} from={4} to={-200} />
      <Pavement x={11.3} width={3.6} from={4} to={-200} />
      <Row side={-1} x={-13} from={4} to={-160} hmin={20} hmax={28} style={[portland, brick, portlandWarm]} seed={31} />
      <Row side={1} x={13} from={4} to={-6} hmin={20} hmax={24} style={portland} seed={32} />
      <Selfridges x={13} from={-6} to={-70} />
      <Row side={1} x={13} from={-70} to={-160} hmin={20} hmax={28} style={[portland, brick]} seed={33} />
      <LightCurtains half={13} from={-4} to={-130} />
      <Bus lane={-4.2} speed={-4.5} zMin={-140} zMax={-8} start={-30} />
      <Bus lane={4.2} speed={5} zMin={-140} zMax={-6} start={-80} />
      <Bus lane={-4.2} speed={-4} zMin={-140} zMax={-8} start={-95} />
      <People lanes={[[-12.6, -10], [10, 12.6]]} count={22} zMin={-60} zMax={-3} seed={3} />
      {lampsAlong(-9.8, -4, -120, 16)}
      {lampsAlong(9.8, -12, -120, 16)}
    </Night>
  );
}

/* ─────────────── 4 · Regent Street: los ángeles ─────────────── */

function RegentScene() {
  const angels = useMemo(() => {
    const a: number[] = [];
    for (const z of [-18, -36, -54]) angelPoints(a, 0, 11.5, z, 0, 1.05, 0.17);
    return a;
  }, []);
  const angelsB = useMemo(() => {
    const a: number[] = [];
    for (const z of [-20, -40]) angelPoints(a, 0, 11.5, z, 0, 1.05, 0.17);
    return a;
  }, []);
  return (
    <Night density={0.022} fog="#1f1822">
      <WetGround size={[160, 300]} center={[0, -100]} />
      {/* primer tramo recto */}
      <RoadMarks half={8.6} from={4} to={-52} />
      <Pavement x={-10.3} width={3.4} from={4} to={-52} />
      <Pavement x={10.3} width={3.4} from={4} to={-52} />
      <Row side={-1} x={-12} from={4} to={-52} hmin={21} hmax={22.5} style={regency} seed={41} roofs={['mansard']} />
      <Row side={1} x={12} from={4} to={-52} hmin={21} hmax={22.5} style={regency} seed={42} roofs={['mansard']} />
      <LightPoints points={angels} size={0.085} intensity={3.6} color="#fff3dc" twinkle={0.4} />
      <Bus lane={-3.8} speed={-4} zMin={-50} zMax={-6} start={-20} />
      <People lanes={[[-11.6, -9], [9, 11.6]]} count={18} zMin={-50} zMax={-3} seed={4} />
      {lampsAlong(-8.8, -6, -50, 14)}
      {lampsAlong(8.8, -12, -50, 14)}
      {/* la curva: el segundo tramo gira a la derecha */}
      <group position={[0, 0, -52]} rotation-y={-0.42}>
        <RoadMarks half={8.6} from={2} to={-80} />
        <Pavement x={-10.3} width={3.4} from={6} to={-80} />
        <Pavement x={10.3} width={3.4} from={2} to={-80} />
        <Row side={-1} x={-12} from={8} to={-80} hmin={21} hmax={22.5} style={regency} seed={43} roofs={['mansard']} />
        <Row side={1} x={12} from={0} to={-80} hmin={21} hmax={22.5} style={regency} seed={44} roofs={['mansard']} />
        <LightPoints points={angelsB} size={0.085} intensity={3.6} color="#fff3dc" twinkle={0.4} />
        <Bus lane={3.8} speed={4.5} zMin={-80} zMax={0} start={-40} />
        {lampsAlong(-8.8, -4, -70, 14, 99)}
      </group>
    </Night>
  );
}

/* ─────────────── 5 · Carnaby Street y Liberty ─────────────── */

function CarnabyScene() {
  return (
    <Night density={0.03} fog="#22182a">
      <WetGround size={[10, 70]} center={[0, -24]} color="#25222a" strength={3} />
      <Row side={-1} x={-5} from={4} to={-44} hmin={11} hmax={15} style={[painted('#7a3b3b'), painted('#3f5a6b'), painted('#6b5a2e'), brick, painted('#4d3b63')]} seed={51} minW={5} maxW={9} shops={['#ffd7a8', '#d8f0ff', '#ffc4d8', '#fff0d6']} />
      <Row side={1} x={5} from={4} to={-44} hmin={11} hmax={15} style={[painted('#2f5c4c'), painted('#7a5a3a'), brick, painted('#5a3a5a')]} seed={52} minW={5} maxW={9} shops={['#ffd7a8', '#d8f0ff', '#ffc4d8', '#fff0d6']} />
      <CarnabyArches half={5} from={-3} to={-42} />
      <LibertyEnd z={-48} />
      <People lanes={[[-4, 4]]} count={20} zMin={-42} zMax={-3} seed={5} />
      <pointLight position={[0, 6, -8]} intensity={25} distance={18} color="#ff9ab8" />
      <pointLight position={[0, 6, -24]} intensity={25} distance={18} color="#9ad8ff" />
    </Night>
  );
}

/* ─────────────── 6 · Piccadilly Circus ─────────────── */

function PiccadillyScene() {
  return (
    <Night density={0.02} fog="#24182a">
      <WetGround size={[160, 160]} center={[0, -30]} />
      <RoadMarks half={9} from={6} to={-60} />
      <group position={[0, 0, -26]} rotation-y={Math.PI / 2}>
        <RoadMarks half={7} from={60} to={-60} center={false} />
        <Bus lane={-2.6} speed={5.5} zMin={-60} zMax={60} start={-30} />
        <Bus lane={2.6} speed={-6} zMin={-60} zMax={60} start={25} />
      </group>
      <Row side={-1} x={-15} from={6} to={-20} hmin={20} hmax={24} style={[portland, portlandWarm]} seed={61} />
      <Row side={-1} x={-15} from={-34} to={-80} hmin={20} hmax={24} style={[portland, brick]} seed={62} />
      <Row side={1} x={15} from={6} to={-12} hmin={20} hmax={24} style={portland} seed={63} />
      <PiccadillyScreens />
      <Eros position={[-4, 0, -14]} />
      <People lanes={[[-13, -9], [-7, -1], [9, 13]]} count={26} zMin={-40} zMax={2} seed={6} />
      {lampsAlong(-10, 0, -40, 12)}
    </Night>
  );
}

/* ─────────────── 7 · Trafalgar Square ─────────────── */

function TrafalgarScene() {
  return (
    <Night density={0.014} fog="#1c1826">
      <WetGround size={[200, 200]} center={[0, -40]} color="#34302c" strength={2.6} />
      <Trafalgar />
      <Row side={-1} x={-42} from={10} to={-60} hmin={20} hmax={26} style={[portland, portlandWarm]} seed={71} />
      <Row side={1} x={42} from={10} to={-60} hmin={20} hmax={26} style={[portland, portlandWarm]} seed={72} />
      <People lanes={[[-20, 20]]} count={24} zMin={-40} zMax={2} seed={7} />
      {lampsAlong(-14, 4, -50, 12, 3)}
      {lampsAlong(14, 4, -50, 12, 3)}
    </Night>
  );
}

/* ─────────────── 8 · Westminster Bridge y Big Ben ─────────────── */

function WestminsterScene() {
  const lamps: ReactNode[] = [];
  for (let z = 4, i = 0; z > -110; z -= 12, i++)
    for (const s of [-1, 1]) lamps.push(<Lamp key={`${s}${z}`} position={[s * 8.6, 1.1, z]} triple light={i < 3 && s > 0} height={4.2} />);
  return (
    <Atmosphere fog="#141a2c" density={0.008} hemi={['#6a7aa8', '#1a1420']} hemiI={0.5}>
      <Sky top="#070c22" mid="#1c2650" low="#6a4a6a" cloud="#8a6a8a" clouds={0.5} />
      <Rain amount={0.5} />
      {/* tablero del puente */}
      <WetGround size={[18, 130]} center={[0, -50]} />
      <RoadMarks half={6} from={4} to={-110} />
      <Pavement x={-7.6} width={2.6} from={4} to={-110} />
      <Pavement x={7.6} width={2.6} from={4} to={-110} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 9, 0.6, -50]}>
          <boxGeometry args={[0.5, 1.2, 130]} />
          <meshStandardMaterial color="#2e4a3a" roughness={0.6} metalness={0.2} />
        </mesh>
      ))}
      {lamps}
      {/* el río */}
      <WetGround size={[900, 600]} center={[0, -150]} y={-9} color="#0b0f16" strength={5} />
      <BigBen position={[30, -9, -100]} />
      <LondonEye position={[-80, -9, 30]} />
      <Skyline z={-330} seed={8} />
      <Bus lane={-3} speed={-4} zMin={-110} zMax={-8} start={-40} />
      <People lanes={[[-8.7, -6.6], [6.6, 8.7]]} count={12} zMin={-60} zMax={-3} seed={8} />
    </Atmosphere>
  );
}

/* ─────────────── 9 · St Paul's ─────────────── */

function StPaulsScene() {
  return (
    <Night density={0.016} fog="#1a1824">
      <WetGround size={[40, 140]} center={[0, -50]} />
      <RoadMarks half={6.6} from={4} to={-62} />
      <Pavement x={-8.3} width={3.4} from={4} to={-62} />
      <Pavement x={8.3} width={3.4} from={4} to={-62} />
      <Row side={-1} x={-10} from={4} to={-58} hmin={15} hmax={20} style={[portland, brick, portlandWarm]} seed={91} />
      <Row side={1} x={10} from={4} to={-58} hmin={15} hmax={20} style={[portland, brick]} seed={92} />
      <StPauls z={-80} />
      <Bus lane={3} speed={-3} zMin={-62} zMax={-24} start={-35} />
      <People lanes={[[-9.8, -7], [7, 9.8]]} count={14} zMin={-55} zMax={-3} seed={9} />
      {lampsAlong(-7, -4, -58, 13)}
      {lampsAlong(7, -10, -58, 13)}
    </Night>
  );
}

/* ─────────────── 10 · Tower Bridge ─────────────── */

function TowerScene() {
  const rail: ReactNode[] = [];
  for (const x of [-63, -45, -27, -9, 9, 27, 45, 63]) rail.push(<Lamp key={x} position={[x, 0, -0.5]} light={Math.abs(x) < 20} height={4.4} />);
  return (
    <Atmosphere fog="#2a2236" density={0.004} hemi={['#8a7aa8', '#2a1a20']} hemiI={0.6}>
      <Sky top="#0e1840" mid="#5a3a6a" low="#ff8a50" cloud="#ff9a7a" clouds={0.65} />
      {/* paseo del río */}
      <WetGround size={[200, 14]} center={[0, 6]} color="#2a2624" strength={2} />
      <mesh position={[0, 0.55, -0.6]}>
        <boxGeometry args={[200, 0.08, 0.08]} />
        <meshStandardMaterial color="#111" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.25, -0.6]}>
        <boxGeometry args={[200, 0.5, 0.3]} />
        <meshStandardMaterial color="#3a3430" roughness={0.8} />
      </mesh>
      {rail}
      {/* el Támesis */}
      <WetGround size={[900, 600]} center={[0, -300]} y={-4} color="#0c1018" strength={6} />
      <group position={[0, -4, 0]}>
        <TowerBridge z={-130} />
      </group>
      <Skyline z={-320} seed={10} spread={500} />
      <People lanes={[[-30, 30]]} count={8} zMin={2} zMax={12} seed={10} />
    </Atmosphere>
  );
}

/* ─────────────── Paradas ─────────────── */

export const STOPS: Stop[] = [
  { id: 'fortnum', nombre: 'Fortnum & Mason', cuando: 'Viernes · Piccadilly', texto: 'Desde 1707 vendiendo té. En Navidad su fachada entera es un calendario de Adviento, como este.', cam: [0, 1.7, 15], yaw: 0, pitch: 0.2, star: [17, 9, -23], Scene: FortnumScene },
  { id: 'burlington', nombre: 'Burlington Arcade', cuando: 'Viernes · bajo techo', texto: 'Una galería cubierta de 1819, con sus farolillos colgando. Aún la vigilan señores con sombrero de copa.', cam: [0, 1.7, 1], yaw: 0, pitch: 0.04, star: [-3, 5.5, -24], Scene: BurlingtonScene },
  { id: 'oxford', nombre: 'Oxford Street', cuando: 'Viernes · Selfridges', texto: 'Autobuses rojos, gente con bolsas, las columnas de Selfridges y cortinas de luz sobre toda la calle.', cam: [-2, 1.7, 2], yaw: 0.05, pitch: 0.1, star: [-12, 8, -40], Scene: OxfordScene },
  { id: 'regent', nombre: 'Regent Street', cuando: 'Viernes · los ángeles', texto: 'Los ángeles de luz sobre la calle curva. Aquí.', cam: [-1, 1.7, 4], yaw: 0.02, pitch: 0.2, star: [10, 14, -20], photo: '/media/20-oxford-street.jpg', photoCap: '20 · 11 · 2026', Scene: RegentScene },
  { id: 'carnaby', nombre: 'Carnaby Street', cuando: 'Viernes · al fondo, Liberty', texto: 'El Londres de los 60: fachadas de colores, arcos de luz y, al fondo, la casa Tudor de Liberty, hecha con madera de barcos de guerra.', cam: [0, 1.7, 2], yaw: 0, pitch: 0.12, star: [4.5, 9, -30], Scene: CarnabyScene },
  { id: 'piccadilly', nombre: 'Piccadilly Circus', cuando: 'Viernes · fin de la ruta de luces', texto: 'Las pantallas gigantes y la estatua de Eros. Aquí terminó el paseo del viernes.', cam: [-3, 1.7, 6], yaw: -0.22, pitch: 0.16, star: [-14, 12, -36], Scene: PiccadillyScene },
  { id: 'trafalgar', nombre: 'Trafalgar Square', cuando: 'Sábado · el árbol de Noruega', texto: 'La columna de Nelson, sus leones y el árbol que Noruega regala a Londres cada Navidad.', cam: [0, 1.7, 8], yaw: -0.12, pitch: 0.22, star: [-20, 3, -44], Scene: TrafalgarScene },
  { id: 'bigben', nombre: 'Big Ben', cuando: 'Sábado · Westminster Bridge', texto: 'El sábado cruzamos este puente de día. Ahora, de noche, con el Big Ben dorado y el London Eye a la espalda.', cam: [0, 1.7, 2], yaw: -0.28, pitch: 0.15, star: [-8.6, 6.5, -45], Scene: WestminsterScene },
  { id: 'stpauls', nombre: "St Paul's", cuando: 'Sábado · Ludgate Hill', texto: 'La cúpula de St Paul’s, al final de la calle. De camino hacia el río.', cam: [0, 1.7, 4], yaw: 0, pitch: 0.2, star: [8.5, 4, -30], Scene: StPaulsScene },
  { id: 'tower', nombre: 'Tower Bridge', cuando: 'Sábado · la foto', texto: 'Y aquí, la foto. Ahora al atardecer, con las luces del puente encendiéndose.', cam: [0, 1.7, 8], yaw: 0, pitch: 0.1, star: [50, 30, -130], photo: '/media/londres-1.jpg', photoCap: 'Tower Bridge', Scene: TowerScene },
];
