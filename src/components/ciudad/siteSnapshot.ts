/**
 * ciudad/siteSnapshot.ts — The site's content, frozen.
 *
 * A copy of what Contentful returned on 2026-12-25, in the exact shape the
 * home page's loader produces (`SiteData`, after the data boundary in
 * lib/contentful.ts). The /lab/ciudad loader serves live CMS data whenever the
 * Worker has credentials and falls back to this when it does not — a fresh
 * worktree without .dev.vars, a Contentful outage — so the prototype never
 * renders empty stations. Image fields are left out on purpose: the prototype
 * draws no CMS images.
 *
 * Regenerate rather than edit: it is content, not code.
 */
import type { SiteData } from "~/lib/contentful";

export const SITE_SNAPSHOT: SiteData = {
  personal: {
    name: "Alberto Moreno",
    title: "Senior Software Engineer, Design Systems & Applied AI",
    email: "alberto.moreno.sa@gmail.com",
    phone: "+52 55 3892 0300",
    githubUrl: "https://github.com/alberto-moreno-sa",
    linkedinUrl: "https://www.linkedin.com/in/albert-moreno/",
    heroTagline:
      "13+ years building software. The last decade owning the design systems, APIs, and internal tooling other teams depend on, most recently an AI-driven design-to-code platform.",
    heroStats: [
      {
        value: "13+",
        label: "Years Building Software",
      },
      {
        value: "5",
        label: "Companies",
      },
      {
        value: "2M+",
        label: "Users Served",
      },
    ],
    bio: [
      "I'm a full-stack engineer with 13 years of professional experience designing, building and shipping software. For the last decade I've owned the layer other teams build on: design systems, shared libraries, APIs, and the internal tooling that makes product work faster.",
      "I've built that layer at four companies. At Kueski and Clip, two of Mexico's leading fintech platforms, I architected frontend systems and the payment APIs and services behind them, and led the migration of a B2B payments portal serving partners including Amazon and Temu. Most recently at L'Oreal, an AI-driven platform that turns design specifications into production React applications.",
      "I take systems from ambiguity to production: scoping the problem, choosing the architecture, and building it across the stack. The work I'm proudest of outlives the project it came from, the standards and shared tooling other teams end up depending on. What motivates me most is identifying opportunities before they land on anyone else's roadmap, and I'd rather find the simple solution than the clever one.",
    ],
    highlights: [
      "Full-Stack Engineering (React, TypeScript, Python)",
      "Design Systems & Component Libraries",
      "Multi-Agent AI & Model Context Protocol",
      "Design-to-Code Automation",
      "API & Platform Architecture",
      "Engineering Standards & Technical Direction",
    ],
    education:
      "B.S. in Computer Systems Engineering, Instituto Politecnico Nacional, Mexico City (2009 - 2013)",
    resumeUrl:
      "https://assets.ctfassets.net/p605almanx8v/3UANOXQ7HNOODQQbbnADGD/e3a78311e3f0ae22e5550762dc607972/alberto-moreno.pdf",
  },
  experience: [
    {
      company: "L'Oréal",
      role: "Senior Software Engineer",
      period: "2026 — Present",
      description:
        "The world's largest beauty company. I work on the AI team, applying AI across frontend products and initiatives for the Americas.",
      website:
        "https://www.loreal.com/es-mx/mexico/pages/group/our-purpose-mx/beauty-tech-mx/",
      achievements: [
        {
          text: "Apply AI across frontend products and initiatives for the Americas",
          metric: "US, Canada & Mexico",
        },
        {
          text: "Build design-to-code tooling that turns Figma specs into production React apps",
          metric: "React 19, Vite, FastAPI",
        },
        {
          text: "Implement multi-agent systems on the Model Context Protocol",
          metric: "Deterministic, auditable",
        },
        {
          text: "Maintain the governed component library the tooling generates against",
          metric: "Atomic Design",
        },
      ],
      technologies: [
        "React 19",
        "TypeScript",
        "Vite",
        "FastAPI",
        "Python",
        "MCP",
        "Design Systems",
      ],
    },
    {
      company: "Kueski",
      role: "Senior Software Engineer IV",
      period: "2022 — 2025",
      description:
        "Mexico's leading Buy Now Pay Later and personal loans fintech platform, serving millions of users across the country.",
      website: "https://kueski.com",
      achievements: [
        {
          text: "Migrated B2B Admin Portal to React & Next.js, optimizing SSR, routing, and data-fetching",
          metric: "Reduced page load by 1s",
        },
        {
          text: "Developed a design system with reusable components and AI-powered generation",
          metric: "Saved ~2hrs per component",
        },
        {
          text: "Implemented shared UI libraries adopted across multiple product teams",
          metric: "Enabled reuse across 5+ teams",
        },
        {
          text: "Built frontend observability and monitoring on critical user journeys",
          metric: "Detection time: hours → 10min",
        },
        {
          text: "Standardized REST API integration patterns across all frontend applications",
          metric: "Thousands of daily transactions",
        },
      ],
      technologies: [
        "TypeScript",
        "React",
        "Next.js",
        "Tailwind CSS",
        "AWS",
        "REST APIs",
        "Design Systems",
      ],
    },
    {
      company: "Clip",
      role: "Senior Software Engineer",
      period: "2018 — 2022",
      description:
        "Mexico's largest mobile payments platform enabling merchants to accept card payments via mPOS technology.",
      website: "https://clip.mx",
      achievements: [
        {
          text: "Optimized frontend checkout flows and API integration with backend services",
          metric: "+1,000 additional orders",
        },
        {
          text: "Designed and built internal analytics dashboards for data visualization",
          metric: "~15K additional MAU retained",
        },
        {
          text: "Introduced unit and E2E testing practices across all frontend projects",
          metric: "~20 regressions prevented",
        },
        {
          text: "Collaborated with backend teams to design well-defined, stable APIs",
          metric: "~30 fewer integration defects",
        },
      ],
      technologies: [
        "TypeScript",
        "React",
        "Next.js",
        "Node.js",
        "AWS",
        "Analytics",
        "Cypress",
      ],
    },
    {
      company: "Linio",
      role: "Senior Software Engineer",
      period: "2016 — 2018",
      description:
        "Latin America's leading e-commerce marketplace (acquired by Falabella), serving millions of customers across the region.",
      website: "https://www.linio.com.mx",
      achievements: [
        {
          text: "Designed and implemented a reusable React component library from scratch",
          metric: "10+ shared components",
        },
        {
          text: "Improved frontend automation for testing and deployment workflows",
          metric: "Reduced release effort by 1 day",
        },
        {
          text: "Prototyped, tested, and iterated on complex product features with product team",
          metric: "5+ features validated & launched",
        },
      ],
      technologies: [
        "JavaScript",
        "React",
        "Frontend Tooling",
        "Component Libraries",
        "CI/CD",
      ],
    },
  ],
  projects: [
    {
      name: "CDMX LiDAR",
      slug: "cdmx-lidar",
      shortDescription:
        "Recovers measured heights for 12,414 Mexico City buildings by cross-referencing public LiDAR with open footprints, then streams the city in 3.9 MB.",
      longDescription:
        "Building footprints are easy to come by; their heights are not — along Paseo de la Reforma only 7% carry one. This measures them instead: each footprint is rasterised against INEGI's public 1.5 m LiDAR surface and terrain models, taking the 85th percentile of the roof minus the median ground underneath, which recovers a height for 99.5% of them. The towers land within a few metres of their published figures. A companion WebGL viewer draws the result as a wireframe city, streamed as 50 KB tiles and flown down the avenue.",
      githubUrl: "https://github.com/alberto-moreno-sa/cdmx-lidar",
      liveUrl: "https://alberthiggs.com/lab/visor",
      technologies: [
        "Python",
        "NumPy",
        "Shapely",
        "GeoParquet",
        "Three.js",
        "TypeScript",
        "WebGL",
      ],
      highlights: [
        "Measures heights for 99.5% vs 7% in source data",
        "Validated to +0.8 m median against published figures",
        "Whole city in 3.9 MB of streaming tiles",
        "Scans Parquet footers to skip 250 GB of data",
        "Byte-reproducible tile output",
      ],
      featured: true,
      category: "Geospatial",
    },
    {
      name: "GitHub CMS Sync",
      slug: "github-cms-sync",
      shortDescription:
        "A Go service to synchronize GitHub repositories with a Contentful CMS, using Gemini AI to generate project metadata.",
      longDescription:
        "This Go service automates fetching public GitHub repositories and enriching their data with Gemini AI to generate descriptions, highlights, and categories. It then syncs this structured content to Contentful, marking top projects as featured based on activity. This ensures a continuously updated and richly described project portfolio with minimal manual intervention.",
      githubUrl: "https://github.com/alberto-moreno-sa/github-cms-sync",
      technologies: [
        "Go",
        "Contentful CMA",
        "Google Gemini AI",
        "GitHub API",
        "Makefile",
      ],
      highlights: [
        "Automates GitHub repo syncing to CMS",
        "Utilizes Gemini AI for metadata generation",
        "Concurrently processes repo languages/READMEs",
        "Ranks projects by activity for featuring",
        "Logs build results for auditing",
      ],
      featured: true,
      category: "DevOps",
    },
    {
      name: "alberthiggs.com",
      slug: "alberthiggs.com",
      shortDescription:
        "Personal portfolio website built with Remix and Tailwind CSS, fetching content from Contentful CMS.",
      longDescription:
        "This is a personal portfolio website showcasing projects, experience, and testimonials, designed for rapid performance with Streaming SSR using Remix and React Suspense. All content is dynamically managed via Contentful's headless CMS, providing flexibility and easy updates. Styled with Tailwind CSS and deployed on Cloudflare Pages, it delivers a modern, interactive user experience with a custom cursor.",
      githubUrl: "https://github.com/alberto-moreno-sa/alberthiggs.com",
      technologies: [
        "Remix",
        "React",
        "TypeScript",
        "Tailwind CSS",
        "Contentful CDA",
        "Cloudflare Pages",
        "Vite",
        "Node.js",
        "Google Analytics",
      ],
      highlights: [
        "Personal portfolio website",
        "Implements Streaming SSR with Remix",
        "Content managed via Contentful CMS",
        "Styled with Tailwind CSS v4",
        "Deployed on Cloudflare Pages",
      ],
      featured: true,
      category: "Full-Stack",
    },
    {
      name: "Go Service Kit",
      slug: "go-service-kit",
      shortDescription:
        "A shared Go SDK providing common service utilities, including a Contentful CMA client with build log tracking.",
      longDescription:
        "This Go SDK serves as a collection of reusable utilities for Go services, designed to streamline common backend operations. It features a robust Contentful Content Management API (CMA) client, enhanced with integrated build log tracking for better auditing and operational visibility. The kit promotes efficient development by centralizing shared functionalities.",
      githubUrl: "https://github.com/alberto-moreno-sa/go-service-kit",
      technologies: ["Go", "Contentful CMA"],
      highlights: [
        "Provides shared Go service utilities",
        "Includes Contentful CMA client",
        "Integrates build log tracking for audit",
        "Designed for reusability across services",
        "Simplifies Contentful API interactions",
      ],
      featured: true,
      category: "Libraries",
    },
    {
      name: "LinkedIn Contentful Sync",
      slug: "linkedin-contentful-sync",
      shortDescription:
        "A CLI tool to scrape LinkedIn recommendations and sync them as testimonials to Contentful, with optional AI translation.",
      longDescription:
        "This command-line interface tool automates the process of extracting recommendations from LinkedIn profiles via the Voyager API. It then seamlessly syncs these testimonials, including recommender details and avatars, to Contentful CMS, preventing duplicates. An optional Google Gemini integration allows for on-the-fly translation of quotes to English, ensuring a consistent and updated testimonials section.",
      githubUrl:
        "https://github.com/alberto-moreno-sa/linkedin-contentful-sync",
      technologies: [
        "Go",
        "Contentful CMA",
        "Google Gemini AI",
        "LinkedIn Voyager API",
        "GitHub Actions",
        "Makefile",
      ],
      highlights: [
        "Scrapes LinkedIn recommendations",
        "Syncs testimonials to Contentful CMS",
        "Uploads recommender avatars as assets",
        "Optional AI translation with Gemini",
        "Deduplicates entries on re-runs",
      ],
      featured: true,
      category: "DevOps",
    },
    {
      name: "Financial Dashboard",
      slug: "financial-dashboard",
      shortDescription:
        "A personal financial management system for investment portfolio tracking with automated PDF parsing.",
      longDescription:
        "This comprehensive system tackles the tedious task of managing investment portfolios by offering automated PDF statement parsing and bulk upload capabilities. It provides historical tracking, performance analysis, and deduplication, specifically tailored for GBM brokerage accounts. The system aims to centralize financial data and streamline portfolio analysis for individual investors.",
      githubUrl: "https://github.com/alberto-moreno-sa/financial-dashboard",
      technologies: [
        "Python",
        "TypeScript",
        "React",
        "Express.js",
        "MongoDB",
        "Redis",
        "Docker Compose",
        "Tailwind CSS",
        "Nx",
        "Kafka",
      ],
      highlights: [
        "Automates PDF statement parsing",
        "Tracks investment portfolios historically",
        "Prevents duplicate data imports",
        "Analyzes unrealized gains & cost basis",
        "Supports bulk processing of statements",
      ],
      featured: true,
      category: "Full-Stack",
    },
    {
      name: "Frontend Platform",
      slug: "frontend-platform",
      shortDescription:
        "A monorepo containing an analytics dashboard, backend microservices, and a shared UI Kit component library.",
      longDescription:
        "This monorepo consolidates a full-stack application architecture, featuring a React-based analytics dashboard, authentication and tracking microservices built with Express.js, and a comprehensive UI Kit component library. It leverages Docker Compose for orchestration, ensuring a cohesive development and deployment environment. The platform emphasizes modularity and reusability across its various components.",
      githubUrl: "https://github.com/alberto-moreno-sa/frontend-platform",
      technologies: [
        "React",
        "TypeScript",
        "Express.js",
        "MongoDB",
        "Redis",
        "Kafka",
        "Tailwind CSS",
        "Docker Compose",
        "Nx",
        "Storybook",
        "JWT",
      ],
      highlights: [
        "Monorepo for full-stack platform",
        "Analytics dashboard with React Router",
        "Auth and tracking microservices",
        "Reusable UI Kit component library",
        "Orchestrated with Docker Compose",
      ],
      featured: false,
      category: "Full-Stack",
    },
    {
      name: "React Sea World",
      slug: "react-sea-word",
      shortDescription:
        "An interactive web application allowing users to create and manipulate tiny islands on a grid-based sea world.",
      longDescription:
        "This interactive web application presents a grid-based 'sea world' where users can dynamically add or remove land tiles to form islands. Built with TypeScript and React, it enables users to change world dimensions and displays relevant data about the created environment. The project showcases dynamic UI updates and state management for an engaging user experience.",
      githubUrl: "https://github.com/alberto-moreno-sa/react-sea-word",
      technologies: ["React", "TypeScript", "JavaScript", "CSS", "Node.js"],
      highlights: [
        "Interactive grid-based world creation",
        "Users can add/remove land tiles",
        "Dynamic world resizing functionality",
        "Displays real-time world data",
        "Implemented with React and TypeScript",
      ],
      featured: false,
      category: "Web",
    },
    {
      name: "Belvo Wallet",
      slug: "belvo-wallet",
      shortDescription:
        "A crypto payment wallet application featuring a JSON API backend and a Next.js user interface.",
      longDescription:
        "This project simulates a crypto payment wallet, encompassing both a robust JSON API backend and a responsive frontend built with Next.js. It's designed to explore the crypto payments market, providing endpoints for transactions and user management. The application demonstrates full-stack development with a focus on modern web technologies and secure API interactions.",
      githubUrl: "https://github.com/alberto-moreno-sa/belvo-wallet",
      technologies: ["Next.js", "TypeScript", "JavaScript", "SCSS", "Node.js"],
      highlights: [
        "Implements a crypto payment wallet",
        "Features a custom JSON API backend",
        "Frontend built using Next.js",
        "Supports basic payment functionalities",
        "Demonstrates full-stack web development",
      ],
      featured: false,
      category: "Full-Stack",
    },
    {
      name: "Photo Review",
      slug: "photo-review",
      shortDescription:
        "A user interface for an image approval application, deployed online with JavaScript.",
      longDescription:
        "This project delivers a responsive user interface designed for an image approval application. Built primarily with JavaScript and leveraging Netlify for deployment, it provides an intuitive platform for reviewing and managing images. The application's structure emphasizes clean component organization and efficient state management for a smooth user experience.",
      githubUrl: "https://github.com/alberto-moreno-sa/photo-review",
      technologies: ["JavaScript", "Node.js", "Netlify"],
      highlights: [
        "Provides UI for image approval",
        "Utilizes JavaScript for interactivity",
        "Deployed on Netlify for access",
        "Emphasizes component-based structure",
        "Focuses on user-friendly interface",
      ],
      featured: false,
      category: "Web",
    },
    {
      name: "Countries Info",
      slug: "countries-info",
      shortDescription:
        "A web application providing detailed information about countries, including statistics and geographical data, built with TypeScript.",
      longDescription:
        "This web application offers a comprehensive interface to explore country details, structured across three main sections for easy navigation. Built with TypeScript and SCSS, it provides a responsive and dynamic user experience for fetching and displaying global country data. The project emphasizes clean architecture and efficient data presentation.",
      githubUrl: "https://github.com/alberto-moreno-sa/countries-info",
      technologies: ["TypeScript", "SCSS", "JavaScript", "Netlify", "Node.js"],
      highlights: [
        "Displays detailed country information",
        "Built with TypeScript for type safety",
        "Utilizes SCSS for modular styling",
        "Features a clear three-pane UI structure",
        "Deployed on Netlify for fast delivery",
      ],
      featured: false,
      category: "Web",
    },
    {
      name: "Archipelago Challenge",
      slug: "archipielago-challenge",
      shortDescription:
        "A web-based challenge application utilizing JavaScript, HTML, and CSS for client-side processing.",
      longDescription:
        "This web application presents a unique challenge, implemented entirely using client-side technologies: JavaScript, HTML, and CSS. Users interact directly with the `index.html` file, where they can select an input file to process and display results. The project highlights front-end scripting for interactive problem-solving within a web browser.",
      githubUrl: "https://github.com/alberto-moreno-sa/archipielago-challenge",
      technologies: ["JavaScript", "HTML", "CSS"],
      highlights: [
        "Implemented with core web technologies",
        "Client-side processing of files",
        "Direct user interaction via HTML",
        "Focuses on front-end scripting",
        "Demonstrates web challenge solving",
      ],
      featured: false,
      category: "Web",
    },
    {
      name: "Guess The Word C++",
      slug: "GuessToWordInC-",
      shortDescription: "A simple word-guessing game implemented in C++.",
      longDescription:
        "This project is a straightforward word-guessing game developed in C++. It provides a basic example of game logic and user interaction within a console environment. The game focuses on fundamental programming concepts such as input/output handling, string manipulation, and conditional logic.",
      githubUrl: "https://github.com/alberto-moreno-sa/GuessToWordInC-",
      technologies: ["C++"],
      highlights: [
        "Implements a classic word game",
        "Developed using C++ fundamentals",
        "Demonstrates basic game logic",
        "Focuses on console-based interaction",
        "Educational example of C++ programming",
      ],
      featured: false,
      category: "Game Dev",
    },
    {
      name: "Building Escape",
      slug: "BuildingEscape",
      shortDescription:
        "A 3D puzzle game prototype developed with Unreal Engine, focusing on escape mechanics and C++ scripting.",
      longDescription:
        "This project is a 3D game prototype created as part of an Unreal Engine course, centered around an escape room concept. It explores various engine features including physics, object interaction, and C++ scripting for game logic. The development process emphasizes practical application of Unreal Engine tools and concepts for building interactive environments and gameplay.",
      githubUrl: "https://github.com/alberto-moreno-sa/BuildingEscape",
      technologies: ["Unreal Engine", "C++", "C#"],
      highlights: [
        "3D escape game prototype",
        "Built using Unreal Engine",
        "Integrates C++ for game logic",
        "Explores physics and interaction",
        "Part of an educational course",
      ],
      featured: false,
      category: "Game Dev",
    },
    {
      name: "Battle Tank",
      slug: "BatttleTank",
      shortDescription:
        "An open-world tank battle game in Unreal Engine 4 with AI, terrain, and advanced control systems.",
      longDescription:
        "This project is an open-world tank combat game developed using Unreal Engine 4, featuring head-to-head battles against simple AI opponents. It incorporates dynamic terrain generation, advanced control systems for tanks, and a custom UI. The game focuses on demonstrating complex engine features like AI pathfinding, collision detection, and realistic vehicle physics within a 3D environment.",
      githubUrl: "https://github.com/alberto-moreno-sa/BatttleTank",
      technologies: ["Unreal Engine 4", "C++", "C#"],
      highlights: [
        "Open-world tank combat game",
        "Features simple AI opponents",
        "Dynamic terrain generation",
        "Advanced tank control system",
        "Implemented with Unreal Engine 4",
      ],
      featured: false,
      category: "Game Dev",
    },
    {
      name: "Prototype UE",
      slug: "PrototypeUE",
      shortDescription:
        "A 3D game prototype developed using Unreal Engine for initial concept visualization.",
      longDescription:
        "This project serves as a foundational 3D game prototype, created within the Unreal Engine environment. It explores basic game mechanics and 3D world interaction, laying the groundwork for more complex game development. The focus was on initial concept visualization and engine familiarization.",
      githubUrl: "https://github.com/alberto-moreno-sa/PrototypeUE",
      technologies: ["Unreal Engine"],
      highlights: [
        "Explores 3D game prototyping",
        "Developed using Unreal Engine",
        "Focuses on core game mechanics",
        "Serves as an introductory project",
        "Demonstrates 3D environment setup",
      ],
      featured: false,
      category: "Game Dev",
    },
  ],
  skills: [
    {
      title: "Frontend & UI",
      iconId: "code",
      skills: [
        "React",
        "Next.js",
        "TypeScript",
        "JavaScript",
        "Redux",
        "Tailwind CSS",
        "SASS",
        "HTML5",
        "CSS3",
        "Design Systems",
        "Micro-frontends",
        "Accessibility",
      ],
    },
    {
      title: "Backend & APIs",
      iconId: "server",
      skills: [
        "Node.js",
        "NestJS",
        "Express",
        "GraphQL",
        "REST APIs",
        "Python",
        "FastAPI",
        "Go",
        "Redis",
        "Kafka",
        "RabbitMQ",
        "Microservices",
      ],
    },
    {
      title: "Cloud & DevOps",
      iconId: "cloud",
      skills: [
        "AWS",
        "Docker",
        "Kubernetes",
        "CI/CD",
        "GitHub Actions",
        "Terraform",
        "S3",
        "Lambda",
        "ECS",
        "SNS/SQS",
      ],
    },
    {
      title: "Testing & Quality",
      iconId: "shield",
      skills: [
        "React Testing Library",
        "Cypress",
        "Jest",
        "E2E Testing",
        "API Mocking",
        "Lighthouse",
        "Performance Monitoring",
        "Frontend Observability",
      ],
    },
    {
      title: "Databases",
      iconId: "database",
      skills: [
        "PostgreSQL",
        "MongoDB",
        "MySQL",
        "DynamoDB",
        "SQLAlchemy",
        "Mongoose",
      ],
    },
    {
      title: "Leadership",
      iconId: "team",
      skills: [
        "Technical Leadership",
        "Mentorship",
        "Cross-functional Collaboration",
        "Agile / Scrum",
        "Engineering Strategy",
        "Project Management",
      ],
    },
  ],
  testimonials: [
    {
      name: "Alejandra Torres",
      role: "Software Engineering Manager & Mobile Developer",
      company: "Kueski",
      quote:
        "I had the pleasure of being Beto's manager while he led the Merchant Experience team at Kueski. From the outset, I was impressed by his proactive, constructive, and inquisitive attitude.\n\nHe quickly detected flaws and issues in our codebase and developed a comprehensive migration plan, considering security, performance, functionality, and quality, both for the system and its dependencies. In addition to anticipating future scalability and coupling requirements, the result was that he improved the portal's performance by 60%.\n\nBeto is meticulous, detail-oriented, and always seeks technical excellence; he demands a lot from himself and, consequently, from the team he works with. I highly recommend him for any high-performing team that faces complex challenges and requires someone analytical, methodical, and rigorous.",
      linkedInUrl: "https://www.linkedin.com/in/catddi",
    },
    {
      name: "Rodrigo Burgos",
      role: "Building AI-driven compliance",
      company: "Aloi",
      quote:
        "I had the privilege of working with Alberto Moreno at two different companies.\nIn the first, we collaborated on projects to validate new business hypotheses, where he led the front-end with cutting-edge technologies and a clear focus on customer experience.\nIn the second, we jointly developed a B2B platform with a multi-company and multi-user web experience, optimized for high performance.\n\nAlberto is a collaborative, adaptable professional with a strong command of methodologies such as Scrum and Extreme Programming, adjusting processes and architecture according to project needs. His combination of technical excellence and user focus makes him a key member for any team.",
      linkedInUrl: "https://www.linkedin.com/in/rodrigo-burgos-7a387b27",
    },
  ],
};
