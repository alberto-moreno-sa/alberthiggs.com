# El visor de la ciudad como paquete propio — diseño

Fecha: 2026-12-26 · Rama de la web: `claude/agitated-chebyshev-55357f` (sobre
`claude/distracted-bose-d2a98a`, 15faf9a) · Estado: **aprobado por Alberto el 2026-12-26**
(las tres decisiones de abajo, tal como se propusieron).

## Intención

Todo lo que es mapa y gráficos — el motor wireframe de `/lab/ciudad`, el
visor sólido de `/lab/survey`, los tiles LiDAR, las calles y las imágenes
fijas — sale de `alberthiggs.com` a un repositorio propio que la web consume
como paquete npm. La web conserva lo que es sitio: el hero, las estaciones,
el escáner del taco, el copy, los datos del CMS y las rutas. Nada visible
cambia: mismas páginas, mismo look, misma carga inicial.

## Objetivos / no objetivos / anti-objetivos

- Objetivo: `/lab/ciudad`, `/lab/survey` y la sección Survey de la home
  idénticas en captura (2000×1100, 1280×800, 390×844) antes y después.
- Objetivo: la primera carga sigue sin tareas largas y el fallback sin WebGL
  sigue mostrando la imagen fija.
- Objetivo: el repo nuevo se sostiene solo: `tsc`, `eslint`, `prettier`,
  `vitest` en verde y un README que explique los datos, `bake-roads.py` y
  cómo regenerar las imágenes fijas.
- No objetivo: cambiar el look aprobado (wireframe cian; nada de bloques
  sólidos), la home o el comportamiento de `/lab/survey`.
- No objetivo: publicar nada en GitHub o en un registro en esta tanda; se
  deja todo commiteado y sin push hasta que Alberto lo pida.
- Anti-objetivo: un iframe o módulo remoto. El scroll mueve la cámara, el
  marco del visor abre un hueco en el velo y el taco atenúa la ciudad, y
  todo pasa por el store: tiene que ser el mismo módulo en la misma página.

## Restricciones

- Commits convencionales con `Co-Authored-By: Claude Fable 5.1
<noreply@anthropic.com>`; sin push, sin `gh repo create`, sin publicar.
- No imprimir `.dev.vars`.
- Node 22 (`/Users/alberthiggs/.nvm/versions/node/v22.21.1/bin`).
- La CSP de la web prohíbe `eval`: las verificaciones con Playwright usan
  `page.evaluate` en bucle, no `waitForFunction`.

## Enfoques considerados

1. **Repo nuevo publicado como paquete npm, datos servidos por la web desde
   el propio paquete** — el elegido (abajo). Un solo módulo en la página,
   el store compartido, el bundle se parte igual que hoy.
2. Carpeta `viewer/` dentro de `cdmx-lidar` (el pipeline Python que genera
   los tiles). Descartado: una dependencia npm por etiqueta git instala la
   raíz del repo, así que el `package.json` tendría que vivir en la raíz del
   pipeline; mezcla dos toolchains y ata cada versión del visor a un release
   del pipeline. Queda como opción si algún día el visor y los tiles tienen
   que versionarse juntos.
3. Iframe o módulo remoto. Descartado por lo dicho en anti-objetivos.

## Decisiones

### 1. Repo nuevo (aprobado)

Propuesta: `ciudad-viewer`, en
`/Users/alberthiggs/Documents/Develoment/projects/personal/ciudad-viewer`,
remoto `github:alberto-moreno-sa/ciudad-viewer` **público** (como
`alberthiggs.com` y `cdmx-lidar`), creado por Alberto o con su OK en el
chat. Nota: el `gh` de esta máquina está autenticado con otra cuenta
(`alberto2-moreno_loreal`), así que crear el repo desde aquí exigiría
cambiar de cuenta.

### 2. Nombre del paquete y canal (aprobado)

