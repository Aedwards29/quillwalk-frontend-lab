import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * The photographic look: soft image-based reflections from a generated studio room (no HDR download),
 * then, by detail level, ambient occlusion in the corners and under objects, bloom on lamps, fire and
 * brass, filmic tone mapping and a gentle vignette.
 */
export function Reflections({ intensity = 0.35 }: { intensity?: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [gl, scene, intensity]);
  return null;
}


/** Keeps the renderer's tone mapping in step when the detail level changes after start-up. */
export function RendererTone({ post }: { post: boolean }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { gl.toneMapping = post ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; invalidate(); }, [gl, post, invalidate]);
  return null;
}
