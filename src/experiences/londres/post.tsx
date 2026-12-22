import { Environment, PerformanceMonitor } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, N8AO, Noise, SMAA, ToneMapping, Vignette, wrapEffect } from '@react-three/postprocessing';
import nightHdr from '@pmndrs/assets/hdri/night.exr';
import { BlendFunction, Effect, ToneMappingMode } from 'postprocessing';
import { useEffect, useState } from 'react';
import { Uniform } from 'three';
import { POST, RENDER, quality, setQuality, type Quality } from './config';

/* Exposición antes del tone mapping (AgX de postprocessing no la aplica por sí mismo). */
class ExposureEffect extends Effect {
  constructor({ exposure = 1 }: { exposure?: number } = {}) {
    super('Exposure', 'uniform float exposure; void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){ outputColor = vec4(inputColor.rgb * exposure, inputColor.a); }', {
      uniforms: new Map([['exposure', new Uniform(exposure)]]),
    });
  }
}
const Exposure = wrapEffect(ExposureEffect);

/** Entorno HDRI de noche (Poly Haven, CC0, vía @pmndrs/assets) solo para iluminación y reflejos. */
export function NightEnvironment() {
  return <Environment files={nightHdr} environmentIntensity={RENDER.envIntensity} />;
}

/** Postprocesado tipo «RTX», que se degrada solo si bajan los fps. */
export function PostFX() {
  const [q, setQ] = useState<Quality>(quality());
  const { gl } = useThree();
  useEffect(() => {
    gl.shadowMap.enabled = true;
  }, [gl]);
  const down = () => {
    const next: Quality = q === 'alta' ? 'media' : 'baja';
    setQuality(next);
    setQ(next);
  };
  return (
    <>
      <PerformanceMonitor onDecline={down} flipflops={2} />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        {/* sin halfRes: N8AO a media resolución falla con esta versión de three */}
        {POST.ao[q] ? <N8AO aoRadius={POST.aoRadius} intensity={POST.aoIntensity} distanceFalloff={1} quality={q === 'alta' ? 'high' : 'performance'} /> : <></>}
        {POST.dof[q] ? <DepthOfField focusDistance={POST.dofFocus} focalLength={0.06} bokehScale={POST.dofBokeh} /> : <></>}
        <Bloom mipmapBlur intensity={POST.bloomIntensity} luminanceThreshold={POST.bloomThreshold} luminanceSmoothing={0.2} radius={0.8} />
        <Exposure exposure={RENDER.exposure} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <Vignette darkness={POST.vignette} offset={0.22} />
        <Noise opacity={POST.grain} blendFunction={BlendFunction.OVERLAY} />
        {POST.smaa ? <SMAA /> : <></>}
      </EffectComposer>
    </>
  );
}
