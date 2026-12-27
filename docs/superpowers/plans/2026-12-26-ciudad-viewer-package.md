# El visor de la ciudad como paquete — plan de ejecución

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sacar el motor wireframe de `/lab/ciudad`, el visor sólido de `/lab/survey` y los datos LiDAR a un repositorio nuevo (`ciudad-viewer`) publicado como `@alberthiggs/ciudad-viewer`, y que `alberthiggs.com` lo consuma sin cambio visible.

**Architecture:** El paquete compila con `tsup` a tres entradas ESM (`.` sin three, `./canvas` con three, `./survey` con three + R3F) que comparten chunks, así el store es una sola instancia y la web sigue partiendo el bundle con los mismos `lazy(() => import(...))`. La URL base de los datos es configuración (`setCityDataBase`, por defecto `/data/city`); la web los sigue sirviendo copiándolos del paquete en `predev`/`prebuild`. Los seis acoplamientos del motor con la web se rompen con una prop (`Hud lines`), un parámetro (`useScrollDrive({ holdId })`), un módulo nuevo (`dim.ts`), un `cx` interno y dos hooks copiados.

**Tech Stack:** TypeScript 5, React 19, three 0.185, @react-three/fiber 9 + drei 10 (solo `./survey`), tsup, vitest, eslint 9 + typescript-eslint + jsx-a11y, prettier, Node 22. Verificación con Playwright 1.66 (`channel: "chrome"`), pixelmatch.

**Spec:** `docs/superpowers/specs/2026-12-26-ciudad-viewer-package-design.md`

## Global Constraints

- Nada visible cambia en `/lab/ciudad`, `/lab/survey` ni en la sección Survey de la home; el look aprobado (wireframe cian) no se toca.
- Commits convencionales (`feat|fix|refactor|docs|test|chore|build`) terminados en `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`; **sin push, sin `gh repo create`, sin publicar** en ningún registro.
- Nunca imprimir `.dev.vars`.
- Node 22: `export PATH=/Users/alberthiggs/.nvm/versions/node/v22.21.1/bin:$PATH` antes de cualquier `npm`/`node`.
- La CSP de la web prohíbe `eval`: en Playwright se espera con `page.evaluate` en bucle, nunca `waitForFunction`.
- Repo nuevo: `/Users/alberthiggs/Documents/Develoment/projects/personal/ciudad-viewer` (abajo, `$PKG`). Web: este worktree (abajo, `$WEB`). Scratch: `/private/tmp/claude-501/s/069958162031/scratchpad` (abajo, `$SCRATCH`).
- Puertos: 5182 para la `vite preview` de la web (5180 lo usa otra sesión).
- Mismo código, mismas constantes: los módulos se mueven con `git mv`-equivalente (copia literal) y solo cambian las líneas de import y las URLs de datos; cualquier otra edición en un módulo movido es un error.

## Review Focus

1. `setCityDataBase("https://cdn.example/city/")` con barra final y URL absoluta → `cityDataUrl("index.json")` debe dar `https://cdn.example/city/index.json`, nunca `//`. (Task 2, `data.test.ts`.)
2. `useScrollDrive({ holdId })` cuando el elemento no existe o es más bajo que el viewport → sin hold, el vuelo es el normal. (Task 4, `holdRange` en `useScrollDrive.test.ts`.)
3. `cityDim` conserva su valor (0.62) tras mudarse: el test de la web (`tacoScan.test.ts`) lo sigue afirmando a través de la reexportación y el del paquete (`dim.test.ts`) lo fija. (Tasks 4 y 6.)
4. Un consumidor sin `@react-three/*` instalado: los grafos de `.` y `./canvas` no pueden alcanzar `@react-three`, y el de `.` tampoco `three`. (Task 5, `scripts/check-dist.mjs`.)
5. Una sola instancia del store: `ciudadStore` definido en exactamente un archivo de `dist/`; si no, el marco abre el velo sobre un store que el canvas nunca escribe. (Task 5, `scripts/check-dist.mjs`.)

---

### Task 1: Referencia antes de mover nada

**Files:**

- Create: `$SCRATCH/pwtest/capture.mjs`, `$SCRATCH/pwtest/compare.mjs`
- Output: `$SCRATCH/before/*.png`, `$SCRATCH/before/report.json`

