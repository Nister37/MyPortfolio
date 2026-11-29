export type Lang = "en" | "pl";

export const siteMetadata = {
  name: "Paweł Ryfiak",
  url: "https://pawelryfiak.is-a.dev",
  portfolioName: "Paweł Ryfiak — Portfolio",
  jobTitle: "Software Engineer",
  defaultDescription:
    "Paweł Ryfiak — Software Engineer building Java, Spring Boot, cloud, and automation projects.",
  personDescription:
    "Software Engineer focused on Java, Spring Boot, cloud deployments, and automation.",
  sameAs: [
    "https://github.com/Nister37",
    "https://www.linkedin.com/in/pawelryfiak2004/",
  ],
} as const;

export const layoutCopy = {
  en: {
    skipToContent: "Skip to content",
  },
  pl: {
    skipToContent: "Przejdź do treści",
  },
} as const satisfies Record<Lang, { skipToContent: string }>;

export const repositoryDialogCopy = {
  en: {
    title: "GitHub Repositories",
    description: "Explore the project's source code.",
  },
  pl: {
    title: "Repozytoria GitHub",
    description: "Zobacz kod źródłowy projektu.",
  },
} as const satisfies Record<Lang, { title: string; description: string }>;

export const headerCopy = {
  en: {
    nav: {
      home: "Home",
      projects: "Projects",
      certificates: "Certificates",
      blog: "Blog",
      about: "About",
    },
    cvButton: "Download CV",
    cvDialogTitle:
      "Which language version of my CV would you like to download? 👀",
    cvEnglish: "English version",
    cvPolish: "Polish version",
    close: "Close",
    openNavigation: "Open navigation menu",
    closeNavigation: "Close navigation menu",
  },
  pl: {
    nav: {
      home: "Strona główna",
      projects: "Projekty",
      certificates: "Certyfikaty",
      blog: "Blog",
      about: "O mnie",
    },
    cvButton: "Pobierz CV",
    cvDialogTitle: "W jakiej wersji językowej chcesz pobrać moje CV? 👀",
    cvEnglish: "Wersja angielska",
    cvPolish: "Wersja polska",
    close: "Zamknij",
    openNavigation: "Otwórz menu nawigacji",
    closeNavigation: "Zamknij menu nawigacji",
  },
} as const satisfies Record<
  Lang,
  {
    nav: Record<
      "home" | "projects" | "certificates" | "blog" | "about",
      string
    >;
    cvButton: string;
    cvDialogTitle: string;
    cvEnglish: string;
    cvPolish: string;
    close: string;
    openNavigation: string;
    closeNavigation: string;
  }
>;

export const footerCopy = {
  en: {
    builtWith: "Built with Astro, Svelte, Tailwind CSS, and Strapi.",
    privacy:
      "Cookie-free analytics measure page views and selected link activations. No advertising profiles or form contents are collected.",
  },
  pl: {
    builtWith: "Zbudowane przy użyciu Astro, Svelte, Tailwind CSS i Strapi.",
    privacy:
      "Analityka bez plików cookie mierzy odsłony i wybrane kliknięcia. Nie tworzy profili reklamowych ani nie zbiera treści formularzy.",
  },
} as const satisfies Record<Lang, { builtWith: string; privacy: string }>;

