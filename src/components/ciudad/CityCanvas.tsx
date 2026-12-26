/**
 * ciudad/CityCanvas.tsx — The measured city, as wire, driven by scroll.
 *
 * Client-only. Streams the CDMX LiDAR tiles (77 × ~50 KB under
 * `/data/city/`) nearest-first around the camera, turns each into two
 * `LineSegments` — building edges and a sparse ground wire — and flies a camera
 * along the 50 flight stations as the page scrolls. Nothing blocks: the HTML
 * is already on screen, the reference grid draws on the first frame, and each
 * tile fades in as it lands.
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
  Fog,
  Group,
  LineBasicMaterial,
  LineSegments,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { fetchTile, type ParsedTile } from "~/components/city/tileLoader";
import { MAX_BUILDING_HEIGHT } from "~/components/city/palette";
import { ciudadStore } from "./ciudadStore";
import { cityDim } from "./tacoScan";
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

/** One tile → one group of two draw calls, positioned in scene metres. */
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
  const group = new Group();
  group.position.set(tile.x0 - origin[0], tile.y1 - origin[1], 0);
  group.add(
    new LineSegments(edges, edgeMat),
    new LineSegments(ground, groundMat),
  );
  return {
    group,
    materials: [edgeMat, groundMat],
    geometries: [edges, ground],
    born: now,
    fading: true,
  };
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
      queue: [] as QueuedTile[],
      active: 0,
      loaded: 0,
      bytes: 0,
      dirty: true,
      snapped: false,
      readyPending: false,
      stopped: false,
    };
    const controller = new AbortController();
    const { signal } = controller;
    const cur = { pos: new Vector3(), tgt: new Vector3() };

    // ── Sizing ────────────────────────────────────────────────────────────
    const host = canvas.parentElement ?? canvas;
    const resize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // On wide screens the copy sits on the left; render the left part of a
      // wider frame so the avenue's vanishing point lands right of centre.
      if (w > h) camera.setViewOffset(w * VIEW_WIDEN, h, 0, 0, w, h);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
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
    };

    /** Pull the tile nearest the camera's current station off the queue. */
    const nextTile = (): QueuedTile | undefined => {
      if (!state.path || state.queue.length === 0) return undefined;
      const [sx, sy] = stationAt(
        ciudadStore.getProgress(),
        state.path.stations,
      );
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
          .then((tile) => addTile(tile, q.bytes))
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
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      let dirty = state.dirty;
      state.dirty = false;

      if (state.path) {
        const p = ciudadStore.getProgress();
        const pose = cameraPose(p, state.path, state.origin);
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

      // Station 04 dims the wire while the taco is in focus. A new dim
      // restyles every tile; otherwise only the ones still fading in.
      const dim = cityDim(ciudadStore.getFocus());
      const redim = dim !== appliedDim;
      appliedDim = dim;
      for (const n of state.nodes) {
        if (!n.fading && !redim) continue;
        let k = 1;
        if (n.fading) {
          const t = Math.min(1, (now - n.born) / FADE_MS);
          k = easeOutCubic(t);
          if (t >= 1) n.fading = false;
        }
        n.materials[0].opacity = EDGE_OPACITY * k * dim;
        n.materials[1].opacity = GROUND_OPACITY * k * dim;
        dirty = true;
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
      }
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