Propuesta: `@alberthiggs/ciudad-viewer`, consumido por **etiqueta git**
(`"@alberthiggs/ciudad-viewer": "github:alberto-moreno-sa/ciudad-viewer#v0.1.0"`).
Con el repo público, `npm ci` funciona sin tokens en local y en el workflow
de GitHub Actions de la web; el paquete se compila al instalar con un script
`prepare` (`tsup`, segundos). Alternativa: GitHub Packages, que obliga al
scope `@alberto-moreno-sa`, a un `.npmrc` y a un token de lectura en el
workflow y en cada clon, incluso siendo público.

Mientras se verifica, la web lo consume por `file:../ciudad-viewer`; la
versión se fija en `package.json` solo cuando Alberto apruebe la etiqueta.

### 3. Dónde se sirven los datos (aprobado: A) (5.3 MB: 77 tiles, `index.json`,

`roads.bin`, 5 WebP)

Propuesta (**A**): los datos viven en el repo nuevo, en `data/city/`, y la
web los sigue sirviendo en `/data/city/*` con las mismas URLs, el mismo
`public/_headers` y la misma CSP: un script `scripts/sync-city-data.mjs`
los copia de `node_modules/@alberthiggs/ciudad-viewer/data/city` a
`public/data/city` en `predev` y `prebuild`, y `public/data/city` pasa a
estar en `.gitignore`. Una sola fuente de verdad, cero infraestructura,
primera carga idéntica (mismo origen).

Alternativas, para después o si prefiere ahora:

- **B** R2 con dominio propio (p. ej. `data.alberthiggs.com`): bucket,
  dominio, CORS en el bucket, `connect-src`/`img-src` en la CSP, subida de
  84 objetos con `wrangler r2 object put`; la web llama
  `setCityDataBase("https://data.alberthiggs.com/city")`. Segunda conexión
  en la primera carga.
- **C** Cloudflare Pages ligado al repo nuevo sirviendo `data/`: igual que
  B en CORS y CSP, pero sin bucket ni subida manual; exige el repo en
  GitHub.

Sea cual sea, la URL base de los datos es configuración del paquete
(`setCityDataBase`, por defecto `/data/city`): pasar de A a B o C es una
línea en la web más la CSP.

## Qué se mueve al paquete

Motor de `src/components/ciudad/` (≈3,950 líneas): `CityCanvas.tsx`,
`Hud.tsx`, `LandmarkLabels.tsx`, `StaticCity.tsx`, `ciudadStore.ts`,
`corridor.ts`, `geojson.ts`, `landmarks.ts`, `roads.ts`, `sampleTile.ts`,
`traffic.ts`, `trafficLayer.ts`, `viewer.ts`, `volumes.ts`, `wireframe.ts`,
`useScrollDrive.ts`, `useVeilHole.ts`, con sus tests: `corridor`,
`geojson`, `landmarks`, `roads`, `sampleTile`, `traffic`, `viewer`,
`volumes`, `wireframe` (≈1,340 líneas).

Visor completo y cargador de `src/components/city/` (1,674 líneas):
`CityViewer.tsx`, `TileCache.ts`, `tileLoader.ts`, `geometry.ts`,
`cityStore.ts`, `palette.ts`, `Timeline.tsx`, `BuildingTooltip.tsx`,
`CacheStatus.tsx`, `useFlightControls.ts`.

También: `src/hooks/useWebGL.ts` (solo lo usa el hero y describe lo que el
visor necesita), `cityDim` de `tacoScan.ts` (el canvas lo aplica cada
frame; `tacoScan.ts` lo importará del paquete), `public/data/city/`,
`scripts/bake-roads.py` (escribe en `data/city/roads.bin`) y la dependencia
`@types/three`. `three`, `@react-three/fiber` y `@react-three/drei` se quedan:
son peers del paquete y la web, que consume `./survey`, debe aportarlos
(sin ellos Vite sustituye los peers opcionales por un stub y el build falla).

## Qué se queda en la web