**Interfaces:**

- Produces: `node capture.mjs <baseUrl> <outDir> <tag>` escribe, por tamaño `{2000x1100, 1280x800, 390x844}`: `ciudad-hero-{w}.png`, `ciudad-proyectos-{w}.png`, `ciudad-taco-{w}.png`, `ciudad-reduced-{w}.png`, `ciudad-nowebgl-{w}.png`, `survey-{w}.png`, `home-reforma-{w}.png`, `home-reforma-live-{w}.png`, y `report.json` con `{ hud: string, scrollHeight, longtasks: { count, maxMs, loadedAtMs }, consoleErrors: string[] }` por página. `node compare.mjs <dirA> <dirB> <outDir>` imprime `% píxeles distintos` por imagen y escribe `diff-*.png`.

- [ ] **Step 1: Build de la web tal como está y preview en 5182**

Run: `cd $WEB && npm run build && (npm run preview -- --port 5182 --strictPort &)`; luego `curl -s -o /dev/null -w "%{http_code}" http://localhost:5182/lab/ciudad`
Expected: `200`. Guardar los tamaños gzip de `dist/client/assets/*.js` en `$SCRATCH/before/chunks.txt` (`for f in dist/client/assets/*.js; do printf "%s %s\n" "$(gzip -c "$f" | wc -c)" "$f"; done | sort -n`).

- [ ] **Step 2: Escribir `capture.mjs`**

Chrome del sistema (`chromium.launch({ channel: "chrome" })`), un contexto por tamaño, `?v=<tag>` en cada URL (la caché HTML del Worker). Esperas con `page.evaluate` en bucle (poll 250 ms, máx 30 s): `/lab/ciudad` hasta que el `aside[aria-label="Datos del corredor"]` contenga `TILES 77 / 77`, luego 1200 ms. Proyectos: `scrollTo` al centro de `#proyectos`, 1500 ms. Taco: `#taco` rect → `scrollY = top + (height − vh) × 0.5`, 1000 ms. Reducido: contexto con `reducedMotion: "reduce"`, 1500 ms. Sin WebGL: `addInitScript` que hace que `HTMLCanvasElement.prototype.getContext` devuelva `null` para `webgl2`/`webgl`, 1500 ms; afirmar que el HUD contiene `VISTA FIJA`. `/lab/survey`: 6000 ms. Home: `scrollTo` a `#reforma`, 600 ms, captura; clic en `button:has-text("Launch viewer")`, 6000 ms, captura. Longtasks: en el contexto 2000×1100 de `/lab/ciudad`, `addInitScript` con `new PerformanceObserver(l => window.__lt.push(...l.getEntries())).observe({ type: "longtask", buffered: true })`; al llegar `TILES 77 / 77` leer `window.__lt` y `performance.now()`. Recoger `console` de tipo `error` y `pageerror` por página.

- [ ] **Step 3: Capturar el antes**

Run: `cd $SCRATCH/pwtest && node capture.mjs http://localhost:5182 $SCRATCH/before before`
Expected: 24 PNG y `report.json`; en el report, `hud` de `/lab/ciudad` incluye `TILES 77 / 77` (si dice `VISTA FIJA` el Chrome headless no da WebGL por hardware: relanzar con `headless: false`), `consoleErrors` vacío, `longtasks.count` 0.

- [ ] **Step 4: Escribir `compare.mjs`** (pixelmatch, `threshold: 0.1`, imprime `nombre: x.xx %`, escribe `diff-nombre.png`).

- [ ] **Step 5: Parar el preview** (`kill` del proceso de 5182) y dejar `$SCRATCH/before` intacto.

---

### Task 2: Esqueleto del paquete, con la configuración de datos

**Files:**

- Create: `$PKG/package.json`, `tsconfig.json`, `tsup.config.ts`, `vitest.config.ts`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `.gitignore`, `.nvmrc`, `src/data.ts`, `src/data.test.ts`, `src/cx.ts`, `src/hooks/usePrefersReducedMotion.ts`, `src/hooks/useWebGL.ts`

**Interfaces:**

