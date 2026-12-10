import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Generated props for the nook (Meshy, see ASSET_PROVENANCE.md). Each GLB is meshopt-compressed with
 * WebP textures and is fetched from /models at runtime, so none of it lands in the NookScene chunk.
 */
export const PROP_MODELS = [
  'writing-desk', 'gramophone', 'armillary-sphere', 'desk-lamp', 'wingback-armchair', 'fireplace-surround',
  'mantel-clock', 'model-ship', 'brass-globe', 'fern-pot', 'hourglass', 'inkwell-quill', 'candlestick', 'library-ladder',
] as const;
export type PropModel = (typeof PROP_MODELS)[number];

export const propUrl = (name: PropModel) => `/models/${name}.glb`;

/**
 * How a model is fitted to its slot, in the model's own axes before `rotation` is applied.
 * `height` scales uniformly; `size` stretches to an exact box (used where other objects rest on it).
 */
export type Fit = { height: number } | { size: [number, number, number] };

/**
 * A soft, procedural studio reflection for the generated metals and lacquer. Without one, PBR brass
 * renders almost black. It is applied to the prop materials only, so the primitive room keeps its look.
 */
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function useReflections() {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    let tex = envCache.get(gl);
    if (!tex) {
      const pmrem = new THREE.PMREMGenerator(gl);
      tex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      envCache.set(gl, tex);
    }
    return tex;
  }, [gl]);
}

function Loaded({ name, fit, envIntensity }: { name: PropModel; fit: Fit; envIntensity: number }) {
  const { scene } = useGLTF(propUrl(name), false, true);
  const env = useReflections();
  const { object, scale, offset } = useMemo(() => {
    const object = scene.clone(true);
    object.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true; mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial) { m.envMap = env; m.envMapIntensity = envIntensity; }
      }
    });
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = 'height' in fit
      ? new THREE.Vector3().setScalar(fit.height / size.y)
      : new THREE.Vector3(fit.size[0] / size.x, fit.size[1] / size.y, fit.size[2] / size.z);
    // Sit the model on its slot: centred in x/z, bottom at y = 0.
    const offset = new THREE.Vector3(-center.x * scale.x, -box.min.y * scale.y, -center.z * scale.z);
    return { object, scale, offset };
  }, [scene, fit, env, envIntensity]);
  return (
    <group position={offset} scale={scale}>
      <primitive object={object} />
    </group>
  );
}

/** Shows the primitive fallback if a model fails to load, instead of taking the whole canvas down. */
class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/**
 * A generated prop with its procedural stand-in. The stand-in shows while the model downloads, if it
 * fails, and on the low detail level, where models are not fetched at all. `fallback` is drawn in the
 * parent's frame; `position` and `rotation` place the model only.
 */
export function Prop({ name, fit, enabled, fallback, position, rotation, envIntensity = 0.45 }: {
  name: PropModel; fit: Fit; enabled: boolean; fallback: ReactNode;
  position?: [number, number, number]; rotation?: [number, number, number]; envIntensity?: number;
}) {
  if (!enabled) return <>{fallback}</>;
  return (
    <Fallback fallback={fallback}>
      <Suspense fallback={fallback}>
        <group position={position} rotation={rotation} name={`prop-${name}`}>
          <Loaded name={name} fit={fit} envIntensity={envIntensity} />
        </group>
      </Suspense>
    </Fallback>
  );
}
