import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { quality, type Quality } from '../londres/config';

/**
 * Lienzo 3D de los días 22 y 23: sombras, resplandor y tono.
 * La calidad empieza según el dispositivo y baja sola si no va fluido
 * (para revisar una concreta: ?calidad=alta en la dirección).
 */
export function Lienzo({ children }: { children: (sombras: boolean) => ReactNode }) {
  const fija = new URLSearchParams(location.search).get('calidad') as Quality | null;
  const [q, setQ] = useState<Quality>(fija ?? quality());
  const bajar = () => !fija && setQ((v) => (v === 'alta' ? 'media' : 'baja'));
  return (
    <Canvas
      flat
      // mide sin transformaciones: la puerta entra con una escala y, si no, el lienzo se queda pequeño
      resize={{ offsetSize: true }}
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={q === 'baja' ? 1 : [1, q === 'alta' ? 2 : 1.6]}
      camera={{ fov: 50, near: 0.1, far: 400 }}
      gl={{ antialias: false, stencil: false, powerPreference: 'high-performance' }}
    >
      <PerformanceMonitor onDecline={bajar} />
      {children(q !== 'baja')}
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom mipmapBlur intensity={0.75} luminanceThreshold={1} luminanceSmoothing={0.25} radius={0.72} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <Vignette darkness={0.42} offset={0.25} />
        {q === 'baja' ? <></> : <SMAA />}
      </EffectComposer>
    </Canvas>
  );
}
