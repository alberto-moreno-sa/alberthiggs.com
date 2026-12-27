/**
 * ciudad/CityCanvas.tsx — The measured city, as wire, driven by scroll.
 *
 * Client-only. Streams the CDMX LiDAR tiles (77 × ~50 KB under
 * `/data/city/`) nearest-first around the camera, turns each into two
 * `LineSegments` — building edges and a sparse ground wire — and flies a camera
 * along the 50 flight stations as the page scrolls. Nothing blocks: the HTML
 * is already on screen, the reference grid draws on the first frame, and each
 * tile fades in as it lands. While station 04's frame is on screen the
 * camera is the viewer's instead (ciudadStore, viewer.ts): its playhead, its
 * orbit, and the corridor eased back to the centre of the screen. The same
 * footprints then also get glass faces (volumes.ts), the towers the tiles
 * name get a label placed over their roof each frame (landmarks.ts), and the
 * building under the cursor is picked for the hover readout. Once the
 * streets have landed (roads.ts) the traffic runs on them every frame
 * (traffic.ts, trafficLayer.ts): simulated, and the HUD says so.
 *
 * Plain three.js rather than react-three-fiber: the scene is a few dozen
 * objects that change on scroll, not a component tree, and skipping the
 * reconciler keeps this chunk small. If the index is unreachable the
 * deterministic sample tile from `sampleTile.ts` is drawn instead, so the
 * hero never shows an empty stage.
 */
import { useEffect, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Fog,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2 as ScreenPoint,
  Vector3,
  WebGLRenderer,
} from "three";
import { fetchTile, type ParsedTile } from "~/components/city/tileLoader";
import { MAX_BUILDING_HEIGHT } from "~/components/city/palette";
import { ciudadStore } from "./ciudadStore";
import { ROADS_URL, fetchRoads, type RoadNetwork } from "./roads";
import { cityDim } from "./tacoScan";
import {
  KIND_BUS,
  KIND_CAR,
  KIND_CYCLIST,
  KIND_PERSON,
  plannedCounts,
  seededRng,
  setLive,
  spawnTraffic,
  startTable,
  stepTraffic,
  type Rng,
  type Traffic,
} from "./traffic";
import { createTrafficLayer, type TrafficLayer } from "./trafficLayer";
import { advancePlayhead, orbitPose } from "./viewer";
import { buildingAt, buildingVolumes } from "./volumes";
import {
  LABEL_ATTR,
  matchLandmark,
  ringCentroid,
  type Landmark,
} from "./landmarks";
import {
  cameraPose,
  damp,
  stationAt,
  type FlightPath,
  type Vec2,
  type Vec3,
} from "./corridor";
import { generateSampleTile } from "./sampleTile";
import {
  WIRE_ACCENT,
  WIRE_GROUND,
  buildingEdges,
  terrainWire,
  type Rgb,
  type WireBuffers,
} from "./wireframe";

/** Where the real data lives. Swap this to point at another tile set. */
const INDEX_URL = "/data/city/index.json";

const BACKGROUND = 0x05070a;
/** Retina at 2 renders 4× the pixels; 1.5 keeps lines crisp for a third less. */
const MAX_DPR = 1.5;
const FOG_NEAR = 500;
const FOG_FAR = 3400;
/** Every 12th LiDAR post: 14×14 posts per tile, 36 m apart. */
const TERRAIN_STRIDE = 12;
/** Tiles in flight at once. Decoding is main-thread work; keep it spread. */
const CONCURRENCY = 4;
/** Camera follow rate; ~95% of the way to the target in two thirds of a second. */
const CAMERA_LAMBDA = 4.5;
/** Each tile fades in over this long after it lands. */
const FADE_MS = 900;
const EDGE_OPACITY = 0.95;
const GROUND_OPACITY = 0.42;
/** Fraction of a wider virtual frame we show, pushing the corridor right. */
const VIEW_WIDEN = 1.35;
/** The glass fades in and out over about half a second as the viewer takes and gives back the camera. */
const GLASS_LAMBDA = 6;
/** Hover picks at most this often; the frame is not held up by the raycast. */
const PICK_MS = 66;
/** Labels for towers farther than this from the camera are not placed. */
const LABEL_MAX_DIST = 2600;
/** Size assumed for a label that has not been laid out yet; the real one is measured. */
const LABEL_W = 290;
const LABEL_H = 36;
/** The label's box starts this far above its roof point. */
const LABEL_RISE = 10;
/** Inset from the frame's edges inside which a label may sit. */
const LABEL_MARGIN = 8;
/**
 * Traffic runs this much faster than the speeds it was dealt. Seen from a
 * kilometre up the corridor a car at 15 m/s crosses the frame in a minute;
 * a little tempo keeps the streets visibly alive without looking sped up.
 */