`CiudadHero.tsx`, `CoordinatesCard.tsx`, `StationHeader.tsx`,
`StationSection.tsx`, `useStationReveal.ts`, `copy.ts`, `siteData.ts`,
`siteSnapshot.ts`, `stationContent.ts`, `stations/*` (incluidos
`ReformaFrame.tsx` y `ReformaControls.tsx`, UI del sitio sobre el store),
`ScanBed.tsx`, `tacoScan.ts`, `components/taco/*`, las rutas
`src/routes/lab/ciudad.tsx` y `src/routes/lab/survey.tsx`,
`src/components/Survey.tsx`, el CSS de `.ciudad` / `.ciudad-veil` en
`styles.css`, `public/_headers` y la CSP. Tests que se quedan: `copy`,
`stationContent`, `tacoScan` (sin `cityDim`), `taco/layers`.

## Los acoplamientos del motor con la web, y cómo se rompen

Inventariados en la rama; son estos y no más:

| Hoy                                                                                        | En el paquete                                                                                 |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `LandmarkLabels` → `~/lib/cn`                                                              | un `cx` interno de tres líneas (solo une clases; no hay conflictos que fusionar)              |
| `CityViewer` → `~/hooks/usePrefersReducedMotion`                                           | copia del hook en el paquete                                                                  |
| `CiudadHero` → `~/hooks/useWebGL`                                                          | el hook se muda al paquete y la web lo importa de ahí                                         |
| `Hud` → `HUD_LINES` de `copy.ts`                                                           | prop `lines: readonly string[]`; la web pasa `HUD_LINES`                                      |
| `useScrollDrive` → `TACO_STATION_ID` de `copy.ts`                                          | parámetro `{ holdId }`; la web pasa el id del taco                                            |
| `CityCanvas` → `cityDim` de `tacoScan.ts`                                                  | `cityDim` se muda al paquete; `tacoScan.ts` lo reexporta desde ahí                            |
| `CityCanvas`, `roads`, `tileLoader`, `StaticCity`, `CityViewer` → `/data/city/...` literal | `cityDataUrl(path)` sobre una base configurable (`setCityDataBase`, por defecto `/data/city`) |

`Pill` e iconos solo los usan las estaciones, que se quedan: nada que hacer.

## Forma del paquete

- `package.json`: `type: module`, `sideEffects: false`, `files: ["dist", "data"]`,
  `exports`:
  - `"."` → store y hooks (`ciudadStore`, `useStation`, `useFlightPath`,
    `useLoadState`, `useViewer`, `useLandmarks`, `useHover`, `useTraffic`),
    `Hud`, `StaticCity`, `LandmarkLabels`, `useScrollDrive`, `useVeilHole`
    (+ `VEIL_ID`, `VEIL_SOLID_ID`), `useWebGL`, `usePrefersReducedMotion`,
    `cityDim`, `setCityDataBase`, `cityDataUrl`, y los módulos puros que la
    web usa: `corridor` (`stationAt`, `stationIndex`, `flightProgress`,
    `HOLD_DRIFT`), `viewer` (`ORBIT`, `INITIAL_VIEWER`, `clamp01`,
    `clampZoom`, `clampPitch`, `pinchZoom`, `zoomLabel`, `playheadLabel`),
    `landmarks` (`nearestStation`, `yawToward`, `LANDMARKS`, `LABELS_ID`),
    `geojson` (`HERO_COORDS`, `heroPoint`, `formatCoords`, `formatMetres`),
    `tileLoader` (`fetchTile`, `tileUrl`, tipos). **Sin `three`**: la entrada
    principal pesa lo que hoy pesa el chunk de la ruta.
  - `"./canvas"` → `CityCanvas` (three). La web lo sigue cargando con
    `lazy(() => import("@alberthiggs/ciudad-viewer/canvas"))`.
  - `"./survey"` → `CityViewer` (three + R3F + drei), también perezoso.
- `peerDependencies`: `react` y `react-dom` ^19, `three` ^0.185;
  `@react-three/fiber` ^9 y `@react-three/drei` ^10 como peers opcionales
  (solo los necesita `./survey`).
