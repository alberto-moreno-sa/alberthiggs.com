/**
 * previews/sync.ts — github-cms-sync: the repositories are listed, some are
 * ticked and numbered in the CMS, and those, in that order, become the
 * projects of a site: this one. The names are real repositories and the last
 * line is what the program prints.
 */
import { INK, accent, cable, label, margins, panel, ramp } from "./brush";
import { magnified, type Draw } from "./scene";

const LOOP = 12;

/** As GitHub lists them; `order` is the number typed in the CMS. */
const REPOSITORIES: readonly { name: string; order?: number }[] = [
  { name: "github-cms-sync", order: 4 },
  { name: "alberthiggs.com", order: 2 },
  { name: "cdmx-lidar", order: 1 },
  { name: "financial-dashboard" },
  { name: "go-service-kit", order: 5 },
  { name: "frontend-platform", order: 3 },
  { name: "BuildingEscape" },
  { name: "PrototypeUE" },
];

/** The projects, first to last. */
const PROJECTS = [
  "CDMX LiDAR",
  "alberthiggs.com",
  "Frontend Platform",
  "GitHub CMS Sync",
  "Go Service Kit",
] as const;

/** When the project numbered `order` is ticked, connected and published. */
const ticked = (u: number, order: number) =>
  ramp(u, 1.8 + order * 0.42, 2.05 + order * 0.42);
const connected = (u: number, order: number) =>
  ramp(u, 4.8 + order * 0.35, 5.7 + order * 0.35);
const published = (u: number, order: number) =>
  ramp(u, 5.4 + order * 0.35, 6 + order * 0.35);

const says = (u: number): string => {
  if (u < 2) return `Saved ${REPOSITORIES.length} repositories`;
  if (u < 5) return "Tick and number them in the CMS";
  if (u < 8.2) return "Writing the texts of go-service-kit...";
  return `Sync complete: ${PROJECTS.length} projects (1 new)`;
};

const draw: Draw = (ctx, w, h, t) => {
  const u = t % LOOP;
  const shown = 1 - ramp(u, LOOP - 0.6, LOOP);
  const { side, top, right, bottom } = margins(w, h);
  const foot = bottom - 22;
  const list = Math.max(146, w * 0.42);
  const site = w * 0.6;
  const row = (foot - top) / REPOSITORIES.length;
  const card = (foot - top - 5) / PROJECTS.length;

  ctx.save();
  ctx.globalAlpha = shown;
  label(ctx, "GITHUB", side, top - 9);
  label(ctx, "THE SITE", site, top - 9);

  REPOSITORIES.forEach(({ name, order }, i) => {
    const y = top + i * row;
    const height = row - 5;
    const middle = y + height / 2;
    const tick = order ? ticked(u, order) : 0;
    const left = order ? 1 : 1 - 0.55 * ramp(u, 4.2, 4.8);

    if (order) {
      const reach = connected(u, order);
      const to = top + (order - 1) * card + (card - 6) / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(side + list, 0, (site - side - list) * reach, h);
      ctx.clip();
      cable(ctx, side + list, middle, site, to, accent(0.5));
      ctx.restore();
    }

    ctx.globalAlpha = shown * ramp(u, i * 0.12, 0.35 + i * 0.12) * left;
    panel(ctx, side, y, list, height, {
      stroke: accent(0.18 + tick * 0.6),
      fill: accent(0.09 * tick),
    });
    ctx.strokeStyle = accent(0.6);
    ctx.strokeRect(side + 7, middle - 4.5, 9, 9);
    if (tick > 0) {
      ctx.fillStyle = accent(tick);
      ctx.fillRect(side + 9, middle - 2.5, 5, 5);
      label(ctx, String(order), side + list - 8, middle + 3.5, {
        color: INK.accent,
        align: "right",
      });
    }
    label(ctx, name, side + 22, middle + 3.5, {
      size: 11.5,
      color: tick > 0.5 ? INK.text : INK.copy,
      max: list - 40,
    });
    ctx.globalAlpha = shown;
  });

  PROJECTS.forEach((name, i) => {
    const arrived = published(u, i + 1);
    if (arrived === 0) return;
    const y = top + i * card;
    const height = card - 6;
    const width = right - site;
    ctx.globalAlpha = shown * arrived;
    panel(ctx, site, y, width, height, {
      stroke: accent(0.5),
      fill: accent(0.05),
    });
    label(ctx, name, site + 7, y + Math.min(18, height * 0.5 + 3), {
      size: 12,
      color: INK.text,
      weight: 700,
      max: width - 13,
    });
    if (height < 34) return;
    const written = ramp(u, 5.9 + i * 0.35, 6.8 + i * 0.35);
    ctx.fillStyle = "rgba(212, 212, 212, 0.45)";
    ctx.fillRect(site + 7, y + 27, (width - 16) * 0.95 * written, 2);
    if (height > 40)
      ctx.fillRect(site + 7, y + 34, (width - 16) * 0.7 * written, 2);
  });

  ctx.globalAlpha = shown;
  ctx.strokeStyle = accent(0.18);
  ctx.beginPath();
  ctx.moveTo(side, foot + 2);
  ctx.lineTo(right, foot + 2);
  ctx.stroke();
  label(ctx, says(u), side, bottom - 2, {
    size: 11,
    color: u < 8.2 ? INK.copy : INK.accent,
    max: right - side,
  });
  ctx.restore();
};

export const loadSync = async (): Promise<Draw> => magnified(draw);