export const homeCopy = {
  en: {
    hero: {
      headline: "Software Engineer | Java & Spring Boot | Cloud & Automation",
      headlineVariants: [
        "Full-Stack Developer | Backend-First Delivery",
        "Backend Developer | APIs, Data & Integrations",
        "Cloud & Automation Engineer | CI/CD & Containers",
      ],
      summary:
        "I build web applications, automate deployments, and turn complex problems into valuable solutions.",
      body: "3-rd year Applied Computer Science student in Antwerp. I turn complex business problems into reliable software solutions, combining backend engineering, software architecture, and automation with a strong understanding of business needs.",
      availability: "Open to internship and junior opportunities",
      contactMe: "Contact Me",
      codeLines: [
        "Build reliable backend systems.",
        "Automate repeatable delivery.",
        "Deploy containerized services.",
        "Turn complex problems into working software.",
        "Design clear service boundaries.",
        "Make failure states observable.",
        "Ship small, reviewable changes.",
        "Test behaviour that matters.",
        "Document decisions for the next engineer.",
      ],
      terminalEasterEggLabel: "Trigger terminal easter egg",
      errorLines: [
        "Java: NullPointerException at Portfolio.java:42",
        "Python: TypeError: 'NoneType' is not iterable",
        "JavaScript: ReferenceError: deploy is not defined",
        "C#: InvalidOperationException: Sequence contains no elements",
        "SQL: duplicate key value violates unique constraint",
      ],
    },
    skills: {
      heading: "Core Skills",
      subheading:
        "Technologies I use most, followed by detailed areas of experience and exposure.",
      additionalHeading: "Skills by area",
      categoryLabels: {
        Backend: "Backend",
        DevOps: "DevOps",
        "AI & Automation": "AI & Automation",
        Frontend: "Frontend",
        "Data Science": "Data Science",
        Business: "Business",
      },
      levelLabels: [
        "Exploring",
        "Learning basics",
        "Intermediate usage",
        "Solid knowledge",
        "Proficient fluency",
      ],
      meterTemplate: "of 5 experience grades",
      technologies: "technologies",
    },
    experience: {
      heading: "Experience & Education",
      subheading: "Most recent first.",
      educationHeading: "Education and Professional Experience",
      projectsHeading: "Projects",
      labels: {
        education: "Education",
        project: "Project",
        work: "Work",
        readArticle: "Read article →",
        github: "GitHub →",
      },
    },
    blogPreview: {
      heading: "Recent Posts",
      subheading: "Things I've built, debugged, learned or explored",
    },
    contact: {
      heading: "Get in touch",
      navLabel: "Contact links",
      emailLabel: "Send email",
    },
    featuredProjects: {
      heading: "Recent Projects",
      subheading:
        "The three latest systems I built or contributed to significantly.",
    },
  },
  pl: {
    hero: {
      headline:
        "Software Engineer | Java i Spring Boot | Chmura i automatyzacja",
      headlineVariants: [
        "Full-Stack Developer | Backend przede wszystkim",
        "Backend Developer | API, dane i integracje",
        "Cloud & Automation Engineer | CI/CD i kontenery",
      ],
      summary:
        "Buduję aplikacje webowe, automatyzuję wdrożenia i zamieniam złożone problemy w wartościowe rozwiązania.",
      body: "Student 3. roku informatyki stosowanej w Antwerpii. Zamieniam złożone problemy biznesowe w niezawodne rozwiązania programistyczne, łącząc inżynierię backendu, architekturę oprogramowania i automatyzację ze zrozumieniem potrzeb biznesowych.",
      availability: "Otwarty na staże i role juniorskie",
      contactMe: "Skontaktuj się",
      codeLines: [
        "Buduj niezawodne systemy backendowe.",
        "Automatyzuj powtarzalne wdrożenia.",
        "Wdrażaj skonteneryzowane usługi.",
        "Zamieniaj złożone problemy w działające oprogramowanie.",
        "Projektuj czytelne granice usług.",
        "Dbaj o obserwowalność błędów.",
        "Wdrażaj małe zmiany łatwe do przeglądu.",
        "Testuj zachowania, które mają znaczenie.",
        "Dokumentuj decyzje dla kolejnego programisty.",
      ],
      terminalEasterEggLabel: "Uruchom easter egg terminala",
      errorLines: [
        "Java: NullPointerException at Portfolio.java:42",
        "Python: TypeError: 'NoneType' is not iterable",
        "JavaScript: ReferenceError: deploy is not defined",
        "C#: InvalidOperationException: Sequence contains no elements",
        "SQL: duplicate key value violates unique constraint",
      ],
    },
    skills: {
      heading: "Kluczowe umiejętności",
      subheading:
        "Technologie, z których korzystam najczęściej, oraz szczegółowe obszary doświadczenia i podstawowej znajomości.",
      additionalHeading: "Umiejętności według obszaru",
      categoryLabels: {
        Backend: "Backend",
        DevOps: "DevOps",
        "AI & Automation": "AI i automatyzacja",
        Frontend: "Frontend",
        "Data Science": "Nauka o danych",
        Business: "Biznes",
      },
      levelLabels: [
        "Poznaję",
        "Uczę się podstaw",
        "Poziom średniozaawansowany",
        "Solidna znajomość",
        "Biegła znajomość",
      ],
      meterTemplate: "z 5 poziomów doświadczenia",
      technologies: "technologii",
    },
    experience: {
      heading: "Doświadczenie i edukacja",
      subheading: "Najnowsze na górze.",
      educationHeading: "Edukacja i doświadczenie zawodowe",
      projectsHeading: "Projekty",
      labels: {
        education: "Edukacja",
        project: "Projekt",
        work: "Praca",
        readArticle: "Przeczytaj artykuł →",
        github: "GitHub →",
      },
    },
    blogPreview: {
      heading: "Ostatnie wpisy",
      subheading:
        "Rzeczy, które zbudowałem, debugowałem, poznałem lub odkryłem",
    },
    contact: {
      heading: "Skontaktuj się",
      navLabel: "Linki kontaktowe",
      emailLabel: "Wyślij e-mail",
    },
    featuredProjects: {
      heading: "Najnowsze projekty",
      subheading:
        "Trzy najnowsze systemy, które zbudowałem lub znacząco współtworzyłem.",
    },
  },
} as const satisfies Record<Lang, unknown>;