- Compilación con `tsup`: tres entradas, ESM, `splitting` (el store queda
  en un chunk compartido: una sola instancia aunque el canvas llegue
  después), `dts`. `prepare: tsup` para que una dependencia git se compile
  al instalar. Vite en modo lib habría servido igual; `tsup` evita un
  segundo `vite.config` que no sirve al Worker.
- Estilos: `Hud`, `LandmarkLabels` y `StaticCity` conservan sus clases
  Tailwind tal cual (el visor completo no usa ninguna, va con `style`). La
  web añade `@source "../node_modules/@alberthiggs/ciudad-viewer/dist";`
  en `styles.css`; los tokens (`accent`, `text-muted`, `text-primary`,
  `font-mono`) siguen definidos por el sitio y el README lo documenta como
  requisito del consumidor. Cero riesgo de píxel. Enviar CSS propio queda
  como mejora posterior.
- Herramientas del repo: `tsc --noEmit`, `eslint` (la misma config de la
  web sin los ignores de Cloudflare), `prettier` (misma `.prettierrc`),
  `vitest` en entorno node sobre `src/**/*.test.ts`, `.nvmrc` 22.
- `data/city/` con los 84 archivos; `scripts/bake-roads.py`; README en
  inglés como el de la web: qué es cada archivo de datos, cómo regenerar
  `roads.bin`, cómo regenerar las imágenes fijas (captura del lienzo solo a
  2400×1350 y 1080×1920, `cwebp -q 82` a 2400/1600/1000 y 1080/720), qué
  tokens Tailwind espera, y los tres puntos de entrada.

## Cambios en la web

- `package.json`: quita `@types/three` (los peers `three` y `@react-three/*`
  se quedan); añade
  `@alberthiggs/ciudad-viewer` (`file:` primero, etiqueta después) y los
  scripts `predev`/`prebuild` → `sync-city-data`.
- `CiudadHero.tsx`, `CoordinatesCard.tsx`, `stations/ReformaFrame.tsx`,
  `stations/ReformaControls.tsx`, `stations/StationTaco.tsx`, `tacoScan.ts`,
  `Survey.tsx`, `routes/lab/survey.tsx`: importan del paquete.
- `styles.css`: `@source` del paquete.
- `vitest.config.ts` se queda (quedan tests); `src/hooks/useWebGL.ts`,
  `src/components/city/`, el motor de `src/components/ciudad/` y
  `public/data/city/` desaparecen del repo.
- README: la sección de estructura deja de listar `city/` y apunta al
  paquete.

## Verificación (antes de dar nada por hecho)

1. **Antes de mover nada**: capturas de referencia con Playwright + Chrome
   de `/lab/ciudad` (hero, estación Proyectos con el marco, taco al 50 %),
   `/lab/survey` (visor lanzado y cargado) y la sección Survey de la home
   (antes y después de "Launch viewer") a 2000×1100, 1280×800 y 390×844,
   desde un servidor de este worktree en un puerto propio.
2. Después: las mismas capturas, comparadas píxel a píxel (umbral mínimo
   por el tráfico animado; el HUD, el velo y la tipografía tienen que ser
   idénticos).
3. Primera carga de `/lab/ciudad` sin tareas largas (PerformanceObserver
   `longtask`); fallback sin WebGL (`--disable-gpu` / contexto forzado a
   null) mostrando la imagen fija y el HUD en "VISTA FIJA".
4. En ambos repos: `npx prettier --check .`, `npx tsc --noEmit -p .`,
   `npx eslint .`, `npx vitest run`, `npm run format:check`; en la web
   además `npm run build`.
5. Capturas enseñadas a Alberto; commits en ambos repos; nada pusheado.

## Lo que queda al constructor

Nombres internos de los módulos de configuración y utilidades, el orden
de los commits, y si el script de copia de datos vive en `scripts/` o
como plugin de Vite (se recomienda el script: no toca el Worker).
