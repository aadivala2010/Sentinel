import { useEffect, useRef } from "react";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

type Point = readonly [number, number, number];
type CameraKey = { progress: number; position: Point; target: Point };

type Props = {
  description: string;
  onReady: (renderAt: (progress: number) => void) => void;
  onError: () => void;
};

// These are positions in one scene. Both the camera and its target move continuously.
const CAMERA_KEYS: CameraKey[] = [
  { progress: 0, position: [-9, 3, 22], target: [-3, 0, -3] },
  { progress: 0.22, position: [1, 2, 10], target: [-2, 0, -3] },
  { progress: 0.38, position: [8, 3, 12], target: [0, -2, -7] },
  { progress: 0.56, position: [-7, 7, 22], target: [2, -15, -31] },
  { progress: 0.66, position: [0, 4, 18], target: [8, -6, -9] },
  { progress: 0.78, position: [7, 1, 11], target: [10, -5, -8] },
  { progress: 1, position: [-9, 5, 20], target: [-2, -2, -9] },
];

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (from: number, to: number, progress: number) => {
  const t = clamp((progress - from) / (to - from));
  return t * t * (3 - 2 * t);
};

function sampleCamera(progress: number, property: "position" | "target", output: Vector3) {
  const nextIndex = CAMERA_KEYS.findIndex((key) => progress < key.progress);
  const segment = nextIndex < 0 ? CAMERA_KEYS.length - 2 : Math.max(0, nextIndex - 1);
  const start = CAMERA_KEYS[segment];
  const end = CAMERA_KEYS[segment + 1];
  const previous = CAMERA_KEYS[Math.max(0, segment - 1)];
  const next = CAMERA_KEYS[Math.min(CAMERA_KEYS.length - 1, segment + 2)];
  const length = end.progress - start.progress;
  const t = clamp((progress - start.progress) / length);
  const t2 = t * t;
  const t3 = t2 * t;
  for (let axis = 0; axis < 3; axis += 1) {
    const initial = start[property][axis];
    const final = end[property][axis];
    const initialSpeed = (final - previous[property][axis]) / (end.progress - previous.progress);
    const finalSpeed = (next[property][axis] - initial) / (next.progress - start.progress);
    output.setComponent(axis, (2 * t3 - 3 * t2 + 1) * initial
      + (t3 - 2 * t2 + t) * initialSpeed * length
      + (-2 * t3 + 3 * t2) * final
      + (t3 - t2) * finalSpeed * length);
  }
}

