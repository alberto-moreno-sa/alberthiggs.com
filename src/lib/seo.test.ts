import { describe, expect, it } from "vitest";
import type { PersonalInfo } from "./contentful";
import { canonical, jsonLd, profilePage, siteConfig } from "./seo";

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
