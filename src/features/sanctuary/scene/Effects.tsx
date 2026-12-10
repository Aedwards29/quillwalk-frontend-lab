import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

/** Post-processing, kept in its own chunk so it only downloads on detail levels that use it. */
export default function Effects({ mode }: { mode: 'full' | 'bloom' }) {
  return (
    <EffectComposer multisampling={0}>
      {mode === 'full' ? <N8AO aoRadius={0.6} intensity={2.2} distanceFalloff={0.6} halfRes quality="medium" /> : <></>}
      <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.55} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.3} darkness={0.55} />
      <SMAA />
    </EffectComposer>
  );
}
