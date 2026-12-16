import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  AlertTriangle,
  Compass,
  Hand,
  Loader2,
  Move3D,
  Orbit,
  RefreshCw,
} from 'lucide-react';
import type {
  ConnectionMode,
  LedgerEvent,
  MapSource,
  RadarPlayer,
  TrailPoint,
  Waypoint,
} from '../types/server';
import { buildMapHeightUrl, buildMapTileUrl } from '../utils/apiClient';
import { renderDemoRegionHeightCanvas, renderDemoRegionTileCanvas } from '../utils/demoWorldMap';
import {
  formatDimension,
  getPlayerHeadUrl,
  normalizeMapDimension,
  pickPlayerTrailColor,
  type MapDimension,
} from '../utils/playerFormat';

export interface WorldMap3DPlayer extends RadarPlayer {
  normDim: MapDimension;
  color: string;
}

export interface WorldMap3DWaypoint extends Waypoint {
  normDim: MapDimension;
}

interface WorldMap3DCanvasProps {
  dimension: MapDimension;
  source: MapSource;
  mode: ConnectionMode;
  apiUrl: string;
  token: string;
  exploredRegions: { rx: number; rz: number; rev: number }[];
  regionSet: Map<string, number>;
  allPlayers: WorldMap3DPlayer[];
  dimPlayers: WorldMap3DPlayer[];
  dimWaypoints: WorldMap3DWaypoint[];
  dimLedgerEvents: LedgerEvent[];
  trails?: Record<string, TrailPoint[]>;
  showTrails: boolean;
  showWaypoints: boolean;
  showBedsDeaths: boolean;
  showGrid: boolean;
  hiddenTrailPlayers: Record<string, boolean>;
  highlightedPlayer: string | null;
  followPlayerName: string | null;
  selectedCoord: { x: number; y: number | null; z: number } | null;
  cameraGoal: { x: number; z: number; distance?: number; seq: number } | null;
  flushSeq: number;
  onStopFollow: () => void;
  onSelectPlayer: (pl: WorldMap3DPlayer) => void;
  onSelectWaypoint: (wp: WorldMap3DWaypoint) => void;
  onInspectBlock: (x: number, z: number) => void;
  onHoverWorld: (pt: { x: number; z: number } | null) => void;
}

interface RegionPixelBundle {
  colorPixels: Uint8ClampedArray;
  heightPixels: Uint8ClampedArray | null;
  synthesizedHeight: boolean;
}

type BundleState =
  | { status: 'loading' }
  | { status: 'error'; msg: string; code?: number }
  | { status: 'ready'; data: RegionPixelBundle };

const HALF_WINDOW = 104; // 208x208 1:1 3D voxel columns around focus center
const REBUILD_MOVE_THRESHOLD = 52;

const DIM_ATMOSPHERE: Record<
  MapDimension,
  { sky: number; fog: number; ambient: number; sun: number; ground: number }
> = {
  overworld: {
    sky: 0x0c171c,
    fog: 0x0c171c,
    ambient: 0xdff6ff,
    sun: 0xfff5e0,
    ground: 0x09100e,
  },
  the_nether: {
    sky: 0x220c0c,
    fog: 0x220c0c,
    ambient: 0xffbfa8,
    sun: 0xff8c5a,
    ground: 0x160808,
  },
  the_end: {
    sky: 0x110c1e,
    fog: 0x110c1e,
    ambient: 0xd8ccff,
    sun: 0xe9dcff,
    ground: 0x0b0815,
  },
};

function canvasToPixels(drawable: HTMLCanvasElement | ImageBitmap): Uint8ClampedArray {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (!ctx) return new Uint8ClampedArray(512 * 512 * 4);
  ctx.drawImage(drawable, 0, 0, 512, 512);
  return ctx.getImageData(0, 0, 512, 512).data;
}

async function fetchBitmapOrError(url: string): Promise<{ ok: true; bitmap: ImageBitmap } | { ok: false; msg: string; code: number }> {
  try {
    const res = await fetch(url, { mode: 'cors', cache: 'default' });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const j = (await res.json()) as { msg?: string };
        if (j?.msg) detail = j.msg;
      } catch {
        // ignore non-JSON error
      }
      return { ok: false, msg: detail, code: res.status };
    }
    const blob = await res.blob();
    const bitmap = await createImageBitmap(blob);
    return { ok: true, bitmap };
  } catch (err) {
    return {
      ok: false,
      msg: err instanceof Error ? err.message : 'Network error loading map tile',
      code: 0,
    };
  }
}

function makeTextPillTexture(
  text: string,
  subText: string | null,
  accentHex: string,
  online: boolean,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  ctx.font = '700 30px "JetBrains Mono", monospace';
  const mainW = ctx.measureText(text).width;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  const subW = subText ? ctx.measureText(subText).width : 0;
  const boxW = Math.min(490, Math.max(mainW, subW) + 46);
  const boxH = subText ? 86 : 56;
  const x0 = (c.width - boxW) / 2;
  const y0 = (c.height - boxH) / 2;

  ctx.fillStyle = online ? 'rgba(9, 15, 13, 0.90)' : 'rgba(20, 24, 23, 0.80)';
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, boxH, 16);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = online ? 3.5 : 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = online ? '#f8faf9' : '#cbd5e1';
  ctx.font = '700 30px "JetBrains Mono", monospace';
  ctx.fillText(text, c.width / 2, subText ? y0 + 38 : y0 + 38);

  if (subText) {
    ctx.fillStyle = '#94a39c';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(subText, c.width / 2, y0 + 68);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFallbackHeadTexture(name: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 60, 60);
  ctx.fillStyle = '#090d0c';
  ctx.font = '800 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.replace(/^\./, '').slice(0, 2).toUpperCase(), 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeObject3D(group: THREE.Group) {
  while (group.children.length > 0) {
    const ch = group.children[0];
    group.remove(ch);
    ch.traverse((node) => {
      const m = node as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        const sm = mat as THREE.SpriteMaterial & { map?: THREE.Texture | null };
        if (sm.map) sm.map.dispose();
        mat.dispose();
      }
    });
  }
}

