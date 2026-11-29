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
          { name: "Spring Boot", level: 4 },
          { name: "Spring Security", level: 2 },
          { name: "Spring Modulith", level: 2 },
          { name: "JPA", level: 3 },
          { name: "Hibernate", level: 3 },
          { name: "JDBC", level: 5 },
          { name: "JUnit 5", level: 3 },
          { name: "Mockito", level: 3 },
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
          { name: "PyAutoGUI", level: 5 },
        ],
      },
      {
        name: "Node.js",
        children: [{ name: "NestJS", level: 2 }, { name: "Prisma" }],
      },
      {
        name: "API",
        group: { pl: "API" },
        children: [
          { name: "REST", level: 5 },
          { name: "WebSockets", level: 2 },
          { name: "GraphQL", level: 1 },
          { name: "SOAP", level: 1 },
        ],
      },
      {
        name: "CMS",
        group: { pl: "CMS" },
        children: [
          { name: "Strapi", level: 2 },
          { name: "WordPress", level: 1 },
        ],
      },
      {
        name: "Doc & Test",
        group: { pl: "Dokumentacja i testy" },
        children: [
          { name: "OpenAPI", level: 4 },
          { name: "Swagger", level: 1 },
          { name: "Postman", level: 2 },
          { name: "AsyncAPI", level: 1 },
        ],
      },
      {
        name: "C#",
        level: 2,
        children: [
          { name: ".NET", level: 1 },
          { name: "Windows Forms", level: 3 },
        ],
      },
      { name: "C++", level: 2 },
    ],
  },
  {
    category: "DevOps",
    skills: [
      {
        name: "Linux",
        level: 5,
        children: [
          { name: "Proxmox", level: 3 },
          { name: "Ubuntu", level: 3 },
          { name: "Kali Linux", level: 2 },
          { name: "Bash", level: 3 },
        ],
      },
      {
        name: "CI/CD",
        group: { pl: "CI/CD" },
        children: [
          { name: "GitLab/GitHub CI", level: 3 },
          { name: "Jenkins", level: 2 },
        ],
      },
      { name: "Docker", level: 5 },
      { name: "Google Cloud", level: 3 },
      { name: "Azure", level: 1 },
      { name: "AWS", level: 1 },
      { name: "Railway", level: 3 },
      { name: "Caddy", level: 3 },
      { name: "Kubernetes", level: 2 },
    ],
  },
  {
    category: "AI & Automation",
    skills: [
      { name: "Automation scripting", level: 4 },
      { name: "Gemini API", level: 4 },
      { name: "RAG", level: 2 },
      { name: "MCP", level: 4 },
      { name: "Prompt engineering", level: 4 },
      { name: "Ollama", level: 1 },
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
    category: "Data Science",
    skills: [
      {
        name: "Database",
        group: { pl: "Bazy danych" },
        children: [
          { name: "SQL", level: 5 },
          { name: "PostgreSQL", level: 5 },
          { name: "MySQL", level: 3 },
          { name: "H2", level: 3 },
          { name: "Redis", level: 2 },
          { name: "MongoDB", level: 2 },
          { name: "Neo4j", level: 1 },
          { name: "SQLite", level: 2 },
        ],
      },
      {
        name: "Machine Learning",
        group: { pl: "Uczenie maszynowe" },
        children: [
          { name: "NumPy", level: 3 },
          { name: "pandas", level: 3 },
          { name: "scikit-learn", level: 2 },
        ],
      },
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
