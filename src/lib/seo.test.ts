import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { PersonalInfo } from "./contentful";
import {
  canonical,
  jsonLd,
  pageMeta,
  profilePage,
  rootMeta,
  siteConfig,
  viewerPage,
} from "./seo";

const personal: PersonalInfo = {
  name: "Ada Example",
  title: "Senior Engineer",
  email: "ada@example.com",
  phone: "+52 55 0000 0000",
  githubUrl: "https://github.com/ada",
  linkedinUrl: "https://www.linkedin.com/in/ada/",
  heroTagline: "Builds things.",
  heroStats: [],
  bio: [],
  highlights: ["Design Systems", "APIs"],
};

describe("profilePage", () => {
  const page = profilePage(personal);

  it("says whose professional page this is", () => {
    expect(page["@type"]).toBe("ProfilePage");
    expect(page.url).toBe(`${siteConfig.url}/`);
    expect(page.mainEntity).toMatchObject({
      "@type": "Person",
      name: "Ada Example",
      jobTitle: "Senior Engineer",
      knowsAbout: ["Design Systems", "APIs"],
      sameAs: ["https://github.com/ada", "https://www.linkedin.com/in/ada/"],
    });
  });

  it("does not hand the email or the phone to harvesters", () => {
    const json = JSON.stringify(page);
    expect(json).not.toContain("ada@example.com");
    expect(json).not.toContain("0000");
  });

  it("leaves out a profile that is missing or not a web address", () => {
    const { sameAs } = profilePage({
      ...personal,
      githubUrl: undefined,
      linkedinUrl: "javascript:alert(1)",
    }).mainEntity;
    expect(sameAs).toEqual([]);
  });
});

describe("jsonLd", () => {
  it("cannot be closed from inside by a word of the CMS", () => {
    const hostile = { name: "</script><script>alert(1)</script>" };
    const text = jsonLd(hostile);
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual(hostile);
  });
});

describe("canonical", () => {
  it("names the main address, never www", () => {
    expect(canonical("/")).toEqual({
      rel: "canonical",
      href: "https://alberthiggs.com/",
    });
    expect(canonical("/visor").href).toBe("https://alberthiggs.com/visor");
  });
});

describe("pageMeta", () => {
  type Tag = Record<string, string | undefined>;
  const tag = (tags: Tag[], key: string) =>
    tags.find((t) => t.property === key || t.name === key)?.content;
  const pages: [string, Tag[]][] = [
    ["the home", rootMeta],
    ["the viewer", pageMeta(viewerPage)],
  ];

  it.each(pages)("gives %s a card of its own, whole", (_page, tags) => {
    const title = tags.find((t) => t.title)?.title;
    expect(tag(tags, "og:title")).toBe(title);
    expect(tag(tags, "og:description")).toBe(tag(tags, "description"));
    expect(tag(tags, "og:image:alt")).toBeTruthy();
    // Without it X shows the picture as a thumbnail.
    expect(tag(tags, "twitter:card")).toBe("summary_large_image");
  });

  it.each(pages)("names a picture that %s really has", (_page, tags) => {
    const image = new URL(tag(tags, "og:image")!);
    expect(image.origin).toBe(siteConfig.url);
    expect(existsSync(`public${image.pathname}`)).toBe(true);
  });

  it.each(pages)("fits what a result shows of %s", (_page, tags) => {
    expect(tags.find((t) => t.title)!.title!.length).toBeLessThanOrEqual(65);
    expect(tag(tags, "description")!.length).toBeLessThanOrEqual(160);
  });

  it("does not share the viewer as the home", () => {
    const viewer = pageMeta(viewerPage);
    expect(tag(viewer, "og:url")).toBe("https://alberthiggs.com/visor");
    for (const key of ["og:title", "og:description", "og:image"])
      expect(tag(viewer, key)).not.toBe(tag(rootMeta, key));
  });
});