const TRAFFIC_TEMPO = 1.3;
/** The same seed every visit: the same cars in the same places, so a capture can be repeated. */
const TRAFFIC_SEED = 20261226;
/** Below this width the rush hour is thinned to TRAFFIC_PHONE_SCALE of itself: fewer pixels, slower chips. */
const TRAFFIC_PHONE_WIDTH = 768;
const TRAFFIC_PHONE_SCALE = 0.4;
/** The traffic fades in over this long once the streets have landed. */
const TRAFFIC_FADE_MS = 1500;
/** Milliseconds of a frame given to building the tiles that have landed; at least one is built. */
const TILE_BUDGET_MS = 6;
/** A machine with this many cores or gigabytes, or fewer, starts with TRAFFIC_WEAK_SCALE of the traffic. */
const WEAK_CORES = 4;
const WEAK_GB = 4;
const TRAFFIC_WEAK_SCALE = 0.5;
/**
 * The governor: every GOVERN_MS, a smoothed frame time above GOVERN_SLOW_MS
 * multiplies the live share by GOVERN_STEP (never below GOVERN_MIN); below
 * GOVERN_FAST_MS it divides it back, never above what the machine started
 * with. A gap longer than GOVERN_PAUSE_MS is a hidden tab, not a slow frame.
 */
const GOVERN_MS = 1000;
const GOVERN_SLOW_MS = 24;
const GOVERN_FAST_MS = 11;
const GOVERN_STEP = 0.6;
const GOVERN_MIN = 0.2;
const GOVERN_PAUSE_MS = 500;
/** View depth, metres, over which glass right in front of the camera dissolves. */
const GLASS_NEAR = [80, 320] as const;
/** View depth over which far glass thins out, to GLASS_FAR_KEEP of itself. */
const GLASS_FAR = [450, 1800] as const;
const GLASS_FAR_KEEP = 0.2;

/**
 * Two fades on the glass, by view depth, spliced into MeshBasicMaterial's
 * fragment shader: a wall the camera is about to pass through dissolves
 * instead of filling the frame, and the far field thins so a hundred
 * overlapping faces do not pile up into a pale wall where the fog should
 * be carrying the distance. `vFogDepth` is what the fog itself reads.
 */
const glassShader: MeshBasicMaterial["onBeforeCompile"] = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <color_fragment>",
    `#include <color_fragment>
#ifdef USE_FOG
  diffuseColor.a *= smoothstep(${GLASS_NEAR[0].toFixed(1)}, ${GLASS_NEAR[1].toFixed(1)}, vFogDepth);
  diffuseColor.a *= 1.0 - ${(1 - GLASS_FAR_KEEP).toFixed(2)} * smoothstep(${GLASS_FAR[0].toFixed(1)}, ${GLASS_FAR[1].toFixed(1)}, vFogDepth);
#endif`,
  );
};

interface CityIndex {
  nx: number;
  ny: number;
  x0: number;
  y1: number;
  tile: number;
  tiles: Array<{ tx: number; ty: number; n: number; bytes: number }>;
  flight: { ground: number; heading: number; stations: Vec2[] };
}

interface QueuedTile {
  tx: number;
  ty: number;
  bytes: number;
  /** tile centre, projected metres */
  cx: number;
  cy: number;
}

interface TileNode {
  group: Group;
  materials: LineBasicMaterial[];
  geometries: BufferGeometry[];
  /** the glass faces, drawn only while the viewer has the camera */
  volumes: Mesh;
  volumeMaterial: MeshBasicMaterial;
  picks: Array<{ start: number; count: number }>;
  tile: ParsedTile;
  born: number;
  fading: boolean;
}

const toGeometry = (w: WireBuffers): BufferGeometry => {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(w.positions, 3));
  g.setAttribute("color", new BufferAttribute(w.colors, 3));
  g.computeBoundingSphere();
  return g;
};

const lineMaterial = (opacity: number): LineBasicMaterial =>
  new LineBasicMaterial({ vertexColors: true, transparent: true, opacity });

