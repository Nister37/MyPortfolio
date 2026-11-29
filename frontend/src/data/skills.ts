export type SkillLevel = 1 | 2 | 3 | 4 | 5;

export type Skill = {
  name: string;
  level?: SkillLevel;
  children?: Skill[];
  group?: { pl: string };
};

export type SkillCategory = {
  category: string;
  skills: Skill[];
};

// Keep quantitative time claims out of the public UI. Levels reflect relative
// confidence and demonstrated project use, from familiarity (1) to strongest
// working skills (5).

export const skillCategories: SkillCategory[] = [
  {
    category: "Backend",
    skills: [
      {
        name: "Java",
        level: 5,
        children: [
          { name: "Spring Boot", level: 5 },
          { name: "Spring Security" },
          { name: "Spring Modulith" },
          { name: "JPA", level: 4 },
          { name: "Hibernate" },
          { name: "JDBC", level: 3 },
          { name: "JUnit 5" },
          { name: "Mockito" },
          { name: "Maven", level: 4 },
          { name: "Gradle", level: 4 },
        ],
      },
      {
        name: "Python",
        level: 5,
        children: [
          { name: "Django", level: 1 },
          { name: "Django REST Framework" },
          { name: "FastAPI" },
        ],
      },
      {
        name: "Node.js",
        children: [
          { name: "NestJS", level: 2 },
          { name: "Strapi", level: 2 },
          { name: "Prisma" },
        ],
      },
      { name: "REST API", level: 5 },
      { name: "OpenAPI", level: 3 },
      { name: "C#", level: 2 },
      { name: "C++", level: 2 },
    ],
  },
  {
    category: "DevOps",
    skills: [
      { name: "Linux", level: 5 },
      { name: "Docker", level: 5 },
      { name: "GitLab/GitHub CI", level: 5 },
      { name: "Google Cloud", level: 4 },
      { name: "Proxmox", level: 4 },
      { name: "Caddy", level: 3 },
      { name: "Railway", level: 4 },
      { name: "Kubernetes", level: 2 },
      { name: "Jenkins", level: 3 },
    ],
  },
  {
    category: "AI & Automation",
    skills: [
      { name: "Python", level: 5 },
      { name: "Automation scripting", level: 4 },
      { name: "Gemini API", level: 4 },
      { name: "Prompt engineering", level: 4 },
    ],
  },
  {
    category: "Frontend",
    skills: [
      {
        name: "Fundamentals",
        group: { pl: "Podstawy" },
        children: [
          { name: "HTML", level: 4 },
          {
            name: "CSS",
            level: 4,
            children: [
              { name: "Tailwind CSS" },
              { name: "DaisyUI" },
              { name: "Bootstrap", level: 3 },
              { name: "Sass" },
            ],
          },
          { name: "JavaScript", level: 4 },
          { name: "TypeScript", level: 4 },
        ],
      },
      {
        name: "React",
        level: 2,
        children: [
          { name: "React Router" },
          { name: "TanStack Query" },
          { name: "React Hook Form" },
          { name: "Material UI" },
          { name: "Redux Toolkit" },
          { name: "Zustand" },
        ],
      },
      { name: "Astro", level: 3 },
      { name: "Svelte", level: 3 },
      { name: "Vue", level: 2 },
      { name: "Angular", level: 1 },
      { name: "Zod" },
      {
        name: "Automation",
        group: { pl: "Automatyzacja" },
        children: [
          { name: "Playwright" },
          { name: "Cypress", level: 2 },
          { name: "Selenium" },
        ],
      },
      {
        name: "Tools",
        group: { pl: "Narzędzia" },
        children: [
          { name: "npm" },
          { name: "pnpm" },
          { name: "Vite" },
          { name: "webpack" },
          { name: "ESLint" },
          { name: "Oxlint" },
        ],
      },
    ],
  },
  {
    category: "Database",
    skills: [
      { name: "SQL", level: 5 },
      { name: "PostgreSQL", level: 5 },
      { name: "MySQL", level: 4 },
      { name: "H2", level: 3 },
      { name: "MongoDB", level: 2 },
    ],
  },
  {
    category: "Business",
    skills: [
      { name: "BPMN", level: 3 },
      { name: "SIPOC", level: 2 },
      { name: "5 Whys", level: 3 },
      { name: "RACI", level: 2 },
      { name: "TRIZ", level: 1 },
    ],
  },
];
