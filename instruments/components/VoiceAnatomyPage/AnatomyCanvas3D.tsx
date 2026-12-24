import { toolAsset } from '../../assets';
import { createFrameLimiter, mobileBudget } from '../../../src/mobile';
import { useEffect, useRef, useState } from 'react';
import { LoadingPanel } from '../../../src/react/Loading';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ANATOMY_STRUCTURES } from './constants';
import { createArticulatedLipGeometries } from './lipGeometry';
import type { AnatomyLayerKey, AnatomyStructureDef, CameraFocus, VoiceAnatomyState } from './types';

interface AnatomyCanvas3DProps {
  state: VoiceAnatomyState;
  cameraSnapNonce: number;
  isDarkTheme: boolean;
  hoveredStructureId: string | null;
  pinnedStructureId: string | null;
  onHoverStructure: (id: string | null) => void;
  onTogglePinStructure: (id: string | null) => void;
  calloutElRef: React.RefObject<HTMLDivElement | null>;
  chipRefs: React.MutableRefObject<Partial<Record<string, HTMLButtonElement | null>>>;
  interactive?: boolean;
  modelUrl?: string;
}

const CAMERA_PRESETS: Record<CameraFocus, { pos: [number, number, number]; target: [number, number, number] }> = {
  // Centered crown-to-diaphragm overview at slightly reduced scale, clearing left/top UI cleanly
  general: { pos: [14.1, 0.08, 2.35], target: [0.0, 0.02, 0.24] },
  larynx: { pos: [2.35, 0.88, 0.45], target: [0.0, 0.78, 0.02] },
  profile: { pos: [4.85, 1.32, 0.98], target: [0.0, 1.24, 0.48] },
  top: { pos: [0.02, 2.38, 0.08], target: [0.0, 0.88, 0.02] },
};

function createSoftAirSpriteTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const isCompactMobileScreen = () =>
  typeof window !== 'undefined' && window.innerWidth < 768;

const getDefaultModelUrl = () => {
  return toolAsset(window.innerWidth < 1024 ? 'models/bp3d_voice_preview.glb' : 'models/bp3d_voice.glb');
};

const getCameraPreset = (focus: CameraFocus, isMobile: boolean) => {
  if (isMobile && focus === 'general') {
    return {
      pos: [10.3, 0.56, 1.76] as [number, number, number],
      target: [0.0, 0.45, 0.05] as [number, number, number],
    };
  }
  return CAMERA_PRESETS[focus];
};

/**
 * Computes per-vertex anatomical attachment weights (aLarynxWeight, aJawWeight)
 * per connected muscle bundle of BodyParts3D Neck_suspension:
 * - Infrahyoid (sternum -> hyoid/thyroid): sternum pinned (0), larynx end moves (1)
 * - Thyrohyoid: moves solidly with larynx (1)
 * - Stylohyoid / post. digastric: skull base pinned (0), hyoid end moves (1)
 * - Anterior suprahyoid (mylohyoid/geniohyoid): chin/mandible end stays glued to jaw (aJawWeight=1),
 *   hyoid end stays glued to hyoid (aLarynxWeight=1) so muscles shorten/elongate naturally.
 */