/** One tile → one group of three draw calls, positioned in scene metres. */
const buildTileNode = (
  tile: ParsedTile,
  groundRef: number,
  origin: Vec2,
  now: number,
): TileNode => {
  const edges = toGeometry(buildingEdges(tile, groundRef, MAX_BUILDING_HEIGHT));
  const ground = toGeometry(terrainWire(tile, groundRef, TERRAIN_STRIDE));
  const edgeMat = lineMaterial(0);
  const groundMat = lineMaterial(0);

  // Glass: a 4-component colour attribute switches three to vertex alpha.
  // No depth write, so the wire and the far volumes show through the near
  // ones; drawn after the lines so the wire never fights it for a pixel.
  const glass = buildingVolumes(tile, groundRef, MAX_BUILDING_HEIGHT);
  const volumeGeometry = new BufferGeometry();
  volumeGeometry.setAttribute(
    "position",
    new BufferAttribute(glass.positions, 3),
  );
  volumeGeometry.setAttribute("color", new BufferAttribute(glass.colors, 4));
  volumeGeometry.computeBoundingSphere();
  const volumeMaterial = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: DoubleSide,
  });
  volumeMaterial.onBeforeCompile = glassShader;
  const volumes = new Mesh(volumeGeometry, volumeMaterial);
  volumes.renderOrder = 1;
  volumes.visible = false;

  const group = new Group();
  group.position.set(tile.x0 - origin[0], tile.y1 - origin[1], 0);
  group.add(
    new LineSegments(edges, edgeMat),
    new LineSegments(ground, groundMat),
    volumes,
  );
  return {
    group,
    materials: [edgeMat, groundMat],
    geometries: [edges, ground, volumeGeometry],
    volumes,
    volumeMaterial,
    picks: glass.picks,
    tile,
    born: now,
    fading: true,
  };
};

/** The towers of Reforma this tile holds, placed in projected metres. */
const findLandmarks = (tile: ParsedTile, groundRef: number): Landmark[] => {
  const found: Landmark[] = [];
  for (const b of tile.buildings) {
    const def = matchLandmark(b);
    if (!def) continue;
    const [cx, cy] = ringCentroid(b.ring);
    found.push({
      ...def,
      measured: b.h,
      x: tile.x0 + cx,
      y: tile.y1 + cy,
      top: b.b - groundRef + b.h,
    });
  }
  return found;
};

/** Flat reference grid, 100 m spacing, so frame one is never an empty stage. */
const referenceGrid = (
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  color: Rgb,
): LineSegments => {
  const step = 100;
  const cols = Math.floor((x1 - x0) / step) + 1;
  const rows = Math.floor((y1 - y0) / step) + 1;
  const segments = cols + rows;
  const pos = new Float32Array(segments * 6);
  const col = new Float32Array(segments * 6);
  let i = 0;
  const put = (ax: number, ay: number, bx: number, by: number) => {
    pos.set([ax, ay, -1.5, bx, by, -1.5], i);
    col.set([...color, ...color], i);
    i += 6;
  };
  for (let c = 0; c < cols; c++) put(x0 + c * step, y0, x0 + c * step, y1);
  for (let r = 0; r < rows; r++) put(x0, y0 + r * step, x1, y0 + r * step);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("color", new BufferAttribute(col, 3));
  return new LineSegments(g, lineMaterial(0.35));
};

/** Cross on the ground plus a mast: marks the active station. */
const reticle = (): LineSegments => {
  const arm = 28;
  const pos = new Float32Array([
    -arm,
    0,
    0.5,
    arm,
    0,
    0.5,
    0,
    -arm,
    0.5,
    0,
    arm,
    0.5,
    0,
    0,
    0,
    0,
    0,
    90,
  ]);
  const col = new Float32Array(18);
  for (let i = 0; i < 18; i += 3) col.set(WIRE_ACCENT, i);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("color", new BufferAttribute(col, 3));
  return new LineSegments(g, lineMaterial(0.9));
};

/** Move `v` toward `target`; returns how far it still has to go. */
const dampVec = (v: Vector3, target: Vec3, lambda: number, dt: number) => {
  v.set(
    damp(v.x, target[0], lambda, dt),
    damp(v.y, target[1], lambda, dt),
    damp(v.z, target[2], lambda, dt),
  );
  return Math.max(
    Math.abs(v.x - target[0]),
    Math.abs(v.y - target[1]),
    Math.abs(v.z - target[2]),
  );
};

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Synthetic flight line through the sample tile, so the same camera code
 * flies it: 25 stations along the avenue heading, centre to centre.
 */