export const pageCopy = {
  en: {
    home: {
      title: "Paweł Ryfiak | Java Backend Engineer",
      description:
        "Junior Software Engineer building Spring Boot APIs, Docker pipelines, and automation tools. Based in Antwerp — open to internship and junior backend roles in Belgium, Poland, or remote EU.",
    },
    about: {
      title: "About | Paweł Ryfiak",
      description:
        "Applied Computer Science student at Karel de Grote in Antwerp. Spring Boot, Docker, GitLab CI, and AI-assisted automation. Seeking IT internship or junior backend role.",
      heading: "About",
      photoAlt:
        "Portrait of Paweł Ryfiak outdoors overlooking a mountain landscape",
      intro:
        "I'm a third-year Applied Computer Science student at Karel de Grote Hogeschool in Antwerp, with a strong interest in software engineering, business strategy, and emerging technologies.",
      paragraphs: [
        "I approach software development from both a technical and a business perspective. Understanding why a problem exists is just as important to me as knowing how to solve it. I particularly enjoy designing systems that simplify complex processes, enforce business rules, and remain maintainable as requirements evolve.",
        "Beyond software engineering, I'm interested in entrepreneurship, economics, psychology, and artificial intelligence. These interests shape how I approach problem-solving, evaluate opportunities, and understand the people and organisations behind technical requirements.",
        "I value ownership, direct communication, constructive feedback, and continuous improvement. I'm naturally curious and enjoy challenging existing approaches, exploring alternatives, and understanding the reasoning behind technical and business decisions.",
      ],
    },
    projects: {
      title: "Projects | Paweł Ryfiak",
      description:
        "Spring Boot microservices, GitLab CI/CD on Google Cloud, IoT sensor backends, and HTTP monitoring tools. Each project includes a case study with stack rationale and technical decisions.",
      heading: "Projects",
      intro:
        "A collection of software projects showcasing architectural decisions, domain modeling, technical challenges, and the reasoning behind each solution.",
    },
    blog: {
      title: "Blog | Paweł Ryfiak",
      description:
        "Short technical posts on Spring Boot, Docker, GitLab CI/CD, GitHub Actions, and lessons from real projects. Honest writing — not tutorials, just things that took time to figure out.",
      heading: "Blog",
      intro:
        "Anything what catches my attention and makes me engaged to discover more.",
      empty: "Posts are coming soon.",
    },
    certificates: {
      title: "Certificates | Paweł Ryfiak",
      description:
        "Certificates and course completion PDFs with a searchable, filterable overview.",
      heading: "Certificates",
      intro:
        "Professional certifications, technical qualifications, and milestones in my continuous learning journey.",
    },
    notFound: {
      title: "Page not found | Paweł Ryfiak",
      description: "The page you are looking for does not exist.",
      heading: "Page not found",
      body: "You're looking for something that doesn't exist.",
      home: "Go home",
    },
  },
  pl: {
    home: {
      title: "Paweł Ryfiak | Backend Java i DevOps",
      description:
        "Student informatyki stosowanej budujący backendy w Spring Boot, pipeline'y Docker i narzędzia automatyzujące. Otwarty na staż i role juniorskie w Belgii, Polsce lub zdalnie.",
    },
    about: {
      title: "O mnie | Paweł Ryfiak",
      description:
        "Student informatyki stosowanej na Karel de Grote w Antwerpii. Spring Boot, Docker, GitLab CI i automatyzacja AI. Szukam stażu programistycznego lub roli junior backend.",
      heading: "O mnie",
      photoAlt: "Portret Pawła Ryfiaka na tle górskiego krajobrazu",
      intro:
        "Jestem studentem trzeciego roku informatyki stosowanej na Karel de Grote Hogeschool w Antwerpii, z dużym zainteresowaniem inżynierią oprogramowania, strategią biznesową i nowymi technologiami.",
      paragraphs: [
        "Do tworzenia oprogramowania podchodzę zarówno od strony technicznej, jak i biznesowej. Zrozumienie, dlaczego dany problem istnieje, jest dla mnie równie ważne jak umiejętność jego rozwiązania. Szczególnie cenię projektowanie systemów, które upraszczają złożone procesy, pilnują reguł biznesowych i pozostają łatwe w utrzymaniu wraz ze zmianą wymagań.",
        "Poza inżynierią oprogramowania interesuję się przedsiębiorczością, ekonomią, psychologią i sztuczną inteligencją. Te obszary kształtują moje podejście do rozwiązywania problemów, oceny możliwości oraz zrozumienia ludzi i organizacji stojących za wymaganiami technicznymi.",
        "Cenię odpowiedzialność za powierzone zadania, bezpośrednią komunikację, konstruktywny feedback i ciągły rozwój. Z natury jestem ciekawy — lubię podważać utarte schematy, badać alternatywy i rozumieć przesłanki stojące za decyzjami technicznymi i biznesowymi.",
      ],
    },
    projects: {
      title: "Projekty | Paweł Ryfiak",
      description:
        "Backendy Spring Boot, CI/CD na Google Cloud, systemy IoT i narzędzie monitorujące HTTP. Każdy projekt zawiera studium przypadku z uzasadnieniem stosu i decyzjami technicznymi.",
      heading: "Projekty",
      intro:
        "Zbiór projektów programistycznych prezentujących decyzje architektoniczne, modelowanie domeny, wyzwania techniczne oraz uzasadnienie każdego rozwiązania.",
    },
    blog: {
      title: "Blog | Paweł Ryfiak",
      description:
        "Krótkie techniczne wpisy o Spring Boot, Dockerze, GitLab CI/CD i GitHub Actions. Nie tutoriale — rzeczy, których sam szukałem i których nie było dobrze udokumentowanych.",
      heading: "Blog",
      intro:
        "Wszystko, co przyciąga moją uwagę i skłania do głębszego poznania tematu.",
      empty: "Wpisy pojawią się wkrótce.",
    },
    certificates: {
      title: "Certyfikaty | Paweł Ryfiak",
      description:
        "Certyfikaty i potwierdzenia ukończenia kursów w PDF z filtrowaniem, sortowaniem i podglądem.",
      heading: "Certyfikaty",
      intro:
        "Certyfikaty zawodowe, kwalifikacje techniczne i kamienie milowe w moim ciągłym rozwoju.",
    },
    notFound: {
      title: "Nie znaleziono strony | Paweł Ryfiak",
      description: "Strona, której szukasz, nie istnieje.",
      heading: "Nie znaleziono strony",
      body: "Szukasz czegoś, czego tutaj nie ma.",
      home: "Strona główna",
    },
  },
} as const satisfies Record<Lang, unknown>;