- Produces: `setCityDataBase(url: string): void`, `getCityDataBase(): string`, `cityDataUrl(file: string): string` (en `src/data.ts`; base por defecto `"/data/city"`, sin barra final; `cityDataUrl("index.json")` → `"/data/city/index.json"`). `cx(...parts: Array<string | false | null | undefined>): string` (une con espacio, filtra falsy). `usePrefersReducedMotion(): boolean` y `useWebGL(): boolean | null`, copias literales de `$WEB/src/hooks/`.

- [ ] **Step 1: `git init` y `package.json`**

`name` `@alberthiggs/ciudad-viewer`, `version` `0.1.0`, `type` `module`, `sideEffects` `false`, `files` `["dist", "data", "README.md"]`, `engines.node` `>=22.0.0`, `exports`:

```json
{
  ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" },
  "./canvas": { "types": "./dist/canvas.d.ts", "import": "./dist/canvas.js" },
  "./survey": { "types": "./dist/survey.d.ts", "import": "./dist/survey.js" },
  "./package.json": "./package.json"
}
```

`scripts`: `build` `tsup`, `prepare` `tsup`, `typecheck` `tsc --noEmit`, `test` `vitest run`, `lint` `eslint .`, `format` `prettier --write .`, `format:check` `prettier --check .`, `check:dist` `node scripts/check-dist.mjs` (el script llega en Task 5). `peerDependencies`: `react` `^19.0.0`, `react-dom` `^19.0.0`, `three` `^0.185.0`, `@react-three/fiber` `^9.0.0`, `@react-three/drei` `^10.0.0`; `peerDependenciesMeta` marca los dos `@react-three/*` como `optional`. `devDependencies`: los cinco peers en las versiones exactas del `package.json` de la web (`^19.2.8`, `^0.185.1`, `^9.7.0`, `^10.7.8`), `@types/react`, `@types/react-dom`, `@types/three`, `typescript ^5.7.0`, `tsup`, `vitest ^5.1.2`, `eslint ^9.39.5`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-plugin-jsx-a11y`, `eslint-config-prettier`, `prettier ^3.8.1`. Sin campo `license` (decisión de Alberto; ver README).

- [ ] **Step 2: Configs**

`tsconfig.json`: el de la web sin `paths`, sin `types: ["vite/client"]`, sin `allowImportingTsExtensions`, `include: ["src", "scripts", "tsup.config.ts", "vitest.config.ts", "eslint.config.js"]`. `tsup.config.ts`: `entry: { index: "src/index.ts", canvas: "src/canvas.ts", survey: "src/survey.ts" }`, `format: ["esm"]`, `splitting: true`, `dts: true`, `sourcemap: true`, `clean: true`, `target: "es2022"`, `external: [/^three(\/.*)?$/, /^@react-three\//, "react", "react-dom", "react/jsx-runtime"]`. `vitest.config.ts`: `environment: "node"`, `include: ["src/**/*.test.ts"]`. `eslint.config.js`: el de la web con `ignores: ["dist/", "node_modules/"]`. `.prettierrc` y `.prettierignore` (`dist/`, `node_modules/`, `package-lock.json`, `data/`) copiados. `.gitignore`: `node_modules`, `dist`, `*.tgz`, `.DS_Store`. `.nvmrc`: `22`.

- [ ] **Step 3: Test de `data.ts`** (`src/data.test.ts`)

```ts
import { afterEach, describe, expect, it } from "vitest";
import { cityDataUrl, getCityDataBase, setCityDataBase } from "./data";

afterEach(() => setCityDataBase("/data/city"));

describe("city data base", () => {
  it("defaults to the site's /data/city", () => {
    expect(getCityDataBase()).toBe("/data/city");
    expect(cityDataUrl("index.json")).toBe("/data/city/index.json");
    expect(cityDataUrl("t_3_4.bin")).toBe("/data/city/t_3_4.bin");
  });
  it("accepts an absolute base and drops its trailing slash", () => {
    setCityDataBase("https://cdn.example/city/");
    expect(cityDataUrl("still-1600.webp")).toBe(
      "https://cdn.example/city/still-1600.webp",
    );
  });
});
```

- [ ] **Step 4: `npm install`, correr el test, ver que falla** (`npx vitest run src/data.test.ts` → FAIL, módulo inexistente).

- [ ] **Step 5: Implementar `src/data.ts`, `src/cx.ts` y copiar los dos hooks**; correr el test → PASS; `npx tsc --noEmit`, `npx eslint .`, `npx prettier --check .` en verde.

- [ ] **Step 6: Commit** `chore: scaffold the package with its data-base configuration`.

---

### Task 3: El visor sólido (`./survey`)

**Files:**

- Create: `$PKG/src/solid/{CityViewer.tsx,TileCache.ts,tileLoader.ts,geometry.ts,cityStore.ts,palette.ts,Timeline.tsx,BuildingTooltip.tsx,CacheStatus.tsx,useFlightControls.ts}` (copias de `$WEB/src/components/city/`), `$PKG/src/survey.ts`

**Interfaces:**

- Consumes: `cityDataUrl`, `usePrefersReducedMotion` (Task 2).
- Produces: `tileLoader.ts` exporta `fetchTile(tx, ty, signal?)`, `tileUrl(tx, ty)`, `tileKey`, tipos `ParsedTile`, `Building`, `BuildingAttrs`, `TileHeader` (sin `TILE_URL_BASE`); `palette.ts` exporta `MAX_BUILDING_HEIGHT`; `src/survey.ts` → `export { default } from "./solid/CityViewer";`.

- [ ] **Step 1: Copiar los diez archivos** tal cual a `src/solid/`.
- [ ] **Step 2: Cambios de import, y solo esos**: en `CityViewer.tsx` `~/hooks/usePrefersReducedMotion` → `../hooks/usePrefersReducedMotion` y `fetch("/data/city/index.json")` → `fetch(cityDataUrl("index.json"))` (import de `../data`); en `tileLoader.ts` quitar `TILE_URL_BASE` y `tileUrl = (tx, ty) => cityDataUrl(\`t*${tx}*${ty}.bin\`)`.
- [ ] **Step 3: `src/survey.ts`**; `npx tsc --noEmit` y `npx eslint .` en verde (los 3 avisos de `react-refresh` que hoy da la web no cuentan como error).
- [ ] **Step 4: Commit** `feat: move the solid Reforma viewer in as the survey entry`.

---

### Task 4: El motor wireframe (`.` y `./canvas`) y sus tests

**Files:**

- Create: `$PKG/src/wire/{CityCanvas.tsx,Hud.tsx,LandmarkLabels.tsx,StaticCity.tsx,ciudadStore.ts,corridor.ts,geojson.ts,landmarks.ts,roads.ts,sampleTile.ts,traffic.ts,trafficLayer.ts,viewer.ts,volumes.ts,wireframe.ts,useScrollDrive.ts,useVeilHole.ts}` + `{corridor,geojson,landmarks,roads,sampleTile,traffic,viewer,volumes,wireframe}.test.ts` (copias de `$WEB/src/components/ciudad/`), `$PKG/src/wire/dim.ts`, `dim.test.ts`, `useScrollDrive.test.ts`, `$PKG/src/index.ts`, `$PKG/src/canvas.ts`

**Interfaces:**

- Consumes: `cityDataUrl`, `cx` (Task 2); `fetchTile`, `ParsedTile`, `MAX_BUILDING_HEIGHT` de `../solid/` (Task 3).
- Produces: `Hud({ lines, still }: { lines: readonly string[]; still?: boolean })`; `useScrollDrive(options?: { holdId?: string }): void`; `holdRange(top: number, height: number, scrollY: number, viewportHeight: number): Hold | null` (exportado de `useScrollDrive.ts`); `roadsUrl(): string` en `roads.ts` (sustituye a `ROADS_URL`); `CITY_DIM = 0.62` y `cityDim(focus: number): number` en `dim.ts`; `src/canvas.ts` → `export { default } from "./wire/CityCanvas";`; `src/index.ts` con exactamente estas reexportaciones:

```ts
export { setCityDataBase, getCityDataBase, cityDataUrl } from "./data";
export { useWebGL } from "./hooks/useWebGL";
export { usePrefersReducedMotion } from "./hooks/usePrefersReducedMotion";
export {
  ciudadStore,
  useStation,
  useFlightPath,
  useLoadState,
  useViewer,
  useLandmarks,
  useHover,
  useTraffic,
} from "./wire/ciudadStore";
export type {
  TileSource,
  LoadState,
  PointerState,
  FrameRect,
  HoverState,
  TrafficSummary,
} from "./wire/ciudadStore";
export { Hud } from "./wire/Hud";
export { StaticCity } from "./wire/StaticCity";
export { LandmarkLabels } from "./wire/LandmarkLabels";
export { useScrollDrive } from "./wire/useScrollDrive";
export { useVeilHole, VEIL_ID, VEIL_SOLID_ID } from "./wire/useVeilHole";
export { cityDim, CITY_DIM } from "./wire/dim";
export {
  CAMERA,
  HOLD_DRIFT,
  flightProgress,
  scrollProgress,
  stationAt,
  stationIndex,
  cameraPose,
  damp,
} from "./wire/corridor";
export type { FlightPath, Hold, Pose, Vec2, Vec3 } from "./wire/corridor";
export {
  ORBIT,
  INITIAL_VIEWER,
  VIEWER_PITCH,
  VIEWER_ZOOM,
  PLAY_SECONDS,
  clamp01,
  clampZoom,
  clampPitch,
  orbitPose,
  advancePlayhead,
  pinchZoom,
  playheadLabel,
  zoomLabel,
  holePolygon,
} from "./wire/viewer";
export type { ViewerState } from "./wire/viewer";
export {
  LANDMARKS,
  LABELS_ID,
  LABEL_ATTR,
  matchLandmark,
  nearestStation,
  yawToward,
  ringCentroid,
  formatHeight,
  formatPublished,
} from "./wire/landmarks";
export type { Landmark, LandmarkDef } from "./wire/landmarks";
export {
  HERO_COORDS,
  heroPoint,
  formatCoords,
  formatMetres,
} from "./wire/geojson";
export type { HeroPoint, HeroPointProperties } from "./wire/geojson";
export { fetchTile, tileUrl, tileKey } from "./solid/tileLoader";
export type {
  ParsedTile,
  Building,
  BuildingAttrs,
  TileHeader,
} from "./solid/tileLoader";
```

- [ ] **Step 1: Tests nuevos, que fallan**

`dim.test.ts` (las tres afirmaciones que hoy viven en `tacoScan.test.ts`): `cityDim(0)` → `1`; `cityDim(1)` → `0.38` (`toBeCloseTo(…, 9)`); `cityDim(0.5)` → `0.69`. `useScrollDrive.test.ts` sobre `holdRange`: `holdRange(1000, 3000, 0, 900)` → `{ start: 1000, end: 3100, drift: 0.1 }`; `holdRange(1000, 800, 0, 900)` → `null` (más bajo que el viewport); con `scrollY = 400` el `start` se desplaza a `1400`. Run: `npx vitest run src/wire` → FAIL.

- [ ] **Step 2: Copiar los 17 módulos y los 9 tests** a `src/wire/`.

- [ ] **Step 3: Cambios de import y acoplamientos, y solo esos**
  - `~/components/city/tileLoader` → `../solid/tileLoader`; `~/components/city/palette` → `../solid/palette` (en `CityCanvas`, `sampleTile`, `volumes`, `wireframe` y los tests `volumes`/`wireframe`).
  - `LandmarkLabels.tsx`: `~/lib/cn` → `cx` de `../cx`.
  - `CityCanvas.tsx`: `import { cityDim } from "./tacoScan"` → `from "./dim"`; `const INDEX_URL = "/data/city/index.json"` → `const indexUrl = () => cityDataUrl("index.json")` y `fetch(indexUrl(), …)`; `ROADS_URL` → `roadsUrl()`.
  - `roads.ts`: `export const ROADS_URL = "/data/city/roads.bin"` → `export const roadsUrl = (): string => cityDataUrl("roads.bin")`.
  - `StaticCity.tsx`: `src`/`portraitSrc` sobre `cityDataUrl(\`still-${w}.webp\`)` / `cityDataUrl(\`still-portrait-${w}.webp\`)`.
  - `Hud.tsx`: sin `./copy`; prop `lines`; el `map` recorre `lines`.
  - `useScrollDrive.ts`: sin `./copy`; `holdRange` exportado y puro; `tacoHold(vh, holdId)` devuelve `null` sin `holdId` o sin elemento; `useScrollDrive({ holdId } = {})`, `holdId` en el array de dependencias del efecto.
  - `dim.ts`: `CITY_DIM` y `cityDim` con el `clamp01` de `./viewer` y los comentarios que hoy tienen en `tacoScan.ts`.

- [ ] **Step 4: `src/index.ts`, `src/canvas.ts`**; Run: `npx vitest run` → todos en verde (9 archivos movidos + `data` + `dim` + `useScrollDrive`); `npx tsc --noEmit`, `npx eslint .`, `npx prettier --check .` en verde.

- [ ] **Step 5: Commit** `feat: move the wireframe city engine in as the root and canvas entries`.

---

### Task 5: Build, comprobación del `dist`, datos, script de calles y README

**Files:**

- Create: `$PKG/scripts/check-dist.mjs`, `$PKG/data/city/**` (84 archivos de `$WEB/public/data/city/`), `$PKG/scripts/bake-roads.py`, `$PKG/README.md`

**Interfaces:**

- Produces: `npm run build` deja `dist/{index,canvas,survey}.js` + `.d.ts` + chunks; `npm run check:dist` sale 0 cuando (a) el grafo estático desde `dist/index.js` no importa `three` ni `@react-three/*`, (b) el de `dist/canvas.js` no importa `@react-three/*`, (c) `ciudadStore` (`const ciudadStore =`) aparece en exactamente un archivo de `dist/*.js`; imprime los tres hechos. `scripts/bake-roads.py` escribe `data/city/roads.bin` (`CITY = ROOT / "data" / "city"`; docstring actualizado).

- [ ] **Step 1: `npm run build`**; Expected: `dist/index.js`, `dist/canvas.js`, `dist/survey.js`, `dist/*.d.ts`, uno o más `dist/chunk-*.js`.
- [ ] **Step 2: `scripts/check-dist.mjs`** (recorre `import … from "…"` / `import("…")` estáticos con una regex desde cada entrada, resolviendo solo rutas relativas dentro de `dist/`). Run: `npm run check:dist` → exit 0 con las tres líneas.
- [ ] **Step 3: Datos y script**: `cp -R $WEB/public/data/city $PKG/data/city`; `ls $PKG/data/city | wc -l` → `84`; `bake-roads.py` con la ruta nueva; `python3 -c "import ast,sys; ast.parse(open('scripts/bake-roads.py').read())"` → sin error.
- [ ] **Step 4: README.md** (inglés, como el de la web): qué es (una frase + la cifra 12,414 / 3.9 MB), instalación por etiqueta git (`"@alberthiggs/ciudad-viewer": "github:alberto-moreno-sa/ciudad-viewer#v0.1.0"`, se compila al instalar con `prepare`), las tres entradas con un ejemplo cada una (`Hud lines`, `useScrollDrive({ holdId })`, `lazy(() => import("@alberthiggs/ciudad-viewer/canvas"))`), `setCityDataBase`, los tokens Tailwind que el consumidor debe definir (`--color-accent`, `--color-text-primary`, `--color-text-muted`, `--font-mono`) y el `@source` de `dist`, los archivos de `data/city/` (`index.json`, `t_{x}_{y}.bin`, `roads.bin`, `still-{1000,1600,2400}.webp`, `still-portrait-{720,1080}.webp`) y de dónde salen (`cdmx-lidar`), regenerar `roads.bin` (`python3 scripts/bake-roads.py --fetch /tmp/osm`, necesita `pyproj`), regenerar las imágenes fijas (cargar `/lab/ciudad` a 2400×1350 y a 1080×1920 con `TILES 77 / 77` y el tráfico en marcha, ocultar todo menos el canvas, capturar el lienzo, `cwebp -q 82` a 2400/1600/1000 y 1080/720), desarrollo (`npm run build|test|typecheck|lint|format:check|check:dist`), créditos INEGI / Overture / OSM con la frase en español que exigen los términos de INEGI, origen (extraído de `alberthiggs.com` en 15faf9a) y una línea "License: to be decided".
- [ ] **Step 5: `npx prettier --check .`** en verde (README incluido). **Commit** `feat: ship the LiDAR tiles, the roads baker and the README` (data y script en un commit; README puede ir en `docs:` aparte).
- [ ] **Step 6: `npm pack`** → `$PKG/alberthiggs-ciudad-viewer-0.1.0.tgz` (ignorado por git). `tar tzf` debe listar `package/dist/…`, `package/data/city/index.json`, `package/README.md` y **ningún** `src/`.

---

### Task 6: La web consume el paquete

**Files:**

- Modify: `$WEB/package.json`, `package-lock.json`, `.gitignore`, `src/styles.css`, `src/components/ciudad/CiudadHero.tsx`, `CoordinatesCard.tsx`, `tacoScan.ts`, `stations/ReformaFrame.tsx`, `stations/ReformaControls.tsx`, `stations/StationTaco.tsx`, `src/components/Survey.tsx`, `src/routes/lab/survey.tsx`, `README.md`
- Create: `$WEB/scripts/sync-city-data.mjs`
- Delete: `src/components/city/` (10), `src/hooks/useWebGL.ts`, los 17 módulos + 9 tests del motor en `src/components/ciudad/`, `public/data/city/` (84), `scripts/bake-roads.py`

**Interfaces:**

- Consumes: todo lo de `src/index.ts` (Task 4) y las entradas `./canvas` y `./survey`.
- Produces: `node scripts/sync-city-data.mjs` copia `node_modules/@alberthiggs/ciudad-viewer/data/city` → `public/data/city` (borra el destino antes; si falta `index.json` en el origen imprime `[sync-city-data] … is missing; run npm install first.` y sale 1).

- [ ] **Step 1: Dependencias**: `npm uninstall @types/three` (`three`, `@react-three/fiber` y `@react-three/drei` se quedan: son peers del paquete y la web consume `./survey`, así que debe aportarlos; sin ellos Vite sustituye los peers opcionales por un stub y el build falla); `npm install $PKG/alberthiggs-ciudad-viewer-0.1.0.tgz` (consumo por `file:` para verificar; la etiqueta se fija en Task 7). `scripts.predev` y `scripts.prebuild` = `node scripts/sync-city-data.mjs`.
- [ ] **Step 2: `scripts/sync-city-data.mjs`** y `/public/data/city` en `.gitignore` (con el comentario "synced from @alberthiggs/ciudad-viewer by scripts/sync-city-data.mjs"); `git rm -r --cached public/data/city`; Run: `node scripts/sync-city-data.mjs && ls public/data/city | wc -l` → `84`. Comprobar el fallo claro: `mv node_modules/@alberthiggs/ciudad-viewer/data/city /tmp/x && node scripts/sync-city-data.mjs; echo $?` → mensaje y `1`; deshacer el `mv`.
- [ ] **Step 3: Recablear imports**
  - `CiudadHero.tsx`: `useWebGL`, `ciudadStore`, `useLoadState`, `Hud`, `StaticCity`, `LandmarkLabels`, `useScrollDrive`, `VEIL_ID`, `VEIL_SOLID_ID` desde `@alberthiggs/ciudad-viewer`; `lazy(() => import("@alberthiggs/ciudad-viewer/canvas"))`; `useScrollDrive({ holdId: TACO_STATION_ID })` (import de `./copy`, junto a `STATIONS`); `<Hud lines={HUD_LINES} still={still} />`.
  - `CoordinatesCard.tsx`: `HERO_COORDS`, `formatCoords`, `heroPoint` desde el paquete.
  - `stations/ReformaFrame.tsx` y `ReformaControls.tsx`: todo lo que venía de `../ciudadStore`, `../corridor`, `../geojson`, `../landmarks`, `../useVeilHole`, `../viewer` desde el paquete (un solo import).
  - `stations/StationTaco.tsx`: `ciudadStore`, `useFlightPath`, `useStation`, `stationAt`, `formatMetres` desde el paquete.
  - `tacoScan.ts`: borrar `CITY_DIM` y `cityDim` locales; `export { cityDim, CITY_DIM } from "@alberthiggs/ciudad-viewer";` (el test no cambia).
  - `Survey.tsx` y `routes/lab/survey.tsx`: `lazy(() => import("@alberthiggs/ciudad-viewer/survey"))`.
  - `styles.css`: tras `@source not "../.claude";` añadir `@source "../node_modules/@alberthiggs/ciudad-viewer/dist";`.
- [ ] **Step 4: Borrar lo movido** (`git rm`) y la carpeta `src/components/city`. `grep -rn "components/city\|hooks/useWebGL\|\./CityCanvas\|\./ciudadStore\|\./corridor\|\./geojson\|\./viewer\|\./landmarks\|\./useVeilHole\|\./useScrollDrive\|\./Hud\|\./StaticCity\|\./LandmarkLabels" src` → vacío.
- [ ] **Step 5: Puerta**: `npx tsc --noEmit -p .`, `npx eslint .` (0 errores; los 3 avisos previos de `react-refresh` siguen), `npx prettier --check .`, `npx vitest run` (quedan `copy`, `stationContent`, `tacoScan`, `taco/layers`), `npm run build`. Guardar `dist/client/assets/*.js` gzip en `$SCRATCH/after/chunks.txt`.
- [ ] **Step 6: README de la web**: fila `3D` de la tabla → `@alberthiggs/ciudad-viewer (three.js, @react-three/fiber)`; en Project Structure quitar el bloque `city/` y `public/data/city/` pasa a "synced from the package at `predev`/`prebuild`"; una línea en Features o en Getting Started diciendo que el visor y sus datos viven en el paquete.
- [ ] **Step 7: Commit** `refactor: consume the city viewer from @alberthiggs/ciudad-viewer` (un commit; el mensaje lista lo que se fue y lo que se quedó, y avisa de que la dependencia apunta a un `file:` local hasta que exista la etiqueta).

---

### Task 7: Verificación contra la referencia

- [ ] **Step 1: Preview del after** en 5182 (`npm run preview -- --port 5182 --strictPort`); `curl` 200.
- [ ] **Step 2: Capturar el después**: `node capture.mjs http://localhost:5182 $SCRATCH/after after`; Expected: `hud` con `TILES 77 / 77`, `consoleErrors` vacío, `longtasks.count` 0, `nowebgl` con `VISTA FIJA`.
- [ ] **Step 3: Comparar**: `node compare.mjs $SCRATCH/before $SCRATCH/after $SCRATCH/diff`. Expected: `ciudad-reduced-*`, `ciudad-nowebgl-*`, `home-reforma-*` al 0.00 %; `ciudad-hero/proyectos/taco`, `survey`, `home-reforma-live` por debajo del 2 % y las diferencias solo en el tráfico y los fundidos (mirar los `diff-*.png`: nada en HUD, velo, etiquetas, tipografía). Mismo `scrollHeight` por tamaño.
- [ ] **Step 4: SSR**: `curl -s http://localhost:5182/lab/ciudad?v=ssr | grep -c "CORREDOR REFORMA"` → `1`, `grep -c "<canvas"` → `0`.
- [ ] **Step 5: Chunks**: tabla antes/después (gzip) del chunk de la ruta `ciudad`, del canvas, del `three` compartido y del visor sólido; esperado: iguales a ±1 KB.
- [ ] **Step 6: Si algo difiere**, arreglar en el repo que toque, re-`pack`, reinstalar (`npm install $PKG/*.tgz`), repetir desde el Step 1. Parar el preview al acabar.
- [ ] **Step 7: Etiqueta local y consumo por git**: en `$PKG`, `git tag v0.1.0`; en `$WEB`, `npm uninstall @alberthiggs/ciudad-viewer && npm install "git+file://$PKG#v0.1.0"` (ejercita `prepare` + `files` igual que lo hará GitHub); `npm run build` en verde; `ls public/data/city | wc -l` → `84`. Commit `build: take the city viewer from its git tag (local until published)` dejando claro en el mensaje que la URL pasa a `github:alberto-moreno-sa/ciudad-viewer#v0.1.0` cuando Alberto publique el repo.
- [ ] **Step 8: Enseñar a Alberto** las capturas antes/después (hero, Proyectos, taco a 2000 y 390; reduced; survey; home) y la tabla de chunks; informar de longtasks y errores de consola tal cual salieron.

---

### Task 8: Revisión

- [ ] **Step 1: Revisor fresco** (`code-reviewer`) sobre `git diff 15faf9a..HEAD` de la web y sobre `$PKG` completo, con la spec y este plan como contexto; preguntas concretas: ¿algún módulo movido cambió más allá de imports/URLs? ¿`sideEffects: false` es cierto para cada módulo? ¿el README documenta todo lo que la web necesita saber?
- [ ] **Step 2: Arreglar lo CRITICAL/HIGH**, re-correr las puertas de ambos repos, commit.
- [ ] **Step 3: Estado final**: ambos repos con árbol limpio, nada pusheado; `git log --oneline` de ambos en el informe.