const samplePath = (tile: ParsedTile): FlightPath => {
  const h = (100 * Math.PI) / 180;
  const ux = Math.sin(h);
  const uy = Math.cos(h);
  const stations: Vec2[] = [];
  for (let k = 0; k < 25; k++) {
    const t = -230 + (460 * k) / 24;
    stations.push([tile.x0 + 250 + ux * t, tile.y1 - 250 + uy * t]);
  }
  return { ground: tile.zMin, heading: 100, stations };
};

export default function CityCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
    renderer.setClearColor(BACKGROUND, 1);

    const scene = new Scene();
    scene.fog = new Fog(BACKGROUND, FOG_NEAR, FOG_FAR);

    const camera = new PerspectiveCamera(48, 1, 1, 12000);
    camera.up.set(0, 0, 1);

    // The corridor runs ~4.4 km east and ~0.8 km south of the first station.
    const grid = referenceGrid(-1200, 5600, -3200, 1800, WIRE_GROUND);
    scene.add(grid);
    const marker = reticle();
    scene.add(marker);

    const state = {
      path: null as FlightPath | null,
      origin: [0, 0] as Vec2,
      groundRef: 0,
      nodes: [] as TileNode[],
      traffic: null as null | {
        net: RoadNetwork;
        sim: Traffic;
        layer: TrafficLayer;
        rng: Rng;
        born: number;
        fading: boolean;
      },
      queue: [] as QueuedTile[],
      /** decoded tiles waiting for the loop to build them */
      pending: [] as Array<{ tile: ParsedTile; bytes: number }>,
      /** the streets, decoded, until the loop spawns the agents on them */
      roads: null as RoadNetwork | null,
      /** the start-up's stage, one a frame: 0 tables, 1 spawn, 2 layer */
      trafficStage: 0,
      spawned: null as null | { sim: Traffic; rng: Rng },
      /** share of the traffic moving and drawn, and the most this machine gets */
      live: 1,
      liveCap: 1,
      frameEma: 16.7,
      governedAt: 0,
      active: 0,
      loaded: 0,
      bytes: 0,
      dirty: true,
      snapped: false,
      readyPending: false,
      stopped: false,
      w: 1,
      h: 1,
    };
    const controller = new AbortController();
    const { signal } = controller;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cur = { pos: new Vector3(), tgt: new Vector3() };
    const raycaster = new Raycaster();
    const pointerNdc = new ScreenPoint();
    const projected = new Vector3();
    /** label element per landmark id; refreshed when React has rendered new ones */
    const labelEls = new Map<string, HTMLElement>();

    // ── Sizing ────────────────────────────────────────────────────────────
    const host = canvas.parentElement ?? canvas;
    // On wide screens the copy sits on the left; render the left part of a
    // wider frame so the avenue's vanishing point lands right of centre.
    // While the viewer has the camera the widening eases to 1 (see the loop)
    // and the view's centre moves to the centre of station 04's frame, so
    // the window looks where the camera looks: on a phone the frame covers
    // half the screen's height, and without this it would only ever see the
    // ground half of the view.
    let widen = VIEW_WIDEN;
    let offX = 0;
    let offY = 0;
    const applyView = () => {
      const { w, h } = state;
      const wide = w > h && widen > 1.001;
      if (wide || Math.abs(offX) > 0.5 || Math.abs(offY) > 0.5)
        camera.setViewOffset(w * (w > h ? widen : 1), h, offX, offY, w, h);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
    };
    /** The view offset that puts the frame's centre on the camera's axis, by `k` of the way. */
    const frameOffset = (k: number): [number, number] => {
      const f = ciudadStore.getFrame();
      if (!f || k <= 0) return [0, 0];
      return [
        (state.w / 2 - (f.left + f.right) / 2) * k,
        (state.h / 2 - (f.top + f.bottom) / 2) * k,
      ];
    };
    const resize = () => {
      state.w = host.clientWidth || window.innerWidth;
      state.h = host.clientHeight || window.innerHeight;
      renderer.setSize(state.w, state.h, false);
      camera.aspect = state.w / state.h;
      applyView();
      state.dirty = true;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // ── Tiles ─────────────────────────────────────────────────────────────
    const setPath = (path: FlightPath) => {
      state.path = path;
      state.origin = path.stations[0];
      state.groundRef = path.ground;
      ciudadStore.setPath(path);
    };

    const addTile = (tile: ParsedTile, bytes: number) => {
      if (state.stopped) return;
      const node = buildTileNode(
        tile,
        state.groundRef,
        state.origin,
        performance.now(),
      );
      scene.add(node.group);
      state.nodes.push(node);
      state.loaded++;
      state.bytes += bytes;
      state.dirty = true;
      state.readyPending = true;
      ciudadStore.setLoad({ tiles: state.loaded, bytes: state.bytes });
      const found = findLandmarks(tile, state.groundRef);
      if (found.length > 0) ciudadStore.addLandmarks(found);
    };

    // ── Labels and hover ──────────────────────────────────────────────────
    /** Move each landmark's label to its roof on screen; hide the ones that would collide or sit too far. */
    const placeLabels = (show: boolean) => {
      const landmarks = ciudadStore.getLandmarks();
      if (labelEls.size !== landmarks.length) {
        labelEls.clear();
        document
          .querySelectorAll<HTMLElement>(`[${LABEL_ATTR}]`)
          .forEach((el) => {
            const id = el.getAttribute(LABEL_ATTR);
            if (id) labelEls.set(id, el);
          });
      }
      const placed: Array<{ x0: number; x1: number; y0: number; y1: number }> =
        [];
      const fits = (x0: number, x1: number, y0: number, y1: number) =>
        placed.every(
          (p) => p.x1 <= x0 || p.x0 >= x1 || p.y1 <= y0 || p.y0 >= y1,
        );
      // Inside the frame when it is open; the canvas otherwise.
      const f = ciudadStore.getFrame();
      const left = (f ? f.left : 0) + LABEL_MARGIN;
      const right = (f ? f.right : state.w) - LABEL_MARGIN;
      const top = (f ? f.top : 0) + LABEL_MARGIN;
      const bottom = (f ? f.bottom : state.h) - LABEL_MARGIN;
      const byDistance = landmarks
        .map((l) => {
          projected.set(
            l.x - state.origin[0],
            l.y - state.origin[1],
            l.top + 4,
          );
          const dist = projected.distanceTo(camera.position);
          projected.project(camera);
          return { l, dist, nx: projected.x, ny: projected.y, nz: projected.z };
        })
        .sort((a, b) => a.dist - b.dist);
      for (const { l, dist, nx, ny, nz } of byDistance) {
        const el = labelEls.get(l.id);
        if (!el) continue;
        const x = ((nx + 1) / 2) * state.w;
        const y = ((1 - ny) / 2) * state.h;
        const w = el.offsetWidth || LABEL_W;
        const h = el.offsetHeight || LABEL_H;
        // The label runs right of its roof, or left when the frame's edge is
        // in the way: on a phone the frame is narrower than two labels.
        const flip = x + w > right;
        const x0 = flip ? x - w : x;
        const x1 = x0 + w;
        let y0 = y - LABEL_RISE;
        // A label that would print on a neighbour's moves up one row first;
        // the Torre Mayor group stands four roofs within 150 m. One whose
        // roof is at the frame's top hangs under its dot instead.
        if (!fits(x0, x1, y0, y0 + h)) y0 -= h;
        if (y0 < top && y - 6 + h < bottom) y0 = y - 6;
        const onScreen =
          show &&
          nz < 1 &&
          dist < LABEL_MAX_DIST &&
          x0 > left &&
          x1 < right &&
          y0 > top &&
          y0 + h < bottom &&
          fits(x0, x1, y0, y0 + h);
        if (onScreen) {
          placed.push({ x0, x1, y0, y1: y0 + h });
          el.toggleAttribute("data-flip", flip);
          el.style.transform = `translate3d(${x0.toFixed(1)}px, ${y0.toFixed(1)}px, 0)`;
          el.style.opacity = "1";
        } else {
          el.style.opacity = "0";
        }
      }
    };

    let lastPick = 0;
    /** Name the building under the cursor, from the glass faces. */
    const pick = (now: number) => {
      const pointer = ciudadStore.getPointer();
      if (!pointer) {
        if (ciudadStore.getHover()) ciudadStore.setHover(null);
        return;
      }
      if (now - lastPick < PICK_MS) return;
      lastPick = now;
      pointerNdc.set(pointer.nx, pointer.ny);
      raycaster.setFromCamera(pointerNdc, camera);
      const meshes = state.nodes.filter((n) => n.volumes.visible);
      const hits = raycaster.intersectObjects(
        meshes.map((n) => n.volumes),
        false,
      );
      const hit = hits[0];
      if (!hit || hit.faceIndex == null) {
        ciudadStore.setHover(null);
        return;
      }
      const node = meshes.find((n) => n.volumes === hit.object);
      const i = node ? buildingAt(node.picks, hit.faceIndex) : -1;
      if (!node || i < 0) {
        ciudadStore.setHover(null);
        return;
      }
      const b = node.tile.buildings[i];
      const prev = ciudadStore.getHover();
      if (
        prev &&
        prev.h === b.h &&
        prev.a === b.a &&
        prev.name === (b.t ?? null)
      )
        return;
      ciudadStore.setHover({
        name: b.t ?? null,
        h: b.h,
        a: b.a,
        use: b.c ?? null,
        x: pointer.x,
        y: pointer.y,
      });
    };

    /** Pull the tile nearest the camera's current station off the queue. */
    const nextTile = (): QueuedTile | undefined => {
      if (!state.path || state.queue.length === 0) return undefined;
      const [sx, sy] = stationAt(ciudadStore.getFlightT(), state.path.stations);
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < state.queue.length; i++) {
        const q = state.queue[i];
        const d = Math.hypot(q.cx - sx, q.cy - sy);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      return state.queue.splice(best, 1)[0];
    };

    const pump = () => {
      // Aborted fetches still settle through `finally`; without this guard
      // leaving mid-stream would start every queued tile with a dead signal.
      if (state.stopped) return;
      while (state.active < CONCURRENCY) {
        const q = nextTile();
        if (!q) return;
        state.active++;
        fetchTile(q.tx, q.ty, signal)
          .then((tile) => {
            if (!state.stopped) state.pending.push({ tile, bytes: q.bytes });
          })
          .catch((err: unknown) => {
            if (!signal.aborted) {
              console.warn(`[ciudad] tile ${q.tx},${q.ty} skipped:`, err);
            }
          })
          .finally(() => {
            state.active--;
            pump();
          });
      }
    };

    // ── Traffic ───────────────────────────────────────────────────────────
    /** The share of the traffic this machine starts with; the governor moves it from there, never above. */
    const initialLive = (): number => {
      if (window.innerWidth < TRAFFIC_PHONE_WIDTH) return TRAFFIC_PHONE_SCALE;
      const nav = navigator as Navigator & { deviceMemory?: number };
      const weak =
        (nav.hardwareConcurrency ?? 8) <= WEAK_CORES ||
        (nav.deviceMemory ?? 8) <= WEAK_GB;
      return weak ? TRAFFIC_WEAK_SCALE : 1;
    };
    /** The HUD shows what moves, not what was allocated. */
    const reportTraffic = () => {
      const t = state.traffic;
      if (!t) return;
      ciudadStore.setTraffic({
        vehicles: t.sim.liveVehicles,
        people: t.sim.livePeople,
        km: Object.values(t.net.km).reduce((a, b) => a + b, 0),
      });
    };
    /** The streets land as soon as they are decoded; the agents wait for the last tile (see the loop). */
    const loadRoads = async () => {
      try {
        const net = await fetchRoads(
          ROADS_URL,
          state.origin,
          state.groundRef,
          signal,
        );
        if (!state.stopped) state.roads = net;
      } catch (err: unknown) {
        if (!signal.aborted)
          console.warn("[ciudad] streets unavailable, nothing moves:", err);
      }
    };
    /**
     * Bring the traffic up over three frames once the city has painted:
     * the start tables, then the spawn, then the layer. Together they are
     * one long frame on a slow machine; apart, none is.
     */
    const startTraffic = (net: RoadNetwork, now: number) => {
      if (state.trafficStage === 0) {
        for (const k of [
          KIND_CAR,
          KIND_BUS,
          KIND_CYCLIST,
          KIND_PERSON,
        ] as const)
          startTable(net, k);
        state.trafficStage = 1;
      } else if (state.trafficStage === 1) {
        const rng = seededRng(TRAFFIC_SEED);
        const sim = spawnTraffic(net, plannedCounts(net), rng);
        state.liveCap = initialLive();
        state.live = state.liveCap;
        setLive(sim, state.live);
        state.spawned = { sim, rng };
        state.trafficStage = 2;
      } else if (state.spawned) {
        const { sim, rng } = state.spawned;
        state.spawned = null;
        const layer = createTrafficLayer(net, sim);
        layer.update(net, sim);
        scene.add(layer.group);
        state.traffic = { net, sim, layer, rng, born: now, fading: true };
        state.governedAt = now;
        state.frameEma = 16.7;
        state.dirty = true;
        reportTraffic();
      }
    };

    const drawSample = () => {
      const tile = generateSampleTile();
      setPath(samplePath(tile));
      ciudadStore.setLoad({ source: "sample", total: 1 });
      addTile(tile, 0);
    };

    const loadIndex = async () => {
      try {
        const res = await fetch(INDEX_URL, { signal });
        if (!res.ok) throw new Error(`index ${res.status}`);
        const index = (await res.json()) as CityIndex;
        setPath(index.flight);
        ciudadStore.setLoad({ source: "lidar", total: index.tiles.length });
        state.queue = index.tiles.map((t) => ({
          tx: t.tx,
          ty: t.ty,
          bytes: t.bytes,
          cx: index.x0 + (t.tx + 0.5) * index.tile,
          cy: index.y1 - (t.ty + 0.5) * index.tile,
        }));
        pump();
        void loadRoads();
      } catch (err: unknown) {
        if (signal.aborted) return;
        console.warn("[ciudad] LiDAR index unavailable, drawing sample:", err);
        drawSample();
      }
    };
    void loadIndex();

    // ── Loop ──────────────────────────────────────────────────────────────
    let raf = 0;
    let last = performance.now();
    let appliedDim = 1;
    /** 0–1: how far the glass has faded in; follows the viewer's activity. */
    let glass = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const frameMs = now - last;
      const dt = Math.min(0.1, frameMs / 1000);
      last = now;
      let dirty = state.dirty;
      state.dirty = false;

      // Tiles are built here, within a budget, never in the fetch callback:
      // decodes landing together used to block the page for all of them.
      if (state.pending.length > 0) {
        const deadline = performance.now() + TILE_BUDGET_MS;
        do {
          const next = state.pending.shift();
          if (next) addTile(next.tile, next.bytes);
        } while (state.pending.length > 0 && performance.now() < deadline);
        dirty = true;
      }
      // The agents spawn once the last tile is built, so the city paints
      // first and the start-up's frames come when nothing else is landing.
      if (
        state.roads &&
        !state.traffic &&
        state.pending.length === 0 &&
        state.queue.length === 0 &&
        state.active === 0
      )
        startTraffic(state.roads, now);

      if (state.path) {
        // While its frame is on screen, station 04's viewer owns the camera:
        // its playhead instead of the scroll, orbited by hand (viewer.ts).
        // The damping below carries the camera between the two without a cut.
        let viewer = ciudadStore.getViewer();
        if (viewer.active && viewer.playing) {
          ciudadStore.setViewer(advancePlayhead(viewer.t, dt));
          viewer = ciudadStore.getViewer();
        }
        const p = ciudadStore.getFlightT();
        const flight = cameraPose(p, state.path, state.origin);
        const pose = viewer.active
          ? orbitPose(flight, viewer.yaw, viewer.pitch, viewer.zoom)
          : flight;
        if (!state.snapped) {
          cur.pos.set(...pose.position);
          cur.tgt.set(...pose.target);
          state.snapped = true;
          dirty = true;
        } else {
          const a = dampVec(cur.pos, pose.position, CAMERA_LAMBDA, dt);
          const b = dampVec(cur.tgt, pose.target, CAMERA_LAMBDA, dt);
          if (a > 0.02 || b > 0.02) dirty = true;
        }
        camera.position.copy(cur.pos);
        camera.lookAt(cur.tgt);
        const [sx, sy] = stationAt(p, state.path.stations);
        marker.position.set(sx - state.origin[0], sy - state.origin[1], 0);
      }

      // The glass follows the viewer: in while it has the camera, out after.
      const glassTarget = ciudadStore.getViewer().active ? 1 : 0;
      let reglass = false;
      if (glass !== glassTarget) {
        const next = damp(glass, glassTarget, GLASS_LAMBDA, dt);
        glass = Math.abs(next - glassTarget) < 0.002 ? glassTarget : next;
        reglass = true;
      }

      // The widening eases out while the viewer has the camera, so the
      // corridor comes to the centre of the screen, and back in after; the
      // view's centre follows the frame with the glass.
      const targetWiden = ciudadStore.getViewer().active ? 1 : VIEW_WIDEN;
      const [ox, oy] = frameOffset(glass);
      if (
        widen !== targetWiden ||
        Math.abs(ox - offX) > 0.5 ||
        Math.abs(oy - offY) > 0.5
      ) {
        const next = damp(widen, targetWiden, CAMERA_LAMBDA, dt);
        widen = Math.abs(next - targetWiden) < 0.0005 ? targetWiden : next;
        offX = ox;
        offY = oy;
        applyView();
        dirty = true;
      }

      // Station 02 dims the wire while the taco is in focus. A new dim
      // restyles every tile; otherwise only the ones still fading in.
      const dim = cityDim(ciudadStore.getFocus());
      const redim = dim !== appliedDim;
      appliedDim = dim;
      for (const n of state.nodes) {
        if (!n.fading && !redim && !reglass) continue;
        let k = 1;
        if (n.fading) {
          const t = Math.min(1, (now - n.born) / FADE_MS);
          k = easeOutCubic(t);
          if (t >= 1) n.fading = false;
        }
        n.materials[0].opacity = EDGE_OPACITY * k * dim;
        n.materials[1].opacity = GROUND_OPACITY * k * dim;
        n.volumeMaterial.opacity = k * dim * glass;
        n.volumes.visible = glass > 0;
        dirty = true;
      }

      // The traffic moves every frame; with reduced motion it is placed
      // once, when it lands, and stays. It fades in with the tiles' easing
      // and dims with them for the taco.
      const traffic = state.traffic;
      if (traffic) {
        if (!reducedMotion.matches) {
          stepTraffic(
            traffic.net,
            traffic.sim,
            dt * TRAFFIC_TEMPO,
            traffic.rng,
          );
          traffic.layer.update(traffic.net, traffic.sim);
          dirty = true;
        }
        if (traffic.fading || redim) {
          const t = Math.min(1, (now - traffic.born) / TRAFFIC_FADE_MS);
          traffic.layer.setOpacity(easeOutCubic(t) * dim);
          if (t >= 1) traffic.fading = false;
          dirty = true;
        }
        // The governor: a machine that cannot keep up gets a thinner rush
        // hour rather than a slow page, and gets it back if it recovers.
        if (
          !reducedMotion.matches &&
          !traffic.fading &&
          state.pending.length === 0
        ) {
          if (frameMs < GOVERN_PAUSE_MS)
            state.frameEma += (frameMs - state.frameEma) * 0.1;
          if (now - state.governedAt >= GOVERN_MS) {
            state.governedAt = now;
            let live = state.live;
            if (state.frameEma > GOVERN_SLOW_MS)
              live = Math.max(GOVERN_MIN, live * GOVERN_STEP);
            else if (state.frameEma < GOVERN_FAST_MS)
              live = Math.min(state.liveCap, live / GOVERN_STEP);
            if (live !== state.live) {
              state.live = live;
              setLive(traffic.sim, live);
              state.frameEma = (GOVERN_SLOW_MS + GOVERN_FAST_MS) / 2;
              reportTraffic();
            }
          }
        }
      }

      if (glass > 0 || labelEls.size > 0) {
        placeLabels(glass > 0.5);
        if (glass === 1) pick(now);
        else if (ciudadStore.getHover()) ciudadStore.setHover(null);
      }

      if (dirty) {
        renderer.render(scene, camera);
        if (state.readyPending) {
          state.readyPending = false;
          if (!ciudadStore.getLoad().ready)
            ciudadStore.setLoad({ ready: true });
        }
      }
    };
    raf = requestAnimationFrame(tick);

    // A lost context means no more frames; hand the stage back to the card.
    const onLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      state.stopped = true;
      ciudadStore.setLoad({ lost: true });
    };
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      state.stopped = true;
      cancelAnimationFrame(raf);
      controller.abort();
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      for (const n of state.nodes) {
        for (const g of n.geometries) g.dispose();
        for (const m of n.materials) m.dispose();
        n.volumeMaterial.dispose();
      }
      state.traffic?.layer.dispose();
      grid.geometry.dispose();
      (grid.material as LineBasicMaterial).dispose();
      marker.geometry.dispose();
      (marker.material as LineBasicMaterial).dispose();
      renderer.dispose();
      // dispose() frees buffers but keeps the context. Release it too, unless
      // the canvas is still mounted — StrictMode re-runs this effect on the
      // same element, and a renderer cannot be rebuilt on a lost context.
      if (!canvas.isConnected) renderer.forceContextLoss();
      ciudadStore.resetCanvas();
    };
  }, []);

  return <canvas ref={canvasRef} className="block h-full w-full" />;
}
