"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// Tech hubs, as [name, latitude, longitude].
const HUBS: [string, number, number][] = [
  ["San Francisco", 37.77, -122.42], ["Seattle", 47.6, -122.33], ["Austin", 30.27, -97.74],
  ["New York", 40.71, -74.0], ["Toronto", 43.65, -79.38], ["Mexico City", 19.43, -99.13],
  ["São Paulo", -23.55, -46.63], ["Buenos Aires", -34.6, -58.38], ["London", 51.5, -0.12],
  ["Paris", 48.85, 2.35], ["Berlin", 52.52, 13.4], ["Amsterdam", 52.37, 4.9],
  ["Stockholm", 59.33, 18.07], ["Madrid", 40.42, -3.7], ["Lagos", 6.52, 3.38],
  ["Nairobi", -1.29, 36.82], ["Cairo", 30.04, 31.24], ["Beirut", 33.89, 35.5],
  ["Dubai", 25.2, 55.27], ["Istanbul", 41.0, 28.97], ["Bangalore", 12.97, 77.59],
  ["Singapore", 1.35, 103.82], ["Tokyo", 35.68, 139.69], ["Seoul", 37.57, 126.98],
  ["Shanghai", 31.23, 121.47], ["Sydney", -33.87, 151.21], ["Cape Town", -33.92, 18.42],
];

const RADIUS = 1;
const ARC_COUNT = 9;
const ARC_POINTS = 64;
const RADIAL = 6;
const INDICES_PER_STEP = RADIAL * 6;
const SUN = new THREE.Vector3(-1, 0.35, 0.85).normalize();

// Same mapping as THREE.SphereGeometry, so points land on the right place of the texture.
function toVector(lat: number, lon: number, radius = RADIUS) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