export const projectCardCopy = {
  en: {
    caseStudy: "Case study",
    showDetails: "Show details",
    hideDetails: "Hide details",
    liveDemo: "Live demo",
    groupProject: "Group project",
  },
  pl: {
    caseStudy: "Studium przypadku",
    showDetails: "Pokaż szczegóły",
    hideDetails: "Ukryj szczegóły",
    liveDemo: "Wersja live",
    groupProject: "Projekt grupowy",
  },
} as const satisfies Record<Lang, Record<string, string>>;

export const projectDetailCopy = {
  en: {
    allProjects: "← All projects",
    technicalHighlights: "Technical highlights",
    problem: "Problem",
    myRole: "My role",
    architecture: "Architecture",
    hardestProblem: "Hardest technical problem",
    lessonsLearned: "What I learned",
    viewOnGitHub: "View on GitHub",
    liveDemo: "Live demo",
    groupProject: "Group project",
  },
  pl: {
    allProjects: "← Wszystkie projekty",
    technicalHighlights: "Najważniejsze aspekty techniczne",
    problem: "Problem",
    myRole: "Moja rola",
    architecture: "Architektura",
    hardestProblem: "Najtrudniejszy problem techniczny",
    lessonsLearned: "Wnioski",
    viewOnGitHub: "Zobacz na GitHub",
    liveDemo: "Demo na żywo",
    groupProject: "Projekt grupowy",
  },
} as const satisfies Record<Lang, Record<string, string>>;

