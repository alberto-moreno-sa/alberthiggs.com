/**
 * ciudad/trafficLayer.ts — The streets and the traffic on them, in one group.
 *
 * The streets are a static `LineSegments` of every edge in the graph, in the
 * wire's dim cyan and barely there: enough that the movement reads as
 * traffic on streets rather than sparks in the dark. Every agent is then a
 * stroke with a dot on its head, and the two kinds of agent are told apart
 * by shape and by colour: a vehicle's stroke lies along its street, twelve
 * metres of amber behind a four-pixel headlight (Metrobús in its own red,
 * cyclists a pale mint); a person's stands up, a 1.7 m tick of near-white
 * on the sidewalk under a two-pixel head. The cyan city uses neither
 * colour, so both are figure against its ground. Alpha rides in the vertex
 * colours; the dots read the stroke buffer through an interleaved view, so
 * one write a frame serves both; all take the scene's fog, draw after the
 * glass and never write depth, so the wire shows through them. The draw
 * ranges follow the simulation's live counts, so a thinned rush hour costs
 * the GPU only what moves.
 */
import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Group,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Points,
  PointsMaterial,
} from "three";
import type { RoadNetwork } from "./roads";
import {
  KIND_BUS,
  KIND_CAR,
  KIND_CYCLIST,
  KIND_PERSON,
  writePositions,
  type Kind,
  type Traffic,
} from "./traffic";
import { WIRE_DIM, type Rgb } from "./wireframe";

interface Style {
  rgb: Rgb;
  /** alpha at the head of the stroke and at its tail */
  head: number;
  tail: number;
}

/** How each kind is drawn; the head dot's size is per group below. */
const STYLE: Record<Kind, Style> = {
  [KIND_CAR]: { rgb: [1.0, 0.72, 0.36], head: 1, tail: 0.14 },
  [KIND_BUS]: { rgb: [1.0, 0.36, 0.3], head: 1, tail: 0.2 },
  [KIND_CYCLIST]: { rgb: [0.6, 1.0, 0.86], head: 0.9, tail: 0.14 },
  [KIND_PERSON]: { rgb: [0.9, 0.98, 1.0], head: 1, tail: 0.6 },
};
const VEHICLE_HEAD_PX = 4;
const PERSON_HEAD_PX = 3;
/** Street alpha per class: major, minor, walk, cycle. */
const STREET_ALPHA = [0.3, 0.16, 0.07, 0.16];
/** Drawn after the building glass (renderOrder 1). */
const RENDER_ORDER = 2;

export interface TrafficLayer {
  /** Add this to the scene: streets, strokes and heads. */
  group: Group;
  /** Rewrite every position from the simulation's state. */
  update(net: RoadNetwork, tr: Traffic): void;
  /** 0–1: fade-in and the station dim, together. */
  setOpacity(k: number): void;
  dispose(): void;
}

const lineMaterial = (): LineBasicMaterial =>
  new LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

const place = <T extends LineSegments | Points>(object: T): T => {
  object.renderOrder = RENDER_ORDER;
  object.frustumCulled = false;
  return object;
};

/** Every edge of the graph as segments, with its class's alpha. */
const streetGeometry = (net: RoadNetwork): BufferGeometry => {
  let segments = 0;
  for (const e of net.edges) segments += e.pts.length / 3 - 1;
  const positions = new Float32Array(segments * 6);
  const colors = new Float32Array(segments * 8);
  let p = 0;
  let c = 0;
  for (const e of net.edges) {
    const alpha = STREET_ALPHA[e.cls];
    const n = e.pts.length / 3;
    for (let i = 0; i < n - 1; i++) {
      positions.set(e.pts.subarray(i * 3, i * 3 + 6), p);
      p += 6;
      for (let v = 0; v < 2; v++) {
        colors[c++] = WIRE_DIM[0];
        colors[c++] = WIRE_DIM[1];
        colors[c++] = WIRE_DIM[2];
        colors[c++] = alpha;
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(positions, 3));
  g.setAttribute("color", new BufferAttribute(colors, 4));
  return g;
};

interface Strokes {
  positions: Float32Array;
  objects: [LineSegments, Points];
  materials: [LineBasicMaterial, PointsMaterial];
  geometries: [BufferGeometry, BufferGeometry];
  mark(): void;
  /** draw the first `n` strokes and heads */
  setLive(n: number): void;
}

/**
 * `count` strokes of two vertices each, coloured by the kind at
 * `kinds[first + i]`, with a dot on every head.
 */
const strokes = (
  kinds: Uint8Array,
  first: number,
  count: number,
  headPx: number,
): Strokes => {
  const positions = new Float32Array(count * 6);
  const colors = new Float32Array(count * 8);
  for (let i = 0; i < count; i++) {
    const { rgb, head, tail } = STYLE[kinds[first + i] as Kind];
    colors.set([...rgb, tail, ...rgb, head], i * 8);
  }
  const position = new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage);
  const lineGeometry = new BufferGeometry();
  lineGeometry.setAttribute("position", position);
  lineGeometry.setAttribute("color", new BufferAttribute(colors, 4));
  const lines = place(new LineSegments(lineGeometry, lineMaterial()));

  const headBuffer = new InterleavedBuffer(positions, 6).setUsage(
    DynamicDrawUsage,
  );
  const headGeometry = new BufferGeometry();
  headGeometry.setAttribute(
    "position",
    new InterleavedBufferAttribute(headBuffer, 3, 3),
  );
  headGeometry.setAttribute(
    "color",
    new InterleavedBufferAttribute(new InterleavedBuffer(colors, 8), 4, 4),
  );
  const headMaterial = new PointsMaterial({
    vertexColors: true,
    size: headPx,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const heads = place(new Points(headGeometry, headMaterial));

  return {
    positions,
    objects: [lines, heads],
    materials: [lines.material as LineBasicMaterial, headMaterial],
    geometries: [lineGeometry, headGeometry],
    mark() {
      position.needsUpdate = true;
      headBuffer.needsUpdate = true;
    },
    setLive(n) {
      lineGeometry.setDrawRange(0, n * 2);
      headGeometry.setDrawRange(0, n);
    },
  };
};

export const createTrafficLayer = (
  net: RoadNetwork,
  tr: Traffic,
): TrafficLayer => {
  const group = new Group();
  const streets = place(new LineSegments(streetGeometry(net), lineMaterial()));
  group.add(streets);

  const vehicles = strokes(tr.kind, 0, tr.vehicles, VEHICLE_HEAD_PX);
  const people = strokes(tr.kind, tr.vehicles, tr.people, PERSON_HEAD_PX);
  group.add(...vehicles.objects, ...people.objects);

  const materials: Material[] = [
    streets.material as Material,
    ...vehicles.materials,
    ...people.materials,
  ];

  return {
    group,
    update(network, sim) {
      writePositions(network, sim, vehicles.positions, people.positions);
      vehicles.setLive(sim.liveVehicles);
      people.setLive(sim.livePeople);
      vehicles.mark();
      people.mark();
    },
    setOpacity(k) {
      for (const m of materials) m.opacity = k;
      group.visible = k > 0;
    },
    dispose() {
      streets.geometry.dispose();
      for (const g of [...vehicles.geometries, ...people.geometries])
        g.dispose();
      for (const m of materials) m.dispose();
    },
  };
};