export const WorldMap3DCanvas: React.FC<WorldMap3DCanvasProps> = ({
  dimension,
  source,
  mode,
  apiUrl,
  token,
  exploredRegions,
  regionSet,
  allPlayers,
  dimPlayers,
  dimWaypoints,
  dimLedgerEvents,
  trails,
  showTrails,
  showWaypoints,
  showBedsDeaths,
  showGrid,
  hiddenTrailPlayers,
  highlightedPlayer,
  followPlayerName,
  selectedCoord,
  cameraGoal,
  flushSeq,
  onStopFollow,
  onSelectPlayer,
  onSelectWaypoint,
  onInspectBlock,
  onHoverWorld,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [touchMode, setTouchMode] = useState<'orbit' | 'pan'>('orbit');
  const [buildOrigin, setBuildOrigin] = useState<{ x: number; z: number }>(() => {
    const first = allPlayers.find((p) => p.normDim === dimension && p.online) ?? allPlayers[0];
    return first ? { x: Math.round(first.x), z: Math.round(first.z) } : { x: 0, z: 0 };
  });
  const [tileStatus, setTileStatus] = useState<{
    loadingCount: number;
    errorMsg: string | null;
    synthRelief: boolean;
  }>({ loadingCount: 0, errorMsg: null, synthRelief: false });
  const [meshVer, setMeshVer] = useState(0);

  const bundleCacheRef = useRef<Map<string, BundleState>>(new Map());
  const headTexCacheRef = useRef<Map<string, THREE.Texture>>(new Map());

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const worldGroupRef = useRef<THREE.Group | null>(null);
  const overlayGroupRef = useRef<THREE.Group | null>(null);
  const reticleGroupRef = useRef<THREE.Group | null>(null);
  const solidMeshRef = useRef<THREE.Mesh | null>(null);
  const pickTargetsRef = useRef<{ object: THREE.Object3D; kind: 'player' | 'waypoint'; payload: unknown }[]>([]);
  const rebuildTimerRef = useRef<number | null>(null);

  const dimPlayersRef = useRef(dimPlayers);
  dimPlayersRef.current = dimPlayers;

  const sampleTerrainYRef = useRef<(wx: number, wz: number) => number>(() => 64);

  // Flush cached tiles when Flush Blocks completes
  useEffect(() => {
    if (flushSeq === 0) return;
    for (const k of Array.from(bundleCacheRef.current.keys())) {
      if (k.startsWith(`live:${dimension}:`)) {
        bundleCacheRef.current.delete(k);
      }
    }
    setMeshVer((v) => v + 1);
  }, [flushSeq, dimension]);

  const recomputeStatus = useCallback(() => {
    const x0 = buildOrigin.x - HALF_WINDOW;
    const x1 = buildOrigin.x + HALF_WINDOW;
    const z0 = buildOrigin.z - HALF_WINDOW;
    const z1 = buildOrigin.z + HALF_WINDOW;
    const minRx = Math.floor(x0 / 512);
    const maxRx = Math.floor(x1 / 512);
    const minRz = Math.floor(z0 / 512);
    const maxRz = Math.floor(z1 / 512);

    let loadingCount = 0;
    let firstErr: string | null = null;
    let synth = false;

    for (let rz = minRz; rz <= maxRz; rz += 1) {
      for (let rx = minRx; rx <= maxRx; rx += 1) {
        const rev = regionSet.get(`${rx},${rz}`);
        if (rev === undefined && regionSet.size > 0) continue;
        if (regionSet.size === 0 && mode !== 'demo') continue;
        const key =
          mode === 'demo'
            ? `demo:${source}:${dimension}:${rx},${rz}`
            : `${source}:${dimension}:${rx},${rz}:${rev ?? 0}`;
        const entry = bundleCacheRef.current.get(key);
        if (entry?.status === 'loading') loadingCount += 1;
        else if (entry?.status === 'error' && !firstErr) firstErr = entry.msg;
        else if (entry?.status === 'ready' && entry.data.synthesizedHeight) synth = true;
      }
    }
    setTileStatus({ loadingCount, errorMsg: firstErr, synthRelief: synth });
  }, [buildOrigin, regionSet, mode, source, dimension]);

  const ensureRegionBundle = useCallback(
    (rx: number, rz: number, rev: number): BundleState | null => {
      const key =
        mode === 'demo'
          ? `demo:${source}:${dimension}:${rx},${rz}`
          : `${source}:${dimension}:${rx},${rz}:${rev}`;
      const existing = bundleCacheRef.current.get(key);
      if (existing) return existing;

      if (bundleCacheRef.current.size > 48) {
        const fk = bundleCacheRef.current.keys().next().value;
        if (fk) bundleCacheRef.current.delete(fk);
      }

      if (mode === 'demo') {
        const cCanvas = renderDemoRegionTileCanvas(dimension, rx, rz, source);
        const hCanvas = renderDemoRegionHeightCanvas(dimension, rx, rz, source);
        const entry: BundleState = {
          status: 'ready',
          data: {
            colorPixels: canvasToPixels(cCanvas),
            heightPixels: canvasToPixels(hCanvas),
            synthesizedHeight: false,
          },
        };
        bundleCacheRef.current.set(key, entry);
        return entry;
      }

      if (!apiUrl || apiUrl === 'offline://cached') return null;

      bundleCacheRef.current.set(key, { status: 'loading' });
      const cUrl = buildMapTileUrl(apiUrl, token, { dim: dimension, rx, rz, source, rev });
      const hUrl = buildMapHeightUrl(apiUrl, token, { dim: dimension, rx, rz, source, rev });

      Promise.all([fetchBitmapOrError(cUrl), fetchBitmapOrError(hUrl)]).then(([cRes, hRes]) => {
        if (!cRes.ok) {
          bundleCacheRef.current.set(key, {
            status: 'error',
            msg: cRes.msg,
            code: cRes.code,
          });
          setMeshVer((v) => v + 1);
          recomputeStatus();
          return;
        }
        const colorPixels = canvasToPixels(cRes.bitmap);
        cRes.bitmap.close();
        let heightPixels: Uint8ClampedArray | null = null;
        let synth = false;
        if (hRes.ok) {
          heightPixels = canvasToPixels(hRes.bitmap);
          hRes.bitmap.close();
        } else {
          synth = true;
        }
        bundleCacheRef.current.set(key, {
          status: 'ready',
          data: { colorPixels, heightPixels, synthesizedHeight: synth },
        });
        setMeshVer((v) => v + 1);
        recomputeStatus();
      });

      return bundleCacheRef.current.get(key) ?? null;
    },
    [mode, source, dimension, apiUrl, token, recomputeStatus],
  );

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError('WebGL 3D context could not initialize on this device — switch to 2D Map above.');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 480);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('data-swipe-ignore', 'true');
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const atm = DIM_ATMOSPHERE[dimension];
    scene.background = new THREE.Color(atm.sky);
    scene.fog = new THREE.FogExp2(atm.fog, 0.0042);

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 480;
    const camera = new THREE.PerspectiveCamera(46, w / Math.max(1, h), 1, 1400);
    camera.position.set(buildOrigin.x - 86, 152, buildOrigin.z + 96);
    cameraRef.current = camera;

    const hemi = new THREE.HemisphereLight(atm.ambient, atm.ground, 1.05);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(atm.sun, 1.15);
    sun.position.set(160, 260, 110);
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0x94d2bd, 0.35);
    fill.position.set(-140, 120, -120);
    scene.add(fill);

    const worldGroup = new THREE.Group();
    const overlayGroup = new THREE.Group();
    const reticleGroup = new THREE.Group();
    scene.add(worldGroup);
    scene.add(overlayGroup);
    scene.add(reticleGroup);
    worldGroupRef.current = worldGroup;
    overlayGroupRef.current = overlayGroup;
    reticleGroupRef.current = reticleGroup;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 24;
    controls.maxDistance = 360;
    controls.maxPolarAngle = Math.PI * 0.465; // prevent dipping below bedrock plane
    controls.minPolarAngle = 0.14;
    controls.screenSpacePanning = false;
    controls.target.set(buildOrigin.x, 66, buildOrigin.z);
    controls.update();
    controlsRef.current = controls;

    controls.addEventListener('start', () => {
      if (followPlayerName) onStopFollow();
    });
    controls.addEventListener('change', () => {
      if (rebuildTimerRef.current !== null) window.clearTimeout(rebuildTimerRef.current);
      rebuildTimerRef.current = window.setTimeout(() => {
        const tx = Math.round(controls.target.x);
        const tz = Math.round(controls.target.z);
        setBuildOrigin((prev) =>
          Math.hypot(tx - prev.x, tz - prev.z) >= REBUILD_MOVE_THRESHOLD ? { x: tx, z: tz } : prev,
        );
      }, 220);
    });

    const ro = new ResizeObserver(() => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      if (nw > 0 && nh > 0) {
        rendererRef.current.setSize(nw, nh);
        cameraRef.current.aspect = nw / nh;
        cameraRef.current.updateProjectionMatrix();
      }
    });
    ro.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      if (rebuildTimerRef.current !== null) window.clearTimeout(rebuildTimerRef.current);
      ro.disconnect();
      controls.dispose();
      disposeObject3D(worldGroup);
      disposeObject3D(overlayGroup);
      disposeObject3D(reticleGroup);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      worldGroupRef.current = null;
      overlayGroupRef.current = null;
      reticleGroupRef.current = null;
      solidMeshRef.current = null;
    };
  }, []);

  // Update Three.js touch-drag mode (1-finger orbit vs 1-finger pan) for phone friendliness
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (touchMode === 'pan') {
      controls.touches = {
        ONE: THREE.TOUCH.PAN,
        TWO: THREE.TOUCH.DOLLY_ROTATE,
      };
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      };
    } else {
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      };
    }
  }, [touchMode]);

  // Update atmosphere colors cleanly when dimension changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const atm = DIM_ATMOSPHERE[dimension];
    scene.background = new THREE.Color(atm.sky);
    scene.fog = new THREE.FogExp2(atm.fog, 0.0042);
  }, [dimension]);

  // Camera goal jumps (initial center, Switch Dimension, Track player, Waypoint click, Reset Tilt)
  useEffect(() => {
    if (!cameraGoal || !cameraRef.current || !controlsRef.current) return;
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    const ty = sampleTerrainYRef.current(cameraGoal.x, cameraGoal.z);
    const oldTarget = controls.target.clone();
    const offset = camera.position.clone().sub(oldTarget);
    if (cameraGoal.distance) {
      offset.set(-cameraGoal.distance * 0.65, cameraGoal.distance * 0.72, cameraGoal.distance * 0.65);
    } else if (offset.length() < 20) {
      offset.set(-80, 92, 80);
    }
    controls.target.set(cameraGoal.x, ty, cameraGoal.z);
    camera.position.copy(controls.target).add(offset);
    controls.update();
    setBuildOrigin({ x: Math.round(cameraGoal.x), z: Math.round(cameraGoal.z) });
  }, [cameraGoal]);

  // Smoothly track followed player
  useEffect(() => {
    if (!followPlayerName || !cameraRef.current || !controlsRef.current) return;
    const targetPlayer = dimPlayers.find((p) => p.name === followPlayerName);
    if (!targetPlayer) return;
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    const delta = new THREE.Vector3(
      targetPlayer.x - controls.target.x,
      targetPlayer.y - controls.target.y,
      targetPlayer.z - controls.target.z,
    );
    controls.target.add(delta);
    camera.position.add(delta);
    controls.update();
    setBuildOrigin((prev) =>
      Math.hypot(targetPlayer.x - prev.x, targetPlayer.z - prev.z) >= REBUILD_MOVE_THRESHOLD
        ? { x: Math.round(targetPlayer.x), z: Math.round(targetPlayer.z) }
        : prev,
    );
  }, [followPlayerName, dimPlayers]);

  // Build 1:1 3D Voxel Block-Column Terrain Mesh from Color + Elevation region tiles
  useEffect(() => {
    const worldGroup = worldGroupRef.current;
    if (!worldGroup) return;

    const minWx = buildOrigin.x - HALF_WINDOW;
    const maxWx = buildOrigin.x + HALF_WINDOW;
    const minWz = buildOrigin.z - HALF_WINDOW;
    const maxWz = buildOrigin.z + HALF_WINDOW;
    const span = HALF_WINDOW * 2;

    const minRx = Math.floor(minWx / 512);
    const maxRx = Math.floor((maxWx - 1) / 512);
    const minRz = Math.floor(minWz / 512);
    const maxRz = Math.floor((maxWz - 1) / 512);

    const tileMap = new Map<string, RegionPixelBundle>();
    for (let rz = minRz; rz <= maxRz; rz += 1) {
      for (let rx = minRx; rx <= maxRx; rx += 1) {
        const rev = regionSet.get(`${rx},${rz}`);
        if (rev === undefined && regionSet.size > 0) continue;
        if (regionSet.size === 0 && mode !== 'demo') continue;
        const bundle = ensureRegionBundle(rx, rz, rev ?? 0);
        if (bundle && bundle.status === 'ready') {
          tileMap.set(`${rx},${rz}`, bundle.data);
        }
      }
    }
    recomputeStatus();

    const N = span * span;
    const heights = new Float32Array(N);
    const waterTop = new Float32Array(N);
    const waterMask = new Uint8Array(N);
    const validMask = new Uint8Array(N);
    const rgbs = new Uint8Array(N * 3);

    for (let gz = 0; gz < span; gz += 1) {
      const wz = minWz + gz;
      const rz = Math.floor(wz / 512);
      const pz = ((wz % 512) + 512) % 512;
      for (let gx = 0; gx < span; gx += 1) {
        const wx = minWx + gx;
        const rx = Math.floor(wx / 512);
        const bundle = tileMap.get(`${rx},${rz}`);
        if (!bundle) continue;
        const px = ((wx % 512) + 512) % 512;
        const p4 = ((pz << 9) | px) << 2;
        const alpha = bundle.colorPixels[p4 + 3];
        if (alpha === 0) continue;

        const r = bundle.colorPixels[p4];
        const g = bundle.colorPixels[p4 + 1];
        const b = bundle.colorPixels[p4 + 2];
        const ci = gz * span + gx;
        validMask[ci] = 1;
        rgbs[ci * 3] = r;
        rgbs[ci * 3 + 1] = g;
        rgbs[ci * 3 + 2] = b;

        if (bundle.heightPixels && bundle.heightPixels[p4 + 3] > 0) {
          const yRaw = ((bundle.heightPixels[p4] << 8) | bundle.heightPixels[p4 + 1]) - 128;
          const wd = bundle.heightPixels[p4 + 2];
          if (wd > 0) {
            waterMask[ci] = 1;
            waterTop[ci] = yRaw + 0.85;
            heights[ci] = yRaw - Math.max(1, Math.min(12, Math.round(wd * 0.55)));
          } else {
            heights[ci] = yRaw + 1;
          }
        } else {
          // Pseudo-3D elevation synthesis when backend height tiles aren't available yet
          const isBlueWater = b > r * 1.45 && b > g * 1.08 && b > 110;
          if (isBlueWater) {
            waterMask[ci] = 1;
            waterTop[ci] = 62.85;
            heights[ci] = 58;
          } else {
            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            heights[ci] = Math.round(62 + lum * 18);
          }
        }
      }
    }

    sampleTerrainYRef.current = (wx: number, wz: number) => {
      const gx = Math.floor(wx) - minWx;
      const gz = Math.floor(wz) - minWz;
      if (gx >= 0 && gx < span && gz >= 0 && gz < span) {
        const ci = gz * span + gx;
        if (validMask[ci]) {
          return waterMask[ci] ? waterTop[ci] : heights[ci];
        }
      }
      return 64;
    };

    // Pass 1: count exposed faces for exact typed-array allocation
    let solidQuads = 0;
    let waterQuads = 0;
    for (let gz = 0; gz < span; gz += 1) {
      for (let gx = 0; gx < span; gx += 1) {
        const ci = gz * span + gx;
        if (!validMask[ci]) continue;
        const h = heights[ci];
        solidQuads += 1; // top face
        if (gx + 1 >= span || !validMask[ci + 1] || h > heights[ci + 1]) solidQuads += 1;
        if (gx - 1 < 0 || !validMask[ci - 1] || h > heights[ci - 1]) solidQuads += 1;
        if (gz + 1 >= span || !validMask[ci + span] || h > heights[ci + span]) solidQuads += 1;
        if (gz - 1 < 0 || !validMask[ci - span] || h > heights[ci - span]) solidQuads += 1;
        if (waterMask[ci]) waterQuads += 1;
      }
    }

    disposeObject3D(worldGroup);
    solidMeshRef.current = null;

    if (solidQuads > 0) {
      const posArr = new Float32Array(solidQuads * 4 * 3);
      const colArr = new Uint8Array(solidQuads * 4 * 3);
      const idxArr = new Uint32Array(solidQuads * 6);
      let vOff = 0;
      let iOff = 0;

      const emitQuad = (
        x0: number, y0: number, z0: number,
        x1: number, y1: number, z1: number,
        x2: number, y2: number, z2: number,
        x3: number, y3: number, z3: number,
        cr: number, cg: number, cb: number,
        shade: number,
      ) => {
        const vb = vOff * 3;
        posArr[vb] = x0; posArr[vb + 1] = y0; posArr[vb + 2] = z0;
        posArr[vb + 3] = x1; posArr[vb + 4] = y1; posArr[vb + 5] = z1;
        posArr[vb + 6] = x2; posArr[vb + 7] = y2; posArr[vb + 8] = z2;
        posArr[vb + 9] = x3; posArr[vb + 10] = y3; posArr[vb + 11] = z3;

        const sr = Math.min(255, Math.round(cr * shade));
        const sg = Math.min(255, Math.round(cg * shade));
        const sb = Math.min(255, Math.round(cb * shade));
        for (let k = 0; k < 4; k += 1) {
          colArr[vb + k * 3] = sr;
          colArr[vb + k * 3 + 1] = sg;
          colArr[vb + k * 3 + 2] = sb;
        }
        idxArr[iOff] = vOff;
        idxArr[iOff + 1] = vOff + 1;
        idxArr[iOff + 2] = vOff + 2;
        idxArr[iOff + 3] = vOff;
        idxArr[iOff + 4] = vOff + 2;
        idxArr[iOff + 5] = vOff + 3;
        vOff += 4;
        iOff += 6;
      };

      for (let gz = 0; gz < span; gz += 1) {
        const wz = minWz + gz;
        for (let gx = 0; gx < span; gx += 1) {
          const ci = gz * span + gx;
          if (!validMask[ci]) continue;
          const wx = minWx + gx;
          const h = heights[ci];
          const isWaterBed = waterMask[ci] === 1;
          const r = isWaterBed ? Math.round(rgbs[ci * 3] * 0.72 + 24) : rgbs[ci * 3];
          const g = isWaterBed ? Math.round(rgbs[ci * 3 + 1] * 0.78 + 20) : rgbs[ci * 3 + 1];
          const b = isWaterBed ? Math.round(rgbs[ci * 3 + 2] * 0.65 + 16) : rgbs[ci * 3 + 2];

          // Top (+Y)
          emitQuad(
            wx, h, wz + 1,
            wx + 1, h, wz + 1,
            wx + 1, h, wz,
            wx, h, wz,
            r, g, b,
            1.0,
          );

          // Side walls (+X, -X, +Z, -Z) down to neighbor or clean diorama base skirt
          const eastH = gx + 1 < span && validMask[ci + 1] ? heights[ci + 1] : Math.max(h - 10, 48);
          if (h > eastH) {
            const yb = Math.max(eastH, h - 42);
            emitQuad(
              wx + 1, yb, wz + 1,
              wx + 1, yb, wz,
              wx + 1, h, wz,
              wx + 1, h, wz + 1,
              r, g, b,
              0.84,
            );
          }

          const westH = gx - 1 >= 0 && validMask[ci - 1] ? heights[ci - 1] : Math.max(h - 10, 48);
          if (h > westH) {
            const yb = Math.max(westH, h - 42);
            emitQuad(
              wx, yb, wz,
              wx, yb, wz + 1,
              wx, h, wz + 1,
              wx, h, wz,
              r, g, b,
              0.80,
            );
          }

          const southH = gz + 1 < span && validMask[ci + span] ? heights[ci + span] : Math.max(h - 10, 48);
          if (h > southH) {
            const yb = Math.max(southH, h - 42);
            emitQuad(
              wx, yb, wz + 1,
              wx + 1, yb, wz + 1,
              wx + 1, h, wz + 1,
              wx, h, wz + 1,
              r, g, b,
              0.72,
            );
          }

          const northH = gz - 1 >= 0 && validMask[ci - span] ? heights[ci - span] : Math.max(h - 10, 48);
          if (h > northH) {
            const yb = Math.max(northH, h - 42);
            emitQuad(
              wx + 1, yb, wz,
              wx, yb, wz,
              wx, h, wz,
              wx + 1, h, wz,
              r, g, b,
              0.76,
            );
          }
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3, true));
      geo.setIndex(new THREE.BufferAttribute(idxArr, 1));
      geo.computeVertexNormals();

      const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
      const solidMesh = new THREE.Mesh(geo, mat);
      worldGroup.add(solidMesh);
      solidMeshRef.current = solidMesh;
    }

    if (waterQuads > 0) {
      const wPos = new Float32Array(waterQuads * 4 * 3);
      const wCol = new Uint8Array(waterQuads * 4 * 3);
      const wIdx = new Uint32Array(waterQuads * 6);
      let vOff = 0;
      let iOff = 0;

      for (let gz = 0; gz < span; gz += 1) {
        const wz = minWz + gz;
        for (let gx = 0; gx < span; gx += 1) {
          const ci = gz * span + gx;
          if (!validMask[ci] || !waterMask[ci]) continue;
          const wx = minWx + gx;
          const wy = waterTop[ci];
          const r = rgbs[ci * 3];
          const g = rgbs[ci * 3 + 1];
          const b = rgbs[ci * 3 + 2];
          const vb = vOff * 3;
          wPos[vb] = wx; wPos[vb + 1] = wy; wPos[vb + 2] = wz + 1;
          wPos[vb + 3] = wx + 1; wPos[vb + 4] = wy; wPos[vb + 5] = wz + 1;
          wPos[vb + 6] = wx + 1; wPos[vb + 7] = wy; wPos[vb + 8] = wz;
          wPos[vb + 9] = wx; wPos[vb + 10] = wy; wPos[vb + 11] = wz;
          for (let k = 0; k < 4; k += 1) {
            wCol[vb + k * 3] = r;
            wCol[vb + k * 3 + 1] = g;
            wCol[vb + k * 3 + 2] = b;
          }
          wIdx[iOff] = vOff;
          wIdx[iOff + 1] = vOff + 1;
          wIdx[iOff + 2] = vOff + 2;
          wIdx[iOff + 3] = vOff;
          wIdx[iOff + 4] = vOff + 2;
          wIdx[iOff + 5] = vOff + 3;
          vOff += 4;
          iOff += 6;
        }
      }
      const wGeo = new THREE.BufferGeometry();
      wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
      wGeo.setAttribute('color', new THREE.BufferAttribute(wCol, 3, true));
      wGeo.setIndex(new THREE.BufferAttribute(wIdx, 1));
      wGeo.computeVertexNormals();
      const wMat = new THREE.MeshLambertMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.74,
      });
      const wMesh = new THREE.Mesh(wGeo, wMat);
      worldGroup.add(wMesh);
    }

    // Subtle Chunk Grid Overlay when showGrid is ON
    if (showGrid) {
      const gridHelper = new THREE.GridHelper(span, Math.floor(span / 16), 0x2dd4bf, 0x1e3a34);
      gridHelper.position.set(
        Math.floor(buildOrigin.x / 16) * 16,
        62.1,
        Math.floor(buildOrigin.z / 16) * 16,
      );
      const gm = gridHelper.material as THREE.Material;
      gm.transparent = true;
      gm.opacity = 0.25;
      worldGroup.add(gridHelper);
    }
  }, [
    buildOrigin,
    dimension,
    source,
    mode,
    exploredRegions,
    regionSet,
    meshVer,
    showGrid,
    ensureRegionBundle,
    recomputeStatus,
  ]);

  // Build 3D Overlays: Player Heads, Trails, Waypoints, Beds/Deaths, Ledger Pins
  useEffect(() => {
    const overlayGroup = overlayGroupRef.current;
    if (!overlayGroup) return;
    disposeObject3D(overlayGroup);
    pickTargetsRef.current = [];

    const sampleY = sampleTerrainYRef.current;

    // 1. Player Trails (3D Elevation Polylines)
    if (showTrails && trails) {
      for (const [playerKey, pts] of Object.entries(trails)) {
        if (hiddenTrailPlayers[playerKey]) continue;
        if (!Array.isArray(pts) || pts.length < 2) continue;
        const dimPts = pts.filter((pt) => normalizeMapDimension(pt.dim) === dimension);
        if (dimPts.length < 2) continue;

        const colorHex = pickPlayerTrailColor(playerKey);
        const isFocus = !highlightedPlayer || highlightedPlayer === playerKey;
        const verts: number[] = [];
        for (const pt of dimPts) {
          const py = Math.max(pt.y, sampleY(pt.x, pt.z)) + 0.75;
          verts.push(pt.x + 0.5, py, pt.z + 0.5);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        const mat = new THREE.LineBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: isFocus ? 0.95 : 0.3,
        });
        overlayGroup.add(new THREE.Line(geo, mat));
      }
    }

    // 2. Waypoints (3D Light Pillars + Floating Diamond Pin)
    if (showWaypoints) {
      for (const wp of dimWaypoints) {
        const wy = Math.max(wp.y, sampleY(wp.x, wp.z));
        const wpCol = new THREE.Color(wp.color || '#f59e0b');
        const beamGeo = new THREE.CylinderGeometry(0.28, 0.28, 22, 10);
        const beamMat = new THREE.MeshBasicMaterial({
          color: wpCol,
          transparent: true,
          opacity: 0.42,
        });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(wp.x + 0.5, wy + 11, wp.z + 0.5);
        overlayGroup.add(beam);

        const diaGeo = new THREE.OctahedronGeometry(1.6, 0);
        const diaMat = new THREE.MeshLambertMaterial({ color: wpCol, emissive: wpCol, emissiveIntensity: 0.45 });
        const dia = new THREE.Mesh(diaGeo, diaMat);
        dia.position.set(wp.x + 0.5, wy + 23, wp.z + 0.5);
        overlayGroup.add(dia);
        pickTargetsRef.current.push({ object: dia, kind: 'waypoint', payload: wp });

        const tex = makeTextPillTexture(wp.name, `(${Math.round(wp.x)}, ${Math.round(wp.y)}, ${Math.round(wp.z)})`, wp.color || '#f59e0b', true);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
        sp.scale.set(18, 4.5, 1);
        sp.position.set(wp.x + 0.5, wy + 27.5, wp.z + 0.5);
        sp.renderOrder = 20;
        overlayGroup.add(sp);
      }
    }

    // 3. Beds & Deaths
    if (showBedsDeaths) {
      for (const pl of allPlayers) {
        if (pl.spawn_pos && normalizeMapDimension(pl.spawn_pos.dimension) === dimension) {
          const sx = pl.spawn_pos.x;
          const sz = pl.spawn_pos.z;
          const sy = Math.max(pl.spawn_pos.y, sampleY(sx, sz)) + 2;
          const bedGeo = new THREE.BoxGeometry(1.4, 0.9, 2.2);
          const bedMat = new THREE.MeshLambertMaterial({ color: 0x059669 });
          const bed = new THREE.Mesh(bedGeo, bedMat);
          bed.position.set(sx + 0.5, sy, sz + 0.5);
          overlayGroup.add(bed);
        }
        if (pl.death_pos && normalizeMapDimension(pl.death_pos.dimension) === dimension) {
          const dx = pl.death_pos.x;
          const dz = pl.death_pos.z;
          const dy = Math.max(pl.death_pos.y, sampleY(dx, dz)) + 3;
          const tex = makeTextPillTexture(`✕ ${pl.name}`, 'Death', '#fb7185', false);
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
          sp.scale.set(16, 4, 1);
          sp.position.set(dx + 0.5, dy + 4, dz + 0.5);
          sp.renderOrder = 18;
          overlayGroup.add(sp);
        }
      }
    }

    // 4. Ledger Pins
    for (const ev of dimLedgerEvents) {
      const ey = Math.max(ev.y, sampleY(ev.x, ev.z)) + 1.4;
      const isBreak = ev.action.includes('break') || ev.action.includes('kill') || ev.action.includes('remove');
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 8, 8),
        new THREE.MeshBasicMaterial({
          color: ev.rolled_back ? 0x94a3b8 : isBreak ? 0xf43f5e : 0x38bdf8,
        }),
      );
      dot.position.set(ev.x + 0.5, ey, ev.z + 0.5);
      overlayGroup.add(dot);
    }

    // 5. Player 3D Beacons + Heads + Floating Coordinate Tag
    for (const pl of dimPlayers) {
      const baseY = Math.max(pl.y, sampleY(pl.x, pl.z));
      const stemMat = new THREE.MeshBasicMaterial({
        color: pl.color,
        transparent: true,
        opacity: pl.online ? 0.8 : 0.4,
      });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 11, 8), stemMat);
      stem.position.set(pl.x + 0.5, baseY + 5.5, pl.z + 0.5);
      overlayGroup.add(stem);

      // Head avatar billboard
      const url = getPlayerHeadUrl(pl.name, pl.bedrock);
      let headTex = url ? headTexCacheRef.current.get(url) : undefined;
      if (!headTex) {
        headTex = makeFallbackHeadTexture(pl.name, pl.color);
        if (url) {
          const loader = new THREE.TextureLoader();
          loader.setCrossOrigin('anonymous');
          loader.load(
            url,
            (loaded) => {
              loaded.colorSpace = THREE.SRGBColorSpace;
              loaded.magFilter = THREE.NearestFilter;
              headTexCacheRef.current.set(url, loaded);
              setMeshVer((v) => v + 1);
            },
            undefined,
            () => {
              // keep fallback texture
            },
          );
        }
      }
      const headSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: headTex, transparent: true }),
      );
      const sz = pl.online ? 5.2 : 4.0;
      headSprite.scale.set(sz, sz, 1);
      headSprite.position.set(pl.x + 0.5, baseY + 12.5, pl.z + 0.5);
      headSprite.renderOrder = 22;
      overlayGroup.add(headSprite);
      pickTargetsRef.current.push({ object: headSprite, kind: 'player', payload: pl });

      const tagTex = makeTextPillTexture(
        `${pl.name}${pl.online ? ' ●' : ''}`,
        `(${Math.round(pl.x)}, ${Math.round(pl.y)}, ${Math.round(pl.z)})`,
        pl.color,
        pl.online,
      );
      const tagSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: false }),
      );
      tagSprite.scale.set(20, 5, 1);
      tagSprite.position.set(pl.x + 0.5, baseY + 18, pl.z + 0.5);
      tagSprite.renderOrder = 25;
      overlayGroup.add(tagSprite);
      pickTargetsRef.current.push({ object: tagSprite, kind: 'player', payload: pl });
    }
  }, [
    allPlayers,
    dimPlayers,
    dimWaypoints,
    dimLedgerEvents,
    trails,
    dimension,
    showTrails,
    showWaypoints,
    showBedsDeaths,
    hiddenTrailPlayers,
    highlightedPlayer,
    meshVer,
  ]);

  // 3D Wireframe Cube Reticle for Selected Block
  useEffect(() => {
    const reticle = reticleGroupRef.current;
    if (!reticle) return;
    disposeObject3D(reticle);
    if (!selectedCoord) return;

    const ry = (selectedCoord.y ?? sampleTerrainYRef.current(selectedCoord.x, selectedCoord.z) - 1) + 0.5;
    const box = new THREE.BoxGeometry(1.12, 1.12, 1.12);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    const wire = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x2dd4bf }),
    );
    wire.position.set(selectedCoord.x + 0.5, ry, selectedCoord.z + 0.5);
    reticle.add(wire);
  }, [selectedCoord]);

  // Pointer click / hover raycast on 3D blocks + markers
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);

  const raycastWorld = (clientX: number, clientY: number) => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    if (!renderer || !camera) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);

    if (pickTargetsRef.current.length > 0) {
      const targetObjs = pickTargetsRef.current.map((t) => t.object);
      const markerHits = raycaster.intersectObjects(targetObjs, false);
      if (markerHits.length > 0) {
        const hitObj = markerHits[0].object;
        const entry = pickTargetsRef.current.find((t) => t.object === hitObj);
        if (entry) return { type: entry.kind, payload: entry.payload };
      }
    }

    if (solidMeshRef.current) {
      const hits = raycaster.intersectObject(solidMeshRef.current, false);
      if (hits.length > 0) {
        const h = hits[0];
        const norm = h.face?.normal ?? new THREE.Vector3(0, 1, 0);
        const bx = Math.floor(h.point.x - norm.x * 0.05);
        const bz = Math.floor(h.point.z - norm.z * 0.05);
        return { type: 'block' as const, x: bx, z: bz };
      }
    }
    return null;
  };

  const resetTilt45 = () => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    const t = controls.target;
    camera.position.set(t.x - 86, t.y + 84, t.z + 86);
    controls.update();
  };

  const resetTopAngle = () => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    const t = controls.target;
    camera.position.set(t.x, t.y + 155, t.z + 14);
    controls.update();
  };

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center p-6 text-center bg-[#090d0c] text-[#eef2f0]">
        <div className="max-w-sm space-y-2">
          <AlertTriangle className="h-6 w-6 text-amber-400 mx-auto" />
          <div className="text-sm font-bold">3D View Unavailable</div>
          <p className="text-xs text-[#94a39c]">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full bg-[#090d0c]"
      data-swipe-ignore="true"
      onPointerDown={(e) => {
        downPosRef.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const hit = raycastWorld(e.clientX, e.clientY);
        if (hit && hit.type === 'block') {
          onHoverWorld({ x: hit.x, z: hit.z });
        } else if (!hit) {
          onHoverWorld(null);
        }
      }}
      onPointerUp={(e) => {
        const down = downPosRef.current;
        downPosRef.current = null;
        if (!down) return;
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) return;
        const hit = raycastWorld(e.clientX, e.clientY);
        if (!hit) return;
        if (hit.type === 'player') {
          onSelectPlayer(hit.payload as WorldMap3DPlayer);
        } else if (hit.type === 'waypoint') {
          onSelectWaypoint(hit.payload as WorldMap3DWaypoint);
        } else if (hit.type === 'block') {
          onInspectBlock(hit.x, hit.z);
        }
      }}
    >
      <div ref={mountRef} data-swipe-ignore="true" className="w-full h-full" />

      {/* Top-Right 3D Camera Controls */}
      <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
        <button
          type="button"
          onClick={() => setTouchMode((m) => (m === 'orbit' ? 'pan' : 'orbit'))}
          title={touchMode === 'orbit' ? '1-Finger Orbit (tap to switch to Pan)' : '1-Finger Pan (tap to switch to Orbit)'}
          className={`h-9 px-2.5 inline-flex items-center gap-1 rounded-xl border text-[11px] font-bold backdrop-blur-md shadow-lg active:scale-95 transition-all ${
            touchMode === 'pan'
              ? 'border-teal-400/50 bg-teal-950/90 text-teal-200'
              : 'border-white/15 bg-[#0b110f]/88 text-[#eef2f0] hover:bg-[#172320]'
          }`}
        >
          {touchMode === 'orbit' ? <Orbit className="h-3.5 w-3.5" /> : <Hand className="h-3.5 w-3.5" />}
          <span>{touchMode === 'orbit' ? 'Orbit' : 'Pan'}</span>
        </button>

        <button
          type="button"
          onClick={resetTilt45}
          title="Angled 3D View (45°)"
          className="h-9 px-2.5 inline-flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#0b110f]/88 backdrop-blur-md text-[11px] font-bold text-[#eef2f0] hover:bg-[#172320] active:scale-95 shadow-lg"
        >
          <Move3D className="h-3.5 w-3.5" />
          <span>45°</span>
        </button>

        <button
          type="button"
          onClick={resetTopAngle}
          title="High Isometric Top View"
          className="h-9 px-2.5 inline-flex items-center justify-center rounded-xl border border-white/15 bg-[#0b110f]/88 backdrop-blur-md text-[11px] font-bold text-[#eef2f0] hover:bg-[#172320] active:scale-95 shadow-lg"
        >
          Top
        </button>

        <button
          type="button"
          onClick={() => {
            onStopFollow();
            const controls = controlsRef.current;
            const camera = cameraRef.current;
            if (controls && camera) {
              controls.target.set(0, 66, 0);
              camera.position.set(-86, 152, 96);
              controls.update();
            }
            setBuildOrigin({ x: 0, z: 0 });
          }}
          title="Center 3D View on World Spawn (0, 0)"
          aria-label="Center 3D view on world spawn"
          className="h-9 w-full flex items-center justify-center rounded-xl border border-white/15 bg-[#0b110f]/88 backdrop-blur-md text-amber-300 hover:bg-[#172320] active:scale-95 shadow-lg"
        >
          <Compass className="h-4 w-4" />
        </button>
      </div>

      {/* Loading / Diagnostic / Legacy Colab Pill */}
      {(tileStatus.loadingCount > 0 || tileStatus.errorMsg || tileStatus.synthRelief) && (
        <div className="pointer-events-auto absolute bottom-3 right-3 max-w-[min(90vw,340px)] z-10 flex flex-col items-end gap-1.5">
          {tileStatus.loadingCount > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-teal-400/35 bg-[#0b110f]/90 backdrop-blur-md px-2.5 py-1 text-[11px] font-mono text-teal-200 shadow-lg">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-400" />
              <span>Streaming 3D terrain chunks...</span>
            </div>
          )}
          {tileStatus.errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/90 backdrop-blur-md px-3 py-2 text-[11px] text-rose-200 shadow-lg space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                <span>3D / Tile Load Issue ({formatDimension(dimension)})</span>
              </div>
              <div className="text-[10.5px] opacity-90">{tileStatus.errorMsg}</div>
              <button
                type="button"
                onClick={() => {
                  bundleCacheRef.current.clear();
                  setMeshVer((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2 py-0.5 text-[10.5px] font-bold"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Retry Tiles</span>
              </button>
            </div>
          )}
          {tileStatus.synthRelief && !tileStatus.errorMsg && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-950/88 backdrop-blur-md px-2.5 py-1.5 text-[10.5px] text-amber-200 shadow-lg">
              Synthesized 3D relief — re-run updated <code className="font-mono font-semibold">UI_Minecraft_Server_Launcher.ipynb</code> in Colab for exact block Y heights.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