function attachNeckSuspensionWeights(
  neckGeo: THREE.BufferGeometry,
  mandibleGeo?: THREE.BufferGeometry,
  hyoidGeo?: THREE.BufferGeometry
): void {
  const posAttr = neckGeo.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!posAttr) return;
  const nPts = posAttr.count;
  const pos = posAttr.array as Float32Array;
  const idxAttr = neckGeo.getIndex();

  const parent = new Int32Array(nPts);
  for (let i = 0; i < nPts; i++) parent[i] = i;
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const unite = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };

  if (idxAttr) {
    const idx = idxAttr.array;
    for (let i = 0; i + 2 < idx.length; i += 3) {
      unite(idx[i], idx[i + 1]);
      unite(idx[i + 1], idx[i + 2]);
    }
  } else {
    for (let i = 0; i + 2 < nPts; i += 3) {
      unite(i, i + 1);
      unite(i + 1, i + 2);
    }
  }

  const comps = new Map<number, number[]>();
  for (let i = 0; i < nPts; i++) {
    const r = find(i);
    let arr = comps.get(r);
    if (!arr) {
      arr = [];
      comps.set(r, arr);
    }
    arr.push(i);
  }

  const samplePts = (geo?: THREE.BufferGeometry, step = 2): number[] => {
    const out: number[] = [];
    const a = geo?.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (!a) return out;
    for (let i = 0; i < a.count; i += step) {
      out.push(a.getX(i), a.getY(i), a.getZ(i));
    }
    return out;
  };
  const mandSamples = samplePts(mandibleGeo, 3);
  const hyoidSamples = samplePts(hyoidGeo, 1);

  const minSqDist = (vx: number, vy: number, vz: number, pts: number[]) => {
    let best = 1e9;
    for (let j = 0; j < pts.length; j += 3) {
      const dx = vx - pts[j];
      const dy = vy - pts[j + 1];
      const dz = vz - pts[j + 2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  };

  const wLarynx = new Float32Array(nPts);
  const wJaw = new Float32Array(nPts);

  for (const verts of comps.values()) {
    let minY = 9;
    let maxY = -9;
    let maxZ = -9;
    for (const i of verts) {
      const y = pos[i * 3 + 1];
      const z = pos[i * 3 + 2];
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }
    const spanY = Math.max(0.02, maxY - minY);

    if (minY < -0.3) {
      // Infrahyoid muscles (sternum -> hyoid/thyroid)
      for (const i of verts) {
        const y = pos[i * 3 + 1];
        wLarynx[i] = Math.max(0, Math.min(1, (y - minY) / spanY));
      }
    } else if (minY >= -0.06 && maxY <= 0.31) {
      // Thyrohyoid muscle: wholly inside moving larynx assembly
      for (const i of verts) wLarynx[i] = 1;
    } else if (maxY > 0.7) {
      // Stylohyoid & posterior digastric: skull base pinned (0) -> hyoid moves (1)
      for (const i of verts) {
        const y = pos[i * 3 + 1];
        wLarynx[i] = Math.max(0, Math.min(1, (maxY - y) / spanY));
      }
    } else if (maxZ > 1.42 && mandSamples.length > 0 && hyoidSamples.length > 0) {
      // Anterior suprahyoid fan (mylohyoid + geniohyoid): pinned to inner mandible/chin <-> hyoid bone
      for (const i of verts) {
        const vx = pos[i * 3];
        const vy = pos[i * 3 + 1];
        const vz = pos[i * 3 + 2];
        const dMand = minSqDist(vx, vy, vz, mandSamples);
        const dHyoid = minSqDist(vx, vy, vz, hyoidSamples);
        const wl = dMand / (dMand + dHyoid + 1e-5);
        wLarynx[i] = wl;
        wJaw[i] = 1 - wl;
      }
    } else {
      for (const i of verts) wLarynx[i] = 0.5;
    }
  }

  neckGeo.setAttribute('aLarynxWeight', new THREE.BufferAttribute(wLarynx, 1));
  neckGeo.setAttribute('aJawWeight', new THREE.BufferAttribute(wJaw, 1));
}

/**
 * Cleans internal mouth-slit bridging micro-triangles on Skin_body so the head silhouette opens
 * into a genuine anatomical mouth aperture where articulated Lips attach, and solves a smooth
 * inverse-distance harmonic Laplace TMJ weight field (`aJawWeight`) to prevent chin spikes/artifacts.
 */
function prepareSkinMouthAndJawWeights(skinGeo: THREE.BufferGeometry): void {
  const posAttr = skinGeo.getAttribute('position') as THREE.BufferAttribute | undefined;
  const idxAttr = skinGeo.getIndex();
  if (!posAttr || !idxAttr) return;

  const nPts = posAttr.count;
  const pos = posAttr.array as Float32Array;
  const rawIdx = idxAttr.array;

  const keptIndices: number[] = [];
  for (let i = 0; i + 2 < rawIdx.length; i += 3) {
    const a = rawIdx[i];
    const b = rawIdx[i + 1];
    const c = rawIdx[i + 2];
    const ay = pos[a * 3 + 1];
    const by = pos[b * 3 + 1];
    const cy = pos[c * 3 + 1];
    const avgZ = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    const maxAbsX = Math.max(Math.abs(pos[a * 3]), Math.abs(pos[b * 3]), Math.abs(pos[c * 3]));
    const minY = Math.min(ay, by, cy);
    const maxY = Math.max(ay, by, cy);
    const isSlitBridge = avgZ > 1.7 && maxAbsX < 0.26 && minY < 0.565 && maxY > 0.562;
    const isTinySlitWall = avgZ > 1.74 && maxAbsX < 0.255 && minY >= 0.557 && maxY <= 0.567;
    if (isSlitBridge || isTinySlitWall) continue;
    keptIndices.push(a, b, c);
  }
  skinGeo.setIndex(keptIndices);
  skinGeo.computeVertexNormals();

  // Inverse-distance flat adjacency arrays for fast zero-GC Gauss-Seidel chin-to-neck blend
  const deg = new Uint16Array(nPts);
  for (let i = 0; i + 2 < keptIndices.length; i += 3) {
    deg[keptIndices[i]]++;
    deg[keptIndices[i + 1]]++;
    deg[keptIndices[i + 2]]++;
  }
  const off = new Int32Array(nPts + 1);
  for (let i = 0; i < nPts; i++) off[i + 1] = off[i] + deg[i] * 2;
  const maxEdges = off[nPts];
  const nbrIdx = new Int32Array(maxEdges);
  const nbrWt = new Float32Array(maxEdges);
  const fillCnt = new Uint16Array(nPts);

  const addUndirectedEdge = (u: number, v: number, wt: number) => {
    const startU = off[u];
    const lenU = fillCnt[u];
    let foundU = false;
    for (let j = 0; j < lenU; j++) {
      if (nbrIdx[startU + j] === v) {
        nbrWt[startU + j] = wt;
        foundU = true;
        break;
      }
    }
    if (!foundU) {
      nbrIdx[startU + lenU] = v;
      nbrWt[startU + lenU] = wt;
      fillCnt[u] = lenU + 1;
    }

    const startV = off[v];
    const lenV = fillCnt[v];
    let foundV = false;
    for (let j = 0; j < lenV; j++) {
      if (nbrIdx[startV + j] === u) {
        nbrWt[startV + j] = wt;
        foundV = true;
        break;
      }
    }
    if (!foundV) {
      nbrIdx[startV + lenV] = u;
      nbrWt[startV + lenV] = wt;
      fillCnt[v] = lenV + 1;
    }
  };

  for (let i = 0; i + 2 < keptIndices.length; i += 3) {
    const a = keptIndices[i];
    const b = keptIndices[i + 1];
    const c = keptIndices[i + 2];
    const pairs: [number, number][] = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (const [u, v] of pairs) {
      const d = Math.hypot(
        pos[u * 3] - pos[v * 3],
        pos[u * 3 + 1] - pos[v * 3 + 1],
        pos[u * 3 + 2] - pos[v * 3 + 2]
      );
      addUndirectedEdge(u, v, 1 / (d + 0.008));
    }
  }

  const fixedZero = new Uint8Array(nPts);
  const fixedOne = new Uint8Array(nPts);
  const w = new Float32Array(nPts);

  for (let i = 0; i < nPts; i++) {
    const ax = Math.abs(pos[i * 3]);
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    if (y > 0.74 || y < -0.52 || z < 0.85) {
      fixedZero[i] = 1;
      w[i] = 0;
    } else if (y >= 0.5642 && z > 1.72 && ax < 0.225) {
      fixedZero[i] = 1;
      w[i] = 0;
    } else if (y <= 0.564 && y >= 0.12 && z > 1.66 && ax < 0.16) {
      fixedOne[i] = 1;
      w[i] = 1;
    } else {
      w[i] = 0.25;
    }
  }

  for (let iter = 0; iter < 50; iter++) {
    for (let i = 0; i < nPts; i++) {
      if (fixedZero[i] || fixedOne[i]) continue;
      const cnt = fillCnt[i];
      if (cnt === 0) continue;
      const start = off[i];
      let sum = 0;
      let wtSum = 0;
      for (let j = 0; j < cnt; j++) {
        const nb = nbrIdx[start + j];
        const wt = nbrWt[start + j];
        sum += w[nb] * wt;
        wtSum += wt;
      }
      w[i] = sum / wtSum;
    }
  }

  skinGeo.setAttribute('aJawWeight', new THREE.BufferAttribute(w, 1));
}

const NODE_PALETTE: Record<string, { col: number; em: number; op: number; xrOp: number; layer: AnatomyLayerKey; order?: number }> = {
  // Larynx & Suspension
  Hyoid_bone: { col: 0xebe3cf, em: 0x475569, op: 0.94, xrOp: 0.42, layer: 'larynx' },
  Thyroid_cartilage: { col: 0x7dd3fc, em: 0x0369a1, op: 0.88, xrOp: 0.34, layer: 'larynx' },
  Cricoid_cartilage: { col: 0x60a5fa, em: 0x1d4ed8, op: 0.92, xrOp: 0.36, layer: 'larynx' },
  Epiglottis: { col: 0xf59e0b, em: 0x92400e, op: 0.92, xrOp: 0.38, layer: 'larynx' },
  Arytenoid_left: { col: 0xbae6fd, em: 0x0284c7, op: 0.96, xrOp: 0.44, layer: 'larynx' },
  Arytenoid_right: { col: 0xbae6fd, em: 0x0284c7, op: 0.96, xrOp: 0.44, layer: 'larynx' },
  Corniculate_cuneiform: { col: 0xe0f2fe, em: 0x0284c7, op: 0.95, xrOp: 0.4, layer: 'larynx' },
  Vocal_fold_left: { col: 0xfef3c7, em: 0xf59e0b, op: 0.98, xrOp: 0.52, layer: 'larynx' },
  Vocal_fold_right: { col: 0xfef3c7, em: 0xf59e0b, op: 0.98, xrOp: 0.52, layer: 'larynx' },
  Cricothyroid_muscle: { col: 0xe11d48, em: 0x881337, op: 0.9, xrOp: 0.34, layer: 'larynx' },
  Glottal_openers: { col: 0xf43f5e, em: 0x9f1239, op: 0.9, xrOp: 0.34, layer: 'larynx' },
  Glottal_closers: { col: 0xfb7185, em: 0x9f1239, op: 0.9, xrOp: 0.34, layer: 'larynx' },
  Thyroarytenoid_aryepiglottic: { col: 0xd946ef, em: 0x701a75, op: 0.86, xrOp: 0.32, layer: 'larynx' },
  Larynx_membranes: { col: 0x38bdf8, em: 0x0369a1, op: 0.42, xrOp: 0.2, layer: 'larynx', order: 2 },
  Trachea: { col: 0x2dd4bf, em: 0x0f766e, op: 0.86, xrOp: 0.32, layer: 'larynx' },
  // Lungs, Bronchi & Diaphragm
  Bronchi: { col: 0x14b8a6, em: 0x0f766e, op: 0.88, xrOp: 0.34, layer: 'lungs_diaphragm' },
  Lung_left: { col: 0x10b981, em: 0x064e3b, op: 0.64, xrOp: 0.2, layer: 'lungs_diaphragm', order: 2 },
  Lung_right: { col: 0x10b981, em: 0x064e3b, op: 0.64, xrOp: 0.2, layer: 'lungs_diaphragm', order: 2 },
  Diaphragm: { col: 0x0d9488, em: 0x065f46, op: 0.82, xrOp: 0.28, layer: 'lungs_diaphragm' },
  // Tongue, Soft Palate, Pharynx
  Tongue: { col: 0xf43f5e, em: 0x881337, op: 0.94, xrOp: 0.36, layer: 'tongue_palate' },
  Tongue_muscles: { col: 0xbe123c, em: 0x881337, op: 0.88, xrOp: 0.3, layer: 'tongue_palate' },
  Soft_palate: { col: 0xc084fc, em: 0x6b21a8, op: 0.88, xrOp: 0.34, layer: 'tongue_palate' },
  Uvula: { col: 0xd8b4fe, em: 0x6b21a8, op: 0.94, xrOp: 0.38, layer: 'tongue_palate' },
  Pharynx: { col: 0x38bdf8, em: 0x075985, op: 0.34, xrOp: 0.16, layer: 'tongue_palate', order: 2 },
  // Lips, Teeth, Jaw, Palate
  Lips: { col: 0xf472b6, em: 0x9d174d, op: 0.94, xrOp: 0.38, layer: 'lips' },
  Gingiva_upper: { col: 0xf9a8d4, em: 0x9d174d, op: 0.9, xrOp: 0.28, layer: 'teeth_jaw' },
  Gingiva_lower: { col: 0xf9a8d4, em: 0x9d174d, op: 0.9, xrOp: 0.28, layer: 'teeth_jaw' },
  Teeth_upper: { col: 0xf8fafc, em: 0x475569, op: 0.96, xrOp: 0.34, layer: 'teeth_jaw' },
  Teeth_lower: { col: 0xf8fafc, em: 0x475569, op: 0.96, xrOp: 0.34, layer: 'teeth_jaw' },
  Mandible: { col: 0xe6decb, em: 0x334155, op: 0.88, xrOp: 0.26, layer: 'teeth_jaw' },
  Maxilla_palate: { col: 0xfb923c, em: 0x9a3412, op: 0.82, xrOp: 0.28, layer: 'teeth_jaw' },
  // Nasal, Spine, Skull, Ribcage, Neck, Skin
  Nasal_cavity: { col: 0xfacc15, em: 0x854d0e, op: 0.72, xrOp: 0.28, layer: 'nasal' },
  Skull: { col: 0xbcc6d4, em: 0x1e293b, op: 0.12, xrOp: 0.14, layer: 'skull', order: 3 },
  Cervical_spine: { col: 0xd9d2c2, em: 0x334155, op: 0.78, xrOp: 0.26, layer: 'cervical_spine' },
  Thoracic_spine: { col: 0xd9d2c2, em: 0x334155, op: 0.74, xrOp: 0.24, layer: 'thoracic_spine' },
  Cervical_discs: { col: 0x60a5fa, em: 0x1e40af, op: 0.84, xrOp: 0.32, layer: 'discs' },
  Thoracic_discs: { col: 0x60a5fa, em: 0x1e40af, op: 0.84, xrOp: 0.32, layer: 'discs' },
  Ribcage: { col: 0xcbd5e1, em: 0x1e293b, op: 0.24, xrOp: 0.18, layer: 'ribcage', order: 3 },
  Neck_suspension: { col: 0xfb923c, em: 0x7c2d12, op: 0.62, xrOp: 0.22, layer: 'neck_muscles' },
  Skin_body: { col: 0x5ea2e8, em: 0x162944, op: 0.11, xrOp: 0.1, layer: 'skin', order: 5 },
};

export function AnatomyCanvas3D({
  state,
  cameraSnapNonce,
  isDarkTheme,
  hoveredStructureId,
  pinnedStructureId,
  onHoverStructure,
  onTogglePinStructure,
  calloutElRef,
  chipRefs,
  interactive = true,
  modelUrl,
}: AnatomyCanvas3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);

  const leaderSvgRef = useRef<SVGSVGElement | null>(null);
  const leaderPathRef = useRef<SVGPathElement | null>(null);
  const leaderGlowRef = useRef<SVGPathElement | null>(null);
  const leaderDotOuterRef = useRef<SVGCircleElement | null>(null);
  const leaderDotInnerRef = useRef<SVGCircleElement | null>(null);

  const resolvedModelUrl = modelUrl ?? getDefaultModelUrl();
  const stateRef = useRef<VoiceAnatomyState>(state);
  const themeRef = useRef(isDarkTheme);
  const hoveredRef = useRef(hoveredStructureId);
  const pinnedRef = useRef(pinnedStructureId);
  const interactiveRef = useRef(interactive);
  const modelUrlRef = useRef(resolvedModelUrl);
  const lastActivityAtRef = useRef(typeof performance !== 'undefined' ? performance.now() : 0);

  stateRef.current = state;
  themeRef.current = isDarkTheme;
  hoveredRef.current = hoveredStructureId;
  pinnedRef.current = pinnedStructureId;
  interactiveRef.current = interactive;
  modelUrlRef.current = resolvedModelUrl;
  lastActivityAtRef.current = typeof performance !== 'undefined' ? performance.now() : 0;

  const [loadProgress, setLoadProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const camMoveRef = useRef<{ active: boolean; pos: THREE.Vector3; target: THREE.Vector3 }>({
    active: false,
    pos: new THREE.Vector3(...getCameraPreset('general', isCompactMobileScreen()).pos),
    target: new THREE.Vector3(...getCameraPreset('general', isCompactMobileScreen()).target),
  });

  useEffect(() => {
    const cfg = getCameraPreset(state.cameraFocus, isCompactMobileScreen());
    camMoveRef.current = {
      active: true,
      pos: new THREE.Vector3(...cfg.pos),
      target: new THREE.Vector3(...cfg.target),
    };
  }, [state.cameraFocus, cameraSnapNonce]);

  useEffect(() => {
    const host = hostRef.current;
    const overlayContainer = containerRef.current;
    if (!host || !overlayContainer) return;
    setIsLoaded(false);
    setLoadError(false);
    setLoadProgress(0);

    let hostW = host.clientWidth || 840;
    let hostH = host.clientHeight || 680;

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(themeRef.current ? 0x160b0a : 0xf4f1eb);
    scene.background = bgColor;

    const initCamCfg = getCameraPreset(stateRef.current.cameraFocus, isCompactMobileScreen());
    const camera = new THREE.PerspectiveCamera(38, hostW / hostH, 0.08, 45);
    camera.position.set(...initCamCfg.pos);

    const isMobileViewport =
      window.innerWidth < 768 || (window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const budget = isMobileViewport ? mobileBudget() : null;
    const maxDpr = !interactiveRef.current
      ? (isMobileViewport ? 1 : 1.35)
      : (isMobileViewport ? 1.15 : 1.75);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobileViewport,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: isMobileViewport ? 'default' : 'high-performance',
    });
    renderer.setSize(hostW, hostH, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.localClippingEnabled = true;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-label', 'Интерактивная 3D-модель голосового аппарата и лёгких BodyParts3D');
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initCamCfg.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.7;
    controls.maxDistance = 20.0;
    const isInter = interactiveRef.current;
    controls.enabled = isInter;
    controls.enableRotate = isInter;
    controls.enableZoom = isInter;
    controls.enablePan = isInter;
    controls.update();
    controls.addEventListener('start', () => {
      camMoveRef.current.active = false;
      lastActivityAtRef.current = performance.now();
    });
    controls.addEventListener('change', () => {
      lastActivityAtRef.current = performance.now();
    });

    const ambient = new THREE.AmbientLight(0xeef4ff, 0.85);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.65);
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    keyLight.position.set(4.5, 3.2, 3.8);
    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
    fillLight.position.set(-3.2, 0.5, -2.5);
    scene.add(ambient, hemi, keyLight, fillLight);

    // Sagittal cutaway plane keeps x <= 0 (removes patient's +X left half toward camera at +X)
    const sagittalPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);

    // Master container shifting BodyParts3D crown-to-diaphragm center onto Y ~ 0
    const bp3dRoot = new THREE.Group();
    bp3dRoot.position.set(0, 0.85, -1.05);
    scene.add(bp3dRoot);

    // Biomechanical groups
    const larynxAssembly = new THREE.Group();
    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, 0.96, 1.04); // TMJ condyles

    const thyroidPivot = new THREE.Group();
    thyroidPivot.position.set(0, -0.02, 1.0); // cricothyroid joint

    const epiglottisPivot = new THREE.Group();
    epiglottisPivot.position.set(0, 0.14, 1.12);

    const aryLeftPivot = new THREE.Group();
    aryLeftPivot.position.set(0.04, 0.06, 0.99);

    const aryRightPivot = new THREE.Group();
    aryRightPivot.position.set(-0.04, 0.06, 0.99);

    const vocalFoldLeftPivot = new THREE.Group();
    vocalFoldLeftPivot.position.set(0.014, 0.044, 1.08);

    const vocalFoldRightPivot = new THREE.Group();
    vocalFoldRightPivot.position.set(-0.027, 0.044, 1.08);

    const thyroarytenoidPivot = new THREE.Group();
    thyroarytenoidPivot.position.set(-0.007, 0.14, 1.06);

    const pharynxPivot = new THREE.Group();
    pharynxPivot.position.set(0, 0.96, 1.06); // top nasopharynx roof stays anchored cleanly to skull base

    const velumPivot = new THREE.Group();
    velumPivot.position.set(0, 0.76, 1.24);

    const tonguePivot = new THREE.Group();
    tonguePivot.position.set(0, 0.46, 1.38);

    const tracheaPivot = new THREE.Group();
    tracheaPivot.position.set(0, -1.15, 0.93); // carina anchor

    const thoraxBreathPivot = new THREE.Group();
    thoraxBreathPivot.position.set(0, -1.55, 1.04); // pulmonary hilum

    const diaphragmPivot = new THREE.Group();

    larynxAssembly.add(
      thyroidPivot,
      epiglottisPivot,
      aryLeftPivot,
      aryRightPivot,
      vocalFoldLeftPivot,
      vocalFoldRightPivot,
      thyroarytenoidPivot
    );
    bp3dRoot.add(
      larynxAssembly,
      jawPivot,
      pharynxPivot,
      velumPivot,
      tonguePivot,
      tracheaPivot,
      thoraxBreathPivot,
      diaphragmPivot
    );

    const jawSkinUniforms = {
      uJawAngle: { value: 0 },
      uLipRound: { value: 0 },
      uConsClose: { value: 0 },
      uLarynxY: { value: 0 },
    };

    interface LoadedNodeInfo {
      name: string;
      mesh: THREE.Mesh;
      mat: THREE.MeshPhongMaterial;
      baseCol: number;
      baseEm: number;
      baseOp: number;
      xrOp: number;
      isShellOrSemi: boolean;
      layer: AnatomyLayerKey;
      structureId?: string;
    }

    const loadedNodes: LoadedNodeInfo[] = [];
    const vocalFoldNodes: LoadedNodeInfo[] = [];
    const pickableMeshes: THREE.Mesh[] = [];

    // High-resolution volumetric articulated Upper & Lower Lips aligned 1:1 on teeth & cheeks
    const articulatedLips = createArticulatedLipGeometries();
    const lipCfg = NODE_PALETTE.Lips;
    const lipMat = new THREE.MeshPhongMaterial({
      color: lipCfg.col,
      emissive: lipCfg.em,
      emissiveIntensity: 0.26,
      shininess: 48,
      specular: 0x334155,
      transparent: false,
      opacity: 1,
      depthWrite: true,
      side: THREE.DoubleSide,
      clippingPlanes: [sagittalPlane],
    });
    const upperLipMesh = new THREE.Mesh(articulatedLips.upperGeo, lipMat);
    const lowerLipMesh = new THREE.Mesh(articulatedLips.lowerGeo, lipMat);
    for (const lm of [upperLipMesh, lowerLipMesh]) {
      lm.name = 'Lips';
      lm.userData.structureId = 'lips';
      pickableMeshes.push(lm);
      bp3dRoot.add(lm);
      loadedNodes.push({
        name: 'Lips',
        mesh: lm,
        mat: lipMat,
        baseCol: lipCfg.col,
        baseEm: lipCfg.em,
        baseOp: lipCfg.op,
        xrOp: lipCfg.xrOp,
        isShellOrSemi: false,
        layer: 'lips',
        structureId: 'lips',
      });
    }
    const structMap = new Map<string, AnatomyStructureDef>();
    const nodeToStruct = new Map<string, string>();
    for (const st of ANATOMY_STRUCTURES) {
      structMap.set(st.id, st);
      for (const n of st.nodes) nodeToStruct.set(n, st.id);
    }

    const manager = new THREE.LoadingManager();
    manager.setURLModifier(url => url.startsWith('./draco/') ? toolAsset(url.slice(2)) : url);
    const dracoLoader = new DRACOLoader(manager);
    dracoLoader.setDecoderPath('./draco/gltf/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    let isDisposed = false;
    let larynxMeshesReady = false;
    const loadDeadline=window.setTimeout(()=>{if(!isDisposed&&!larynxMeshesReady)setLoadError(true)},20000);
    const lostContext=(event:Event)=>{
      event.preventDefault();
      if(!isDisposed){setIsLoaded(false);setLoadError(true);}
    };
    renderer.domElement.addEventListener('webglcontextlost',lostContext);

    gltfLoader.load(
      modelUrlRef.current,
      (gltf) => {
        if (isDisposed) {
          gltf.scene.traverse((o) => {
            if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry?.dispose();
          });
          return;
        }

        const meshes: THREE.Mesh[] = [];
        const meshByName = new Map<string, THREE.Mesh>();
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            meshes.push(m);
            if (m.name) meshByName.set(m.name, m);
          }
        });

        const neckMesh = meshByName.get('Neck_suspension');
        if (neckMesh?.geometry) {
          attachNeckSuspensionWeights(
            neckMesh.geometry,
            meshByName.get('Mandible')?.geometry,
            meshByName.get('Hyoid_bone')?.geometry
          );
        }
        const skinMesh = meshByName.get('Skin_body');
        if (skinMesh?.geometry) {
          prepareSkinMouthAndJawWeights(skinMesh.geometry);
        }

        for (const m of meshes) {
          const name = m.name;
          if (name === 'Lips') {
            m.geometry?.dispose();
            continue;
          }
          const cfg = NODE_PALETTE[name] ?? {
            col: 0x94a3b8,
            em: 0x1e293b,
            op: 0.78,
            xrOp: 0.28,
            layer: 'larynx' as AnatomyLayerKey,
          };
          const isShell =
            name === 'Skin_body' ||
            name === 'Skull' ||
            name === 'Pharynx' ||
            name === 'Larynx_membranes' ||
            name === 'Ribcage';
          const isSemi = name === 'Lung_left' || name === 'Lung_right';
          const isShellOrSemi = isShell || isSemi;
          const initTransparent = isShellOrSemi || cfg.op < 0.9;

          const mat = new THREE.MeshPhongMaterial({
            color: cfg.col,
            emissive: cfg.em,
            emissiveIntensity: isShell ? 0.14 : 0.25,
            shininess: name.includes('Teeth') ? 72 : isShell ? 22 : 36,
            specular: isShell ? 0x1e293b : 0x334155,
            transparent: initTransparent,
            opacity: initTransparent ? cfg.op : 1,
            depthWrite: !isShellOrSemi,
            side: THREE.DoubleSide,
            clippingPlanes: [sagittalPlane],
          });
          if (name === 'Skin_body') {
            mat.customProgramCacheKey = () => 'bp3d_skin_chin_arc_soft_edges';
            mat.onBeforeCompile = (shader) => {
              shader.uniforms.uJawAngle = jawSkinUniforms.uJawAngle;
              shader.uniforms.uLipRound = jawSkinUniforms.uLipRound;
              shader.uniforms.uConsClose = jawSkinUniforms.uConsClose;
              shader.vertexShader =
                'attribute float aJawWeight;\nuniform float uJawAngle;\nuniform float uLipRound;\nuniform float uConsClose;\nvarying vec3 vSkinPosition;\n' +
                shader.vertexShader.replace(
                  '#include <begin_vertex>',
                  `#include <begin_vertex>
                   vSkinPosition = position;
                   {
                    // True smooth per-vertex TMJ arc using harmonic aJawWeight (zero chin/corner tearing!)
                    vec3 pj = vec3(0.0, 0.96, 1.04);
                    float ang = uJawAngle * (1.0 - uConsClose * 0.78) * clamp(aJawWeight, 0.0, 1.0);
                    float c = cos(ang);
                    float s = sin(ang);
                    float dy = transformed.y - pj.y;
                    float dz = transformed.z - pj.z;
                    transformed.y = pj.y + dy * c - dz * s;
                    transformed.z = pj.z + dy * s + dz * c;

                    float mouthMask = smoothstep(1.62, 1.84, position.z) * (1.0 - smoothstep(0.18, 0.34, abs(position.x))) * smoothstep(0.36, 0.48, position.y) * (1.0 - smoothstep(0.64, 0.75, position.y));
                    if (mouthMask > 0.001) {
                      float posR = max(0.0, uLipRound);
                      transformed.z += posR * 0.105 * mouthMask;
                      transformed.x *= (1.0 - posR * 0.28 * mouthMask + max(0.0, -uLipRound) * 0.08 * mouthMask);
                    }
                  }`
                );
              // Fade the open crop of the source skin mesh without clipping internal structures.
              shader.fragmentShader = 'varying vec3 vSkinPosition;\n' + shader.fragmentShader.replace(
                '#include <color_fragment>',
                `#include <color_fragment>
                 float baseFade = smoothstep(-4.06, -3.2, vSkinPosition.y);
                 float armFade = smoothstep(1.40, 2.08, abs(vSkinPosition.x))
                   * (1.0 - smoothstep(-1.85, -0.75, vSkinPosition.y));
                 diffuseColor.a *= baseFade * (1.0 - armFade);`
              );
            };
          } else if (name === 'Neck_suspension') {
            mat.customProgramCacheKey = () => 'bp3d_neck_muscle_stretch_v2';
            mat.onBeforeCompile = (shader) => {
              shader.uniforms.uLarynxY = jawSkinUniforms.uLarynxY;
              shader.uniforms.uJawAngle = jawSkinUniforms.uJawAngle;
              shader.vertexShader =
                'attribute float aLarynxWeight;\nattribute float aJawWeight;\nuniform float uLarynxY;\nuniform float uJawAngle;\n' +
                shader.vertexShader.replace(
                  '#include <begin_vertex>',
                  `#include <begin_vertex>
                  {
                    // Rotate jaw-attached tips with opening mandible, then stretch smoothly to moving hyoid/thyroid
                    if (aJawWeight > 0.001) {
                      vec3 pj = vec3(0.0, 0.96, 1.04);
                      float jAng = uJawAngle * aJawWeight * 0.88;
                      float c = cos(jAng);
                      float s = sin(jAng);
                      float dy = transformed.y - pj.y;
                      float dz = transformed.z - pj.z;
                      transformed.y = pj.y + dy * c - dz * s;
                      transformed.z = pj.z + dy * s + dz * c;
                    }
                    transformed.y += uLarynxY * aLarynxWeight;
                  }`
                );
            };
          }
          m.material = mat;
          if (cfg.order) m.renderOrder = cfg.order;

          const structureId = nodeToStruct.get(name);
          if (structureId && name !== 'Skin_body') {
            m.userData.structureId = structureId;
            pickableMeshes.push(m);
          }

          // Parent nodes into biomechanical pivots while preserving exact initial BodyParts3D pose
          if (name === 'Mandible' || name === 'Teeth_lower' || name === 'Gingiva_lower') {
            m.position.sub(jawPivot.position);
            jawPivot.add(m);
          } else if (name === 'Thyroid_cartilage') {
            m.position.sub(thyroidPivot.position);
            thyroidPivot.add(m);
          } else if (name === 'Epiglottis') {
            m.position.sub(epiglottisPivot.position);
            epiglottisPivot.add(m);
          } else if (name === 'Arytenoid_left') {
            m.position.sub(aryLeftPivot.position);
            aryLeftPivot.add(m);
          } else if (name === 'Arytenoid_right') {
            m.position.sub(aryRightPivot.position);
            aryRightPivot.add(m);
          } else if (name === 'Vocal_fold_left') {
            m.position.sub(vocalFoldLeftPivot.position);
            vocalFoldLeftPivot.add(m);
          } else if (name === 'Vocal_fold_right') {
            m.position.sub(vocalFoldRightPivot.position);
            vocalFoldRightPivot.add(m);
          } else if (name === 'Thyroarytenoid_aryepiglottic') {
            m.position.sub(thyroarytenoidPivot.position);
            thyroarytenoidPivot.add(m);
          } else if (name === 'Pharynx') {
            m.position.sub(pharynxPivot.position);
            pharynxPivot.add(m);
          } else if (
            name === 'Hyoid_bone' ||
            name === 'Cricoid_cartilage' ||
            name === 'Corniculate_cuneiform' ||
            name === 'Cricothyroid_muscle' ||
            name === 'Glottal_openers' ||
            name === 'Glottal_closers' ||
            name === 'Larynx_membranes'
          ) {
            larynxAssembly.add(m);
          } else if (name === 'Trachea') {
            m.position.sub(tracheaPivot.position);
            tracheaPivot.add(m);
          } else if (name === 'Lung_left' || name === 'Lung_right' || name === 'Bronchi') {
            m.position.sub(thoraxBreathPivot.position);
            thoraxBreathPivot.add(m);
          } else if (name === 'Diaphragm') {
            diaphragmPivot.add(m);
          } else if (name === 'Soft_palate' || name === 'Uvula') {
            m.position.sub(velumPivot.position);
            velumPivot.add(m);
          } else if (name === 'Tongue' || name === 'Tongue_muscles') {
            m.position.sub(tonguePivot.position);
            tonguePivot.add(m);
          } else {
            // Lips & Skin_body stay in bp3dRoot unshifted so their TMJ shader aligns 1:1 with jawPivot
            bp3dRoot.add(m);
          }

          const nodeInfo: LoadedNodeInfo = {
            name,
            mesh: m,
            mat,
            baseCol: cfg.col,
            baseEm: cfg.em,
            baseOp: cfg.op,
            xrOp: cfg.xrOp,
            isShellOrSemi,
            layer: cfg.layer,
            structureId,
          };
          loadedNodes.push(nodeInfo);
          if (name.startsWith('Vocal_fold')) vocalFoldNodes.push(nodeInfo);
        }
        larynxMeshesReady = true;
        clearTimeout(loadDeadline);
        setLoadError(false);
        setIsLoaded(true);
      },
      (xhr) => {
        if (!isDisposed&&xhr.total > 0) setLoadProgress(Math.round((xhr.loaded / xhr.total) * 100));
      },
      (error)=>{
        clearTimeout(loadDeadline);
        if(!isDisposed){console.error('Не удалось загрузить анатомию',error);setLoadError(true);}
      }
    );

    // Airflow particles synced strictly inside BodyParts3D right/left bronchi -> trachea -> glottis -> pharynx -> mouth/nose
    const rightLungCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.58, -2.15, 1.05),
      new THREE.Vector3(-0.36, -1.65, 0.96),
      new THREE.Vector3(-0.14, -1.24, 0.93),
      new THREE.Vector3(-0.01, -1.14, 0.94),
    ]);
    const leftLungCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.58, -2.15, 1.05),
      new THREE.Vector3(0.36, -1.65, 0.96),
      new THREE.Vector3(0.14, -1.24, 0.93),
      new THREE.Vector3(-0.01, -1.14, 0.94),
    ]);
    const tracheaPharynxCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.01, -1.14, 0.94),
      new THREE.Vector3(-0.01, -0.58, 0.96),
      new THREE.Vector3(-0.01, 0.02, 1.05),
      new THREE.Vector3(-0.01, 0.24, 1.05),
    ]);
    // Dual separated nasal airflow paths clearly entering/exiting BOTH nostrils and extending outside face
    const nasalSplineRight = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.015, 0.24, 1.05),
      new THREE.Vector3(-0.025, 0.64, 1.08),
      new THREE.Vector3(-0.045, 0.94, 1.20),
      new THREE.Vector3(-0.085, 1.08, 1.48),
      new THREE.Vector3(-0.105, 0.96, 1.84),
      new THREE.Vector3(-0.125, 0.78, 2.22),
      new THREE.Vector3(-0.145, 0.56, 2.66),
    ]);
    const nasalSplineLeft = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.005, 0.24, 1.05),
      new THREE.Vector3(0.015, 0.64, 1.08),
      new THREE.Vector3(0.035, 0.94, 1.20),
      new THREE.Vector3(0.075, 1.08, 1.48),
      new THREE.Vector3(0.095, 0.96, 1.84),
      new THREE.Vector3(0.115, 0.78, 2.22),
      new THREE.Vector3(0.135, 0.56, 2.66),
    ]);

    const pCount = isMobileViewport ? 340 : 680;
    const pPos = new Float32Array(pCount * 3);
    const pMeta = Array.from({ length: pCount }, (_, i) => {
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.25 + 0.75 * Math.sqrt(Math.random());
      return {
        t: i / pCount + Math.random() * 0.012,
        side: i % 2 === 0 ? -1 : 1, // -1 = right lung (visible in cutaway), +1 = left lung (clipped in cutaway)
        noseSide: i % 4 < 2 ? -1 : 1, // -1 = right nostril (-X), +1 = left nostril (+X)
        jx: (Math.random() - 0.5) * 0.042,
        jy: (Math.random() - 0.5) * 0.026,
        jz: (Math.random() - 0.5) * 0.036,
        sprayX: Math.cos(ang) * rad,
        sprayY: Math.sin(ang) * rad,
        sprayZ: (Math.random() - 0.35) * rad,
      };
    });
    const airSpriteTex = createSoftAirSpriteTexture();
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.145,
      map: airSpriteTex ?? undefined,
      alphaTest: 0.01,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      clippingPlanes: [sagittalPlane],
    });
    const airflowPoints = new THREE.Points(pGeom, pMat);
    bp3dRoot.add(airflowPoints);
    const tmpP = new THREE.Vector3();
    const tmpB1 = new THREE.Vector3();
    const tmpB2 = new THREE.Vector3();
    const tmpB3 = new THREE.Vector3();

    // Raycaster bidirectional hover & click picking
    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    let downXY = { x: 0, y: 0 };

    const pickAtXY = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      ptr.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      const cut = stateRef.current.layers.cutaway;
      for (const h of hits) {
        const mesh = h.object as THREE.Mesh;
        if (!mesh.visible) continue;
        if (cut && h.point.x > 0.002) continue;
        const sid = mesh.userData.structureId as string | undefined;
        if (sid) return sid;
      }
      return null;
    };

    const handleMove = (e: PointerEvent) => {
      const found = pickAtXY(e.clientX, e.clientY);
      renderer.domElement.style.cursor = found ? 'pointer' : 'grab';
      if (found !== hoveredRef.current) {
        hoveredRef.current = found;
        onHoverStructure(found);
      }
    };
    const handleLeave = () => {
      if (hoveredRef.current !== null) {
        hoveredRef.current = null;
        onHoverStructure(null);
      }
    };
    const handleDown = (e: PointerEvent) => {
      downXY = { x: e.clientX, y: e.clientY };
    };
    const handleUp = (e: PointerEvent) => {
      const dx = e.clientX - downXY.x;
      const dy = e.clientY - downXY.y;
      if (dx * dx + dy * dy > 36) return;
      const found = pickAtXY(e.clientX, e.clientY);
      onTogglePinStructure(found);
    };

    const domEl = renderer.domElement;
    if (interactiveRef.current) {
      domEl.addEventListener('pointermove', handleMove);
      domEl.addEventListener('pointerleave', handleLeave);
      domEl.addEventListener('pointerdown', handleDown);
      domEl.addEventListener('pointerup', handleUp);
    } else {
      domEl.style.pointerEvents = 'none';
      domEl.style.touchAction = 'pan-y';
    }

    let animId = 0;
    let isCanvasInView = true;
    let prev = performance.now();
    const frameDue = createFrameLimiter();
    let prevBgHex = -1;
    let prevMode = '';
    let prevStructId: string | null | undefined = undefined;
    let prevLayerBits = -1;
    let prevFalseFolds = -1;
    let prevSoundOn: boolean | null = null;
    let prevNodeCount = -1;
    let prevSvgVisible = false;
    const tmpAnchorWorld = new THREE.Vector3();
    const TRACKED_LAYERS: AnatomyLayerKey[] = [
      'larynx',
      'lungs_diaphragm',
      'tongue_palate',
      'lips',
      'teeth_jaw',
      'nasal',
      'skull',
      'cervical_spine',
      'thoracic_spine',
      'discs',
      'ribcage',
      'neck_muscles',
      'skin',
      'airway',
      'cutaway',
    ];

    const smooth = {
      larynxHeight: stateRef.current.larynxHeight,
      pitchHz: stateRef.current.pitchHz,
      twang: stateRef.current.twang,
      falseFolds: stateRef.current.falseFolds,
      pharynxWidth: stateRef.current.pharynxWidth,
      foldClosure: stateRef.current.foldClosure,
      foldThickness: stateRef.current.foldThickness,
      subglotticPressure: stateRef.current.subglotticPressure,
      jawOpen: stateRef.current.jawOpen,
      tongueX: stateRef.current.tongueX,
      tongueY: stateRef.current.tongueY,
      lipRound: stateRef.current.lipRound,
      velumLowered: stateRef.current.velumLowered,
      consonantPhase: stateRef.current.consonantPhase,
      openMix: stateRef.current.glottis === 'open' ? 1 : 0,
    };

    const animate = () => {
      if (isDisposed || !isCanvasInView || document.hidden) {
        animId = 0;
        return;
      }
      animId = requestAnimationFrame(animate);

      const now = performance.now();
      const st = stateRef.current;
      const isPassiveIdle =
        !camMoveRef.current.active &&
        !st.soundOn &&
        smooth.consonantPhase < 0.01 &&
        now - lastActivityAtRef.current > 450;
      if (budget) {
        const fps = !interactiveRef.current ? 30 : isPassiveIdle ? budget.idle : budget.fps;
        if (!frameDue(now, fps)) return;
      }

      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      const elapsed = now / 1000;

      // Fluid damped easing so switching vocal modes, vowels & sliders glides smoothly
      const k = 1 - Math.exp(-dt * 11);
      const kCons = 1 - Math.exp(-dt * 24);
      smooth.larynxHeight += (st.larynxHeight - smooth.larynxHeight) * k;
      smooth.pitchHz += (st.pitchHz - smooth.pitchHz) * k;
      smooth.twang += (st.twang - smooth.twang) * k;
      smooth.falseFolds += (st.falseFolds - smooth.falseFolds) * k;
      smooth.pharynxWidth += (st.pharynxWidth - smooth.pharynxWidth) * k;
      smooth.foldClosure += (st.foldClosure - smooth.foldClosure) * k;
      smooth.foldThickness += (st.foldThickness - smooth.foldThickness) * k;
      smooth.subglotticPressure += (st.subglotticPressure - smooth.subglotticPressure) * k;
      smooth.jawOpen += (st.jawOpen - smooth.jawOpen) * k;
      smooth.tongueX += (st.tongueX - smooth.tongueX) * k;
      smooth.tongueY += (st.tongueY - smooth.tongueY) * k;
      smooth.lipRound += (st.lipRound - smooth.lipRound) * k;
      smooth.velumLowered += (st.velumLowered - smooth.velumLowered) * k;
      smooth.consonantPhase += (st.consonantPhase - smooth.consonantPhase) * kCons;
      smooth.openMix += ((st.glottis === 'open' ? 1 : 0) - smooth.openMix) * k;

      const mode = st.viewMode;
      const cut = st.layers.cutaway;
      const activeStructId = hoveredRef.current ?? pinnedRef.current;

      // View mode backdrop & particle tint (zero allocations per frame)
      const targetBgHex =
        mode === 'neon'
          ? 0x060911
          : mode === 'xray'
            ? 0x070d16
            : themeRef.current
              ? 0x160b0a
              : 0x101725;
      if (targetBgHex !== prevBgHex) {
        prevBgHex = targetBgHex;
        bgColor.setHex(targetBgHex);
      }
      if (mode !== prevMode) {
        if (mode === 'neon') {
          pMat.color.setHex(0xf472b6);
          pMat.opacity = 0.94;
        } else if (mode === 'xray') {
          pMat.color.setHex(0x7dd3fc);
          pMat.opacity = 0.95;
        } else {
          pMat.color.setHex(0x38bdf8);
          pMat.opacity = 0.84;
        }
      }

      sagittalPlane.constant = cut ? 0.0 : 10.0;

      if (camMoveRef.current.active) {
        camera.position.lerp(camMoveRef.current.pos, 0.1);
        controls.target.lerp(camMoveRef.current.target, 0.1);
        if (
          camera.position.distanceTo(camMoveRef.current.pos) < 0.015 &&
          controls.target.distanceTo(camMoveRef.current.target) < 0.015
        ) {
          camMoveRef.current.active = false;
        }
      }
      controls.update();

      // Apply layer toggles, view mode & active structure glow only when visual inputs change
      let layerBits = 0;
      for (let b = 0; b < TRACKED_LAYERS.length; b++) {
        if (st.layers[TRACKED_LAYERS[b]]) layerBits |= 1 << b;
      }
      const matsDirty =
        mode !== prevMode ||
        activeStructId !== prevStructId ||
        layerBits !== prevLayerBits ||
        st.falseFolds !== prevFalseFolds ||
        st.soundOn !== prevSoundOn ||
        loadedNodes.length !== prevNodeCount;

      const audioPulse = st.soundOn ? 0.16 * Math.sin(elapsed * 22) : 0;
      if (matsDirty) {
        prevMode = mode;
        prevStructId = activeStructId;
        prevLayerBits = layerBits;
        prevFalseFolds = st.falseFolds;
        prevSoundOn = st.soundOn;
        prevNodeCount = loadedNodes.length;

        const def = activeStructId ? structMap.get(activeStructId) : undefined;
        for (const n of loadedNodes) {
          n.mesh.visible = st.layers[n.layer];
          const isSel = Boolean(activeStructId && n.structureId === activeStructId);
          const isDimmed = Boolean(activeStructId && !isSel && n.layer !== 'skin' && n.layer !== 'skull');

          n.mat.wireframe = mode === 'neon' && n.name !== 'Vocal_fold_left' && n.name !== 'Vocal_fold_right';

          let targetOp = mode === 'xray' ? n.xrOp : n.baseOp;
          if (n.name === 'Skull') {
            targetOp = mode === 'neon' ? 0.04 : mode === 'xray' ? 0.11 : 0.09;
          } else if (n.name === 'Skin_body') {
            targetOp = mode === 'neon' ? 0.07 : mode === 'xray' ? 0.09 : 0.11;
          } else if (isSel) {
            targetOp = Math.min(0.98, targetOp + 0.24);
          } else if (isDimmed) {
            targetOp = Math.max(0.08, targetOp * 0.35);
          }

          const needTransparent = n.isShellOrSemi || targetOp < 0.9;
          if (n.mat.transparent !== needTransparent) {
            n.mat.transparent = needTransparent;
            n.mat.needsUpdate = true;
          }
          n.mat.opacity = needTransparent ? targetOp : 1;

          if (isSel && def) {
            n.mat.emissive.setHex(def.emissiveHex);
            n.mat.emissiveIntensity = mode === 'xray' ? 1.25 : 0.92;
          } else if (n.name === 'Thyroarytenoid_aryepiglottic' || n.name === 'Glottal_closers') {
            n.mat.emissive.setHex(st.falseFolds > 45 ? 0xf43f5e : n.baseEm);
            n.mat.emissiveIntensity =
              (isDimmed ? 0.12 : mode === 'neon' ? 0.64 : mode === 'xray' ? 0.44 : 0.24) +
              (st.falseFolds / 100) * (st.falseFolds > 45 ? 0.55 : 0.12);
          } else {
            n.mat.emissive.setHex(n.baseEm);
            const baseEm =
              n.name.startsWith('Vocal_fold')
                ? (st.soundOn ? 0.72 : 0.45) + audioPulse
                : mode === 'neon'
                  ? 0.64
                  : mode === 'xray'
                    ? 0.44
                    : 0.24;
            n.mat.emissiveIntensity = isDimmed ? baseEm * 0.28 : baseEm;
          }
        }
      } else if (st.soundOn) {
        // Lightweight per-frame glow pulse on just the 2 vocal fold meshes while voicing
        for (const vf of vocalFoldNodes) {
          const isSel = Boolean(activeStructId && vf.structureId === activeStructId);
          if (!isSel) {
            const isDimmed = Boolean(activeStructId && !isSel);
            const baseEm = 0.72 + audioPulse;
            vf.mat.emissiveIntensity = isDimmed ? baseEm * 0.28 : baseEm;
          }
        }
      }

      // Keep larynx height cleanly inside neck range (raises under jaw at +10mm without entering skull, lowers deeply at -10mm)
      const larynxYOffset =
        smooth.larynxHeight >= 0
          ? (smooth.larynxHeight / 10) * 0.095
          : (smooth.larynxHeight / 10) * 0.145;
      larynxAssembly.position.y = larynxYOffset;
      jawSkinUniforms.uLarynxY.value = larynxYOffset;
      tracheaPivot.scale.y = 1 + larynxYOffset * 0.85;

      const pitchNorm = Math.max(0, Math.min(1, (smooth.pitchHz - 70) / 380));
      thyroidPivot.rotation.x = pitchNorm * 0.12;

      // Epiglottis twang funneling + Top-anchored Pharynx (stretches seamlessly downward when larynx drops!)
      const twangNorm = smooth.twang / 100;
      epiglottisPivot.rotation.x = -twangNorm * 0.44;
      const pharynxScaleXZ = 0.72 + (smooth.pharynxWidth / 100) * 0.56 - twangNorm * 0.14;
      const pharynxScaleY = Math.max(0.75, 1.0 - larynxYOffset * 0.96);
      pharynxPivot.scale.set(pharynxScaleXZ, pharynxScaleY, pharynxScaleXZ);

      const closureNorm = smooth.foldClosure / 100;
      const thickNorm = smooth.foldThickness / 100;
      const falseNorm = smooth.falseFolds / 100;
      const isBreathing = st.glottis === 'open';
      const isVibrating = !isBreathing && st.glottis === 'vibrating';
      const stroboOmega = st.stroboRate === 'slow' ? 12 : st.stroboRate === 'fast' ? 30 : 88;
      const vibAmp = isVibrating ? 0.008 * (smooth.subglotticPressure / 14) + (st.soundOn ? 0.004 : 0) : 0;
      const vibOsc = isVibrating ? Math.abs(Math.sin(elapsed * stroboOmega)) * vibAmp : 0;
      const adductGap = smooth.openMix * 0.036 + (1 - smooth.openMix) * (1 - closureNorm) * 0.02 + vibOsc;

      aryLeftPivot.rotation.y = -(smooth.openMix * 0.34 + (1 - smooth.openMix) * (1 - closureNorm) * 0.16);
      aryRightPivot.rotation.y = smooth.openMix * 0.34 + (1 - smooth.openMix) * (1 - closureNorm) * 0.16;
      aryLeftPivot.position.x = 0.04 + (smooth.openMix * 0.024 + (1 - smooth.openMix) * (1 - closureNorm) * 0.012);
      aryRightPivot.position.x = -0.04 - (smooth.openMix * 0.024 + (1 - smooth.openMix) * (1 - closureNorm) * 0.012);

      if (larynxMeshesReady) {
        const lenStretch = 0.96 + pitchNorm * 0.1;
        const thickXY = 0.84 + thickNorm * 0.34;
        vocalFoldLeftPivot.position.x = 0.014 + adductGap;
        vocalFoldLeftPivot.scale.set(thickXY, thickXY, lenStretch);
        vocalFoldRightPivot.position.x = -0.027 - adductGap;
        vocalFoldRightPivot.scale.set(thickXY, thickXY, lenStretch);

        thyroarytenoidPivot.scale.set(1 - falseNorm * 0.32, 1 - falseNorm * 0.22, 1 - falseNorm * 0.14 - twangNorm * 0.12);
        thyroarytenoidPivot.position.y = 0.14 - falseNorm * 0.032;
      }

      // Jaw, Tongue, Soft Palate, Parametric Solid Lips & Smooth Rounded Outer Chin articulation
      const consClose = smooth.consonantPhase > 0.001 ? smooth.consonantPhase : 0;
      const jawFactor = smooth.jawOpen * (1 - consClose * 0.72);
      const jawAngle = jawFactor * 0.34;
      jawPivot.rotation.x = jawAngle;
      jawSkinUniforms.uJawAngle.value = jawAngle;
      jawSkinUniforms.uLipRound.value = smooth.lipRound;
      jawSkinUniforms.uConsClose.value = consClose;
      articulatedLips.update(jawAngle, smooth.lipRound, consClose);

      const tShiftZ = (smooth.tongueX - 0.45) * 0.18;
      const tShiftY = (smooth.tongueY - 0.18) * 0.14 - jawFactor * 0.055;
      tonguePivot.position.set(0, 0.46 + tShiftY, 1.38 + tShiftZ);
      tonguePivot.rotation.x = (0.45 - smooth.tongueY) * 0.2;

      velumPivot.rotation.x = smooth.velumLowered * 0.35;

      // Lungs expansion & Diaphragm dome descent synced with Subglottic Pressure & Breath wave
      const pressureNorm = (smooth.subglotticPressure - 2) / 22;
      const breathPhase = elapsed * 1.45;
      const breathSin = Math.sin(breathPhase);
      const breathCos = Math.cos(breathPhase);
      const breathWave = breathSin * 0.022;
      const lungXZ = 0.96 + pressureNorm * 0.075 + breathWave;
      const lungY = 0.97 + pressureNorm * 0.055 + breathWave * 0.65;
      thoraxBreathPivot.scale.set(lungXZ, lungY, lungXZ);

      const diagDrop = -pressureNorm * 0.11 - breathWave * 1.6;
      diaphragmPivot.position.y = diagDrop;

      // Synchronized respiratory / phonation airflow strictly inside visible airways (skip math when layer is off)
      airflowPoints.visible = st.layers.airway;
      if (st.layers.airway) {
        const isPhonation = st.soundOn || (st.glottis === 'vibrating' && smooth.subglotticPressure >= 12);
        const flowDir = isPhonation ? 1 : breathCos >= 0 ? -1 : 1;
        const flowCycle = isPhonation ? 1 : 0.22 + 0.85 * Math.abs(breathCos);
        const flowSpeed = (0.18 + pressureNorm * 0.42) * flowCycle * flowDir;

        for (let i = 0; i < pCount; i++) {
          const meta = pMeta[i];
          meta.t += dt * flowSpeed;
          if (meta.t > 1) meta.t -= 1;
          if (meta.t < 0) meta.t += 1;

          const t = meta.t;
          // Hide cut-away left-lung (+X) particles cleanly during sagittal cutaway
          if (cut && t < 0.26 && meta.side > 0) {
            pPos[i * 3] = 0;
            pPos[i * 3 + 1] = -999;
            pPos[i * 3 + 2] = 0;
            continue;
          }

          let px = -0.01;
          let py = -1.0;
          let pz = 1.0;
          const jx = cut ? -Math.abs(meta.jx) - 0.004 : meta.jx;

          if (t < 0.26) {
            const k = t / 0.26;
            const curve = meta.side < 0 ? rightLungCurve : leftLungCurve;
            curve.getPoint(k, tmpP);
            px = tmpP.x * (0.94 + lungXZ * 0.06) + jx;
            py = tmpP.y + diagDrop * 0.35 * (1 - k);
            pz = tmpP.z + meta.jz;
          } else if (t < 0.56) {
            const k = (t - 0.26) / 0.3;
            tracheaPharynxCurve.getPoint(k, tmpP);
            px = tmpP.x + jx * (0.7 + 0.3 * (smooth.pharynxWidth / 100));
            py = tmpP.y + larynxYOffset * (1 - Math.abs(k - 0.45));
            pz = tmpP.z + meta.jz * 0.7;
          } else {
            const k = (t - 0.56) / 0.44;
            const useNose =
              smooth.velumLowered > 0.25 ||
              (!isPhonation && (flowDir < 0 ? i % 3 !== 0 : i % 2 === 0));
            if (useNose) {
              // Inside nose keep particles tight to nostrils; outside nostrils disperse as an airy spray cone
              const activeNoseCurve = cut || meta.noseSide < 0 ? nasalSplineRight : nasalSplineLeft;
              activeNoseCurve.getPoint(k, tmpP);
              const outNose = Math.max(0, (k - 0.48) / 0.52);
              const noseFan = Math.pow(outNose, 1.35) * (0.20 + pressureNorm * 0.14);
              px = tmpP.x + jx * 0.22 + meta.sprayX * noseFan * 0.95;
              py = tmpP.y + meta.jy * 0.24 + meta.sprayY * noseFan * 0.85 - outNose * 0.04;
              pz = tmpP.z + meta.jz * 0.24 + meta.sprayZ * noseFan * 0.55;
            } else {
              // Smooth cubic Bezier curve arching over tongue, then dispersing softly forward-slightly-down from lips
              tmpP.set(-0.01, 0.24, 1.05);
              tmpB1.set(-0.01, 0.64, 1.08);
              tmpB2.set(-0.01, 0.63 - jawFactor * 0.07, 1.62);
              tmpB3.set(-0.01, 0.29 - jawFactor * 0.20, 2.64 + Math.max(0, smooth.lipRound) * 0.14);
              const u = 1 - k;
              const u2 = u * u;
              const k2 = k * k;
              const outMouth = Math.max(0, (k - 0.42) / 0.58);
              const lipCone = smooth.lipRound > 0.2 ? 0.62 : 0.92 + jawFactor * 0.36;
              const mouthFan = Math.pow(outMouth, 1.28) * (0.28 + pressureNorm * 0.16) * lipCone;
              px = -0.01 + jx * 0.35 + meta.sprayX * mouthFan;
              py =
                u2 * u * tmpP.y +
                3 * u2 * k * tmpB1.y +
                3 * u * k2 * tmpB2.y +
                k2 * k * tmpB3.y +
                meta.jy * 0.45 +
                meta.sprayY * mouthFan * 0.88 -
                outMouth * 0.02;
              pz =
                u2 * u * tmpP.z +
                3 * u2 * k * tmpB1.z +
                3 * u * k2 * tmpB2.z +
                k2 * k * tmpB3.z +
                meta.jz * 0.4 +
                meta.sprayZ * mouthFan * 0.65;
            }
          }

          if (cut && px > 0.001) {
            pPos[i * 3] = 0;
            pPos[i * 3 + 1] = -999;
            pPos[i * 3 + 2] = 0;
          } else {
            pPos[i * 3] = px;
            pPos[i * 3 + 1] = py;
            pPos[i * 3 + 2] = pz;
          }
        }
        pGeom.attributes.position.needsUpdate = true;
      }

      renderer.render(scene, camera);

      // Zero-re-render SVG Leader Line (skips DOM layout reads completely unless a structure is selected)
      const svgEl = leaderSvgRef.current;
      const pathEl = leaderPathRef.current;
      const glowEl = leaderGlowRef.current;
      const outerDot = leaderDotOuterRef.current;
      const innerDot = leaderDotInnerRef.current;

      if (svgEl && pathEl && glowEl && outerDot && innerDot) {
        const def = activeStructId ? structMap.get(activeStructId) : undefined;
        if (!def || !activeStructId || !def.anchorLocal) {
          if (prevSvgVisible) {
            svgEl.style.opacity = '0';
            prevSvgVisible = false;
          }
        } else {
          // Convert local bp3dRoot coordinates into world space (adding larynx offset when anchored on larynx)
          const isLarynxPart = def.layer === 'larynx' && def.id !== 'trachea';
          const isDiaph = def.id === 'diaphragm';
          const isJawPart = def.id === 'mandible' || def.id === 'lips';
          tmpAnchorWorld.set(
            def.anchorLocal[0],
            def.anchorLocal[1] + 0.85 + (isLarynxPart ? larynxYOffset : isDiaph ? diagDrop : isJawPart ? -jawFactor * 0.1 : 0),
            def.anchorLocal[2] - 1.05
          );
          tmpAnchorWorld.project(camera);

          const inFront = tmpAnchorWorld.z < 1 && tmpAnchorWorld.z > -1;
          if (!inFront) {
            if (prevSvgVisible) {
              svgEl.style.opacity = '0';
              prevSvgVisible = false;
            }
          } else {
            const x2 = ((tmpAnchorWorld.x + 1) * 0.5) * hostW;
            const y2 = ((-tmpAnchorWorld.y + 1) * 0.5) * hostH;
            if (!prevSvgVisible) {
              svgEl.style.opacity = '1';
              prevSvgVisible = true;
            }
            outerDot.setAttribute('cx', x2.toFixed(1));
            outerDot.setAttribute('cy', y2.toFixed(1));
            outerDot.setAttribute('stroke', def.color);
            innerDot.setAttribute('cx', x2.toFixed(1));
            innerDot.setAttribute('cy', y2.toFixed(1));
            innerDot.setAttribute('fill', def.color);

            // Start line smoothly from the nearest edge of the description card (right edge on desktop, top edge when overlaid below)
            const sourceEl = calloutElRef.current ?? chipRefs.current[activeStructId];
            const sRect = sourceEl?.getBoundingClientRect();
            const cRect = overlayContainer.getBoundingClientRect();
            if (sRect && sRect.width > 0) {
              const cardRight = sRect.right - cRect.left;
              const cardLeft = sRect.left - cRect.left;
              const cardTop = sRect.top - cRect.top;
              let d: string;
              if (x2 > cardRight + 16) {
                const x1 = cardRight + 4;
                const y1 = cardTop + sRect.height * 0.5;
                const elbowX = x1 + Math.max(24, (x2 - x1) * 0.36);
                d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${elbowX.toFixed(1)} ${y1.toFixed(1)}, ${(x2 - 24).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
              } else {
                const x1 = Math.max(cardLeft + 18, Math.min(cardRight - 18, x2));
                const y1 = cardTop - 4;
                const elbowY = y1 - Math.max(20, (y1 - y2) * 0.42);
                d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${elbowY.toFixed(1)}, ${x2.toFixed(1)} ${(y2 + 24).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
              }
              pathEl.setAttribute('d', d);
              pathEl.setAttribute('stroke', def.color);
              glowEl.setAttribute('d', d);
              glowEl.setAttribute('stroke', def.color);
              pathEl.style.display = '';
              glowEl.style.display = '';
            } else {
              pathEl.style.display = 'none';
              glowEl.style.display = 'none';
            }
          }
        }
      }
    };
    const syncLoopState = () => {
      if (isDisposed) return;
      if (isCanvasInView && !document.hidden) {
        if (!animId) {
          prev = performance.now();
          animate();
        }
      } else if (animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isCanvasInView = entry.isIntersecting;
        syncLoopState();
      },
      { rootMargin: '120px' }
    );
    io.observe(host);
    document.addEventListener('visibilitychange', syncLoopState);

    animate();

    const ro = new ResizeObserver((entries) => {
      const e = entries[0];
      if (!e) return;
      hostW = Math.max(320, e.contentRect.width);
      hostH = Math.max(220, e.contentRect.height);
      camera.aspect = hostW / hostH;
      camera.updateProjectionMatrix();
      renderer.setSize(hostW, hostH, false);
      lastActivityAtRef.current = performance.now();
    });
    ro.observe(host);

    return () => {
      isDisposed = true;
      clearTimeout(loadDeadline);
      renderer.domElement.removeEventListener('webglcontextlost',lostContext);
      if (animId) cancelAnimationFrame(animId);
      io.disconnect();
      document.removeEventListener('visibilitychange', syncLoopState);
      ro.disconnect();
      controls.dispose();
      domEl.removeEventListener('pointermove', handleMove);
      domEl.removeEventListener('pointerleave', handleLeave);
      domEl.removeEventListener('pointerdown', handleDown);
      domEl.removeEventListener('pointerup', handleUp);
      dracoLoader.dispose();
      scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints) {
          const obj = o as THREE.Mesh;
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((mm) => mm.dispose());
          else obj.material?.dispose();
        }
      });
      renderer.dispose();
      airSpriteTex?.dispose();
      if (domEl.parentNode === host) host.removeChild(domEl);
    };
  }, [onHoverStructure, onTogglePinStructure, calloutElRef, chipRefs, loadAttempt]);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden ${
        interactive ? '' : 'pointer-events-none touch-pan-y select-none'
      }`}
    >
      <div ref={hostRef} className="h-full w-full" />

      {/* 60fps Dynamic SVG Leader Line Overlay */}
      <svg
        ref={leaderSvgRef}
        className="pointer-events-none absolute inset-0 z-10 h-full w-full transition-opacity duration-150"
        style={{ opacity: 0 }}
        aria-hidden="true"
      >
        <path
          ref={leaderGlowRef}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.22"
        />
        <path
          ref={leaderPathRef}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.8"
          strokeDasharray="4 3"
          strokeLinecap="round"
        />
        <circle
          ref={leaderDotOuterRef}
          r="9"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.5"
          opacity="0.45"
        />
        <circle ref={leaderDotInnerRef} r="4.2" fill="#38bdf8" />
      </svg>

      {!isLoaded && (
        <LoadingPanel compact className="score-overlay anatomy-loading" label={loadError?'Не удалось загрузить 3D-модель':`Подготавливаем анатомию${loadProgress>0?' · '+loadProgress+'%':''}`} error={loadError} onRetry={()=>setLoadAttempt(n=>n+1)}/>
      )}
    </div>
  );
}