export const projectVideoCopy = {
  en: {
    heading: "Project Walkthrough",
    playLabel: "Play video",
    captionsBadge: "CC",
    captionsTitle: "Subtitles available",
    videoSwitcherLabel: "Select demonstration video",
    unavailableTitle: "Video currently unavailable",
    unavailableBody:
      "The demonstration video could not be loaded right now. You can retry playback or explore the technical case study below.",
    retry: "Try again",
    languages: {
      en: "English",
      pl: "Polish",
    },
  },
  pl: {
    heading: "Prezentacja projektu",
    playLabel: "Odtwórz wideo",
    captionsBadge: "Napisy",
    captionsTitle: "Dostępne napisy",
    videoSwitcherLabel: "Wybierz wideo demonstracyjne",
    unavailableTitle: "Wideo jest obecnie niedostępne",
    unavailableBody:
      "Nie udało się wczytać wideo demonstracyjnego. Możesz spróbować ponownie lub zapoznać się ze studium przypadku poniżej.",
    retry: "Spróbuj ponownie",
    languages: {
      en: "Angielski",
      pl: "Polski",
    },
  },
} as const satisfies Record<
  Lang,
  {
    heading: string;
    playLabel: string;
    captionsBadge: string;
    captionsTitle: string;
    videoSwitcherLabel: string;
    unavailableTitle: string;
    unavailableBody: string;
    retry: string;
    languages: Record<Lang, string>;
  }
>;

export const blogCopy = {
  en: {
    allPosts: "← All posts",
    minRead: "min read",
    fallbackContent:
      "Full article content will appear here once sourced from Strapi.",
  },
  pl: {
    allPosts: "← Wszystkie wpisy",
    minRead: "min czytania",
    fallbackContent: "Pełna treść artykułu pojawi się po pobraniu z Strapi.",
  },
} as const satisfies Record<Lang, Record<string, string>>;
