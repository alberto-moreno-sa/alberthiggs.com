import { describe, expect, it } from "vitest";
import { SITE_SNAPSHOT } from "./siteSnapshot";
import {
  FLYOVER_PROJECT_SLUG,
  currentRole,
  displayHost,
  heroStats,
  initials,
  orderProjects,
  pastRoles,
  sitePicture,
} from "./stationContent";

describe("siteSnapshot", () => {
  it("carries every section of the site", () => {
    expect(SITE_SNAPSHOT.personal.name).toBe("Alberto Moreno");
    expect(SITE_SNAPSHOT.experience.length).toBeGreaterThanOrEqual(4);
    expect(SITE_SNAPSHOT.projects.length).toBeGreaterThanOrEqual(6);
    expect(SITE_SNAPSHOT.skills.length).toBeGreaterThanOrEqual(1);
    expect(SITE_SNAPSHOT.testimonials.length).toBeGreaterThanOrEqual(2);
    expect(SITE_SNAPSHOT.personal.education).toContain("Computer Systems");
  });

  it("has no image fields: with the CMS out of reach, so are they", () => {
    for (const e of SITE_SNAPSHOT.experience)
      expect(e.imageUrl).toBeUndefined();
    for (const p of SITE_SNAPSHOT.projects) expect(p.imageUrl).toBeUndefined();
    for (const t of SITE_SNAPSHOT.testimonials)
      expect(t.avatarUrl).toBeUndefined();
  });
});

describe("currentRole / pastRoles", () => {
  it("picks the open-ended period as current and keeps the rest in order", () => {
    const current = currentRole(SITE_SNAPSHOT.experience);
    expect(current?.period).toMatch(/present/i);
    const past = pastRoles(SITE_SNAPSHOT.experience);
    expect(past).not.toContain(current);
    expect(past.length).toBe(SITE_SNAPSHOT.experience.length - 1);
    expect(past.map((e) => e.company)).toEqual(
      SITE_SNAPSHOT.experience
        .filter((e) => e !== current)
        .map((e) => e.company),
    );
  });

  it("falls back to the first entry when no period is open", () => {
    const closed = SITE_SNAPSHOT.experience.map((e) => ({
      ...e,
      period: "2010 — 2012",
    }));
    expect(currentRole(closed)).toBe(closed[0]);
    expect(pastRoles(closed).length).toBe(closed.length - 1);
    expect(currentRole([])).toBeUndefined();
  });
});

describe("orderProjects", () => {
  it("puts the flyover project first, then featured, then the rest", () => {
    const { featured, more } = orderProjects(SITE_SNAPSHOT.projects);
    expect(featured[0].slug).toBe(FLYOVER_PROJECT_SLUG);
    expect(featured.slice(1).every((p) => p.featured)).toBe(true);
    expect(more.every((p) => !p.featured)).toBe(true);
    expect(featured.length + more.length).toBe(SITE_SNAPSHOT.projects.length);
  });

  it("keeps CMS order within each group and does not mutate the input", () => {
    const before = SITE_SNAPSHOT.projects.map((p) => p.slug);
    const reversed = [...SITE_SNAPSHOT.projects].reverse();
    const { featured } = orderProjects(reversed);
    expect(featured[0].slug).toBe(FLYOVER_PROJECT_SLUG);
    expect(featured.slice(1).map((p) => p.slug)).toEqual(
      reversed
        .filter((p) => p.featured && p.slug !== FLYOVER_PROJECT_SLUG)
        .map((p) => p.slug),
    );
    expect(SITE_SNAPSHOT.projects.map((p) => p.slug)).toEqual(before);
  });
});

describe("heroStats", () => {
  it("drops blank entries and caps at four", () => {
    const personal = {
      ...SITE_SNAPSHOT.personal,
      heroStats: [
        { value: "13+", label: "Years" },
        { value: " ", label: "Blank" },
        { value: "5", label: "" },
        { value: "2M+", label: "Users" },
        { value: "1", label: "A" },
        { value: "2", label: "B" },
        { value: "3", label: "C" },
      ],
    };
    expect(heroStats(personal).map((s) => s.value)).toEqual([
      "13+",
      "2M+",
      "1",
      "2",
    ]);
  });
});

describe("initials / displayHost", () => {
  it("abbreviates names and hosts", () => {
    expect(initials("Alejandra Torres")).toBe("AT");
    expect(initials("Rodrigo")).toBe("R");
    expect(displayHost("https://www.kueski.com/some/page")).toBe("kueski.com");
    expect(displayHost("not a url")).toBe("not a url");
  });
});

describe("sitePicture", () => {
  const role = SITE_SNAPSHOT.experience[0];

  it("serves a company's picture from the site itself", () => {
    const imageUrl = "https://images.ctfassets.net/space/id/hash/site.png";
    expect(sitePicture({ ...role, company: "L'Oréal", imageUrl })).toBe(
      "/asset/experience/loral",
    );
  });

  it("has none for a role without one", () => {
    expect(sitePicture({ ...role, imageUrl: undefined })).toBeUndefined();
  });
});