export default function ContinuumScene({ description, onReady, onError }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      onError();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.setClearColor(new Color("#03070b"));
    host.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(42, 1, 0.1, 250);
    const cameraTarget = new Vector3();
    scene.add(new AmbientLight(0x9fb5da, 1.7));
    const sunlight = new DirectionalLight(0xffffff, 3.2);
    sunlight.position.set(12, 14, 19);
    scene.add(sunlight);
    const rimLight = new DirectionalLight(0x729bdc, 1.5);
    rimLight.position.set(-12, -3, -12);
    scene.add(rimLight);

    // Fixed distant stars provide depth without implying orbital debris data.
    const starPositions = new Float32Array(360 * 3);
    for (let index = 0; index < 360; index += 1) {
      const azimuth = index * 2.39996323;
      const elevation = Math.acos(1 - 2 * ((index + 0.5) / 360));
      const radius = 105 + (index % 13) * 2;
      starPositions[index * 3] = radius * Math.sin(elevation) * Math.cos(azimuth);
      starPositions[index * 3 + 1] = radius * Math.sin(elevation) * Math.sin(azimuth);
      starPositions[index * 3 + 2] = radius * Math.cos(elevation);
    }
    const starsGeometry = new BufferGeometry();
    starsGeometry.setAttribute("position", new BufferAttribute(starPositions, 3));
    scene.add(new Points(starsGeometry, new PointsMaterial({ color: 0xb8cce3, size: 0.3, transparent: true, opacity: 0.72 })));

    let currentProgress = 0;
    let renderAt: ((progress: number) => void) | undefined;
    const resize = () => {
      if (disposed) return;
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      camera.aspect = width / height;
      camera.fov = width < 768 ? 55 : 42;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderAt?.(currentProgress);
    };
    const contextLost = (event: Event) => {
      event.preventDefault();
      onError();
    };
    renderer.domElement.addEventListener("webglcontextlost", contextLost);

    const load = async () => {
      const [modelAsset, earthTexture, beforeTexture, afterTexture, analysisTexture] = await Promise.all([
        new GLTFLoader().loadAsync("/models/landsat-9.glb"),
        new TextureLoader().loadAsync("/media/landing/earth.webp"),
        new TextureLoader().loadAsync("/case-studies/sindh-2022/before.jpg"),
        new TextureLoader().loadAsync("/case-studies/sindh-2022/after.jpg"),
        new TextureLoader().loadAsync("/case-studies/sindh-2022/overlay.jpg"),
      ]);
      if (disposed) return;
      [earthTexture, beforeTexture, afterTexture, analysisTexture].forEach((texture) => {
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      });

      const model = modelAsset.scene;
      const bounds = new Box3().setFromObject(model);
      const satellite = new Group();
      model.position.sub(bounds.getCenter(new Vector3()));
      satellite.add(model);
      satellite.scale.setScalar(7 / bounds.getSize(new Vector3()).x);
      satellite.position.set(2, 0, 0);
      scene.add(satellite);

      const earth = new Mesh(
        new SphereGeometry(30, 64, 48),
        new MeshStandardMaterial({ map: earthTexture, roughness: 1, metalness: 0 }),
      );
      earth.position.set(5, -29, -52);
      earth.rotation.y = -0.55;
      scene.add(earth);

      const plate = new Group();
      plate.position.set(15, -5, -7);
      plate.rotation.y = -0.12;
      const frame = new Mesh(
        new PlaneGeometry(12.35, 10.35),
        new MeshBasicMaterial({ color: 0x14232b, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }),
      );
      frame.position.z = -0.02;
      plate.add(frame);
      const mapPlanes = [beforeTexture, afterTexture, analysisTexture].map((texture, index) => {
        const material = new MeshBasicMaterial({ map: texture, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide });
        const plane = new Mesh(new PlaneGeometry(12, 10.03), material);
        plane.position.z = index * 0.01;
        plane.renderOrder = index + 1;
        plate.add(plane);
        return material;
      });
      scene.add(plate);

      renderAt = (progress) => {
        currentProgress = clamp(progress);
        sampleCamera(currentProgress, "position", camera.position);
        sampleCamera(currentProgress, "target", cameraTarget);
        if (camera.aspect < 1) cameraTarget.x += 2;
        camera.lookAt(cameraTarget);
        satellite.rotation.y = -0.18 + currentProgress * 0.74;
        satellite.rotation.z = -0.04 + currentProgress * 0.08;
        earth.rotation.y = -0.55 + currentProgress * 0.18;
        frame.material.opacity = smooth(0.58, 0.62, currentProgress) * (1 - smooth(0.79, 0.84, currentProgress));
        mapPlanes[0].opacity = smooth(0.58, 0.62, currentProgress) * (1 - smooth(0.655, 0.675, currentProgress));
        mapPlanes[1].opacity = smooth(0.655, 0.675, currentProgress) * (1 - smooth(0.72, 0.74, currentProgress));
        mapPlanes[2].opacity = smooth(0.72, 0.74, currentProgress) * (1 - smooth(0.79, 0.84, currentProgress));
        renderer.render(scene, camera);
      };
      window.addEventListener("resize", resize);
      resize();
      onReady(renderAt);
    };
    load().catch(() => { if (!disposed) onError(); });

    return () => {
      disposed = true;
      window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof Points) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            Object.values(material).forEach((value) => {
              if (value instanceof Texture) value.dispose();
            });
            material.dispose();
          });
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onReady, onError]);

  return <div className="cinematic-scene" ref={hostRef} role="img" aria-label={description} />;
}