// Day side from the NASA Blue Marble, night side from the city lights,
// a soft line between them, sun glint on the oceans and a thin blue rim.
const earthShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorld;
    void main() {
      vUv = uv;
      vNormal = normalize(mat3(modelMatrix) * normal);
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorld = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: `
    uniform sampler2D dayMap;
    uniform sampler2D nightMap;
    uniform vec3 sun;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorld;
    void main() {
      vec3 n = normalize(vNormal);
      vec3 view = normalize(cameraPosition - vWorld);
      float light = dot(n, sun);
      float dayMix = smoothstep(-0.12, 0.28, light);
      vec3 day = texture2D(dayMap, vUv).rgb;
      vec3 night = texture2D(nightMap, vUv).rgb;
      vec3 lit = day * (0.18 + 1.05 * max(light, 0.0));
      float ocean = step(day.r * 1.6, day.b) * step(day.g * 1.2, day.b);
      float glint = pow(max(dot(reflect(-sun, n), view), 0.0), 70.0) * ocean * 0.22;
      vec3 color = mix(night * vec3(1.6, 1.25, 0.8), lit + glint, dayMix);
      float rim = pow(1.0 - max(dot(n, view), 0.0), 3.0);
      color += vec3(0.35, 0.6, 1.0) * rim * (0.25 + 0.6 * dayMix);
      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

// A thin halo outside the planet, fading into the black page.
function halo() {
  return new THREE.Mesh(
    new THREE.SphereGeometry(RADIUS * 1.09, 64, 64),
    new THREE.ShaderMaterial({
      vertexShader: `varying vec3 vNormal; void main() { vNormal = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vNormal; void main() { float d = max(-dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0); float i = pow(d * 2.2, 1.8); gl_FragColor = vec4(0.42, 0.68, 1.0, clamp(i * 0.75, 0.0, 0.7)); }`,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
}

// Clouds drawn in code from layered noise, so no extra image is downloaded.
// The noise is sampled on a cylinder, so the left and right edges meet without a seam.
function cloudTexture() {
  const width = 512;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(width, height);
  const hash = (x: number, y: number, z: number) => {
    const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number, z: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = smooth(x - xi), yf = smooth(y - yi), zf = smooth(z - zi);
    let total = 0;
    for (let dx = 0; dx < 2; dx++)
      for (let dy = 0; dy < 2; dy++)
        for (let dz = 0; dz < 2; dz++) {
          const weight = (dx ? xf : 1 - xf) * (dy ? yf : 1 - yf) * (dz ? zf : 1 - zf);
          total += weight * hash(xi + dx, yi + dy, zi + dz);
        }
    return total;
  };
  for (let py = 0; py < height; py++) {
    const latitude = (py / height - 0.5) * Math.PI;
    for (let px = 0; px < width; px++) {
      const angle = (px / width) * Math.PI * 2;
      const x = Math.cos(angle) * 4.5, z = Math.sin(angle) * 4.5, y = latitude * 3;
      let value = 0, amplitude = 0.55, frequency = 1;
      for (let octave = 0; octave < 5; octave++) {
        value += amplitude * noise(x * frequency, y * frequency, z * frequency);
        amplitude *= 0.5;
        frequency *= 2.1;
      }
      const alpha = Math.max(0, Math.min(1, (value - 0.55) * 4)) * 0.9;
      image.data.set([255, 255, 255, Math.round(alpha * 255)], (py * width + px) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

type Arc = { mesh: THREE.Mesh; start: number; speed: number };

function arcGeometry(from: THREE.Vector3, to: THREE.Vector3) {
  const middle = from.clone().add(to).multiplyScalar(0.5);
  const lift = 1 + from.distanceTo(to) * 0.32;
  const curve = new THREE.QuadraticBezierCurve3(from, middle.normalize().multiplyScalar(lift), to);
  return new THREE.TubeGeometry(curve, ARC_POINTS, 0.0032, RADIAL, false);
}

export default function GlobeScene({ colors }: { colors: string[] }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [hub, setHub] = useState<{ name: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Transparent canvas: the planet sits straight on the page's black background.
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0.3, 4.4);

    const loader = new THREE.TextureLoader();
    const load = (url: string) => {
      const texture = loader.load(url);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return texture;
    };

    const planet = new THREE.Group();
    planet.rotation.z = THREE.MathUtils.degToRad(-12);
    scene.add(planet);

    // Start with Beirut and the Mediterranean facing the viewer.
    const spin = new THREE.Group();
    const beirut = toVector(33.89, 35.5);
    spin.rotation.y = -Math.atan2(beirut.x, beirut.z) - 0.35;
    planet.add(spin);

    spin.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(RADIUS, 96, 96),
        new THREE.ShaderMaterial({
          uniforms: {
            dayMap: { value: load("/earth/earth-day.jpg") },
            nightMap: { value: load("/earth/earth-night.jpg") },
            sun: { value: SUN },
          },
          ...earthShader,
        }),
      ),
    );

    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 1.012, 96, 96),
      new THREE.MeshLambertMaterial({ map: cloudTexture(), transparent: true, opacity: 0.6, depthWrite: false }),
    );
    clouds.rotation.y = spin.rotation.y;
    planet.add(clouds);
    scene.add(halo());

    scene.add(new THREE.AmbientLight(0xffffff, 0.08));
    const sunlight = new THREE.DirectionalLight(0xffffff, 2.2);
    sunlight.position.copy(SUN).multiplyScalar(10);
    scene.add(sunlight);

    // City points and invisible, larger targets for the pointer.
    const hubPoints = HUBS.map(([name, lat, lon]) => ({ name, position: toVector(lat, lon, RADIUS * 1.003) }));
    const targets: THREE.Mesh[] = [];
    const pointMaterial = new THREE.MeshBasicMaterial({ color: 0xfff1c9 });
    const targetMaterial = new THREE.MeshBasicMaterial({ visible: false });
    hubPoints.forEach(({ name, position }) => {
      const point = new THREE.Mesh(new THREE.SphereGeometry(name === "Beirut" ? 0.011 : 0.007, 10, 10), pointMaterial);
      point.position.copy(position);
      spin.add(point);
      const target = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), targetMaterial);
      target.position.copy(position);
      target.userData.name = name;
      targets.push(target);
      spin.add(target);
    });

    // Arcs between cities in the community colours: drawn, cleared, then moved.
    const palette = colors.length > 0 ? colors : ["#7BC285"];
    const arcs: Arc[] = Array.from({ length: ARC_COUNT }, (_, index) => {
      const mesh = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(palette[index % palette.length]), transparent: true, opacity: 0.85, depthWrite: false }),
      );
      spin.add(mesh);
      return { mesh, start: -index * 0.45, speed: 0.22 + Math.random() * 0.12 };
    });
    function moveArc(arc: Arc) {
      const a = hubPoints[Math.floor(Math.random() * hubPoints.length)].position;
      let b = a;
      while (b === a) b = hubPoints[Math.floor(Math.random() * hubPoints.length)].position;
      arc.mesh.geometry.dispose();
      arc.mesh.geometry = arcGeometry(a, b);
    }
    arcs.forEach(moveArc);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.rotateSpeed = 0.45;
    controls.minPolarAngle = Math.PI * 0.3;
    controls.maxPolarAngle = Math.PI * 0.7;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let paused = false;
    function onMove(event: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(targets)[0];
      const name = hit?.object.userData.name as string | undefined;
      paused = Boolean(name);
      setHub(name ? { name, x: event.clientX - rect.left, y: event.clientY - rect.top } : null);
    }
    function onLeave() {
      paused = false;
      setHub(null);
    }
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerleave", onLeave);

    function resize() {
      const { clientWidth, clientHeight } = mount!;
      renderer.setSize(clientWidth, clientHeight);
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    const timer = new THREE.Timer();
    let frame = 0;
    function render() {
      timer.update();
      const delta = Math.min(timer.getDelta(), 0.05);
      if (!still && !paused) {
        spin.rotation.y += delta * 0.06;
        clouds.rotation.y += delta * 0.075;
      }
      arcs.forEach((arc) => {
        if (still) {
          arc.mesh.geometry.setDrawRange(0, Infinity);
          return;
        }
        arc.start += delta * arc.speed;
        // 0..1 the head draws the arc, 1..2 the tail follows and clears it.
        const t = arc.start;
        if (t < 0) arc.mesh.geometry.setDrawRange(0, 0);
        else if (t < 1) arc.mesh.geometry.setDrawRange(0, Math.floor(t * ARC_POINTS) * INDICES_PER_STEP);
        else if (t < 2) {
          const from = Math.floor((t - 1) * ARC_POINTS);
          arc.mesh.geometry.setDrawRange(from * INDICES_PER_STEP, (ARC_POINTS - from) * INDICES_PER_STEP);
        } else {
          arc.start = -Math.random() * 0.8;
          moveArc(arc);
        }
      });
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    }
    render();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerleave", onLeave);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const material = object.material as THREE.Material & { map?: THREE.Texture; uniforms?: Record<string, { value: unknown }> };
          material.map?.dispose();
          Object.values(material.uniforms ?? {}).forEach(({ value }) => {
            if (value instanceof THREE.Texture) value.dispose();
          });
          material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [colors]);

  return (
    <div ref={mountRef} className="relative h-full w-full cursor-grab touch-none active:cursor-grabbing">
      {hub && (
        <span
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-[140%] whitespace-nowrap rounded-md border border-border-strong bg-bg/90 px-2.5 py-1 font-mono text-xs text-text"
          style={{ left: hub.x, top: hub.y }}
        >
          {hub.name}
        </span>
      )}
    </div>
  );
}
