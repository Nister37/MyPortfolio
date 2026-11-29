# 🚀 Getting started with Strapi

Strapi comes with a full featured [Command Line Interface](https://docs.strapi.io/dev-docs/cli) (CLI) which lets you scaffold and manage your project in seconds.

## Railway uploads

The local Strapi upload provider stores media in `public/uploads`. Railway service
filesystems are ephemeral, so the CMS service needs a Railway Volume mounted at
`/app/public/uploads`.

Attach the volume before uploading production media. Files uploaded before the
volume is attached must be uploaded again because their database records can
survive a redeploy while the files themselves do not.

### `develop`

Start your Strapi application with autoReload enabled. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-develop)

```
npm run develop
# or
yarn develop
```

### `start`

Start your Strapi application with autoReload disabled. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-start)

```
npm run start
# or
yarn start
```

### `build`

Build your admin panel. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-build)

```
npm run build
# or
yarn build
```

## Internationalization (i18n) & Project repository links

Projects (`api::project.project`) and Blog Posts (`api::blog-post.blog-post`) use
Strapi's native i18n with **English (`en`)** as the default locale and
**Polish (`pl`)** as the secondary locale.

- **Localized fields** (independent per locale):
  - Projects: `title`, `slug`, `summary`, `problem`, `myRole`, `categories`,
    `highlights`, `architecture`, `hardestProblem`, `lessonsLearned`, `tags`,
    and `repositories` (localized so repository `description` can be translated
    while sharing verified GitHub URLs).
  - Blog Posts: `title`, `slug`, `description`, `content`, `tags`, and legacy
    `language` (retained for backward compatibility).
- **Non-localized fields** (automatically synchronized across locales of the
  same `documentId` within each status):
  - Projects: `stack`, `githubUrl`, `liveUrl`, `coverImageUrl`, `readingTime`,
    `featured`, `developmentStatus`, and `order`.
  - Blog Posts: `translationKey`, `publishedAtCustom`, `coverImageUrl`,
    `readingTime`, and `featured`.

Projects have an optional, ordered `repositories` field using the repeatable
`project.repository-link` component. Each row has a required `name` and `url`
and an optional `description`. Use an HTTPS GitHub repository URL such as
`https://github.com/example-owner/example-backend`. Keep `githubUrl` for older
projects; the frontend uses it when the component list has no valid entries.

Once the schema is deployed, use the scoped draft-only Strapi MCP token with
Project read, create, and update permissions. Pass `locale: "en"` or
`locale: "pl"` to `list_project`, `get_project`, `create_project`, and
`update_project` (using the same `documentId` across locales). Send
`update_project` with the required fields (`title`, `slug`, `summary`,
`featured`) plus the complete repository list in display order:

```json
{
  "documentId": "existing-draft-document-id",
  "locale": "pl",
  "data": {
    "title": "Existing project title",
    "slug": "existing-project-slug",
    "summary": "Polskie podsumowanie projektu",
    "featured": true,
    "repositories": [
      {
        "name": "Backend",
        "url": "https://github.com/example-owner/example-backend",
        "description": "Spring Boot · Logika domenowa"
      },
      {
        "name": "Frontend",
        "url": "https://github.com/example-owner/example-frontend"
      }
    ]
  }
}
```

Read the draft again to verify locale, order, and URLs. Keep localizations in
draft until publication is explicitly approved in Strapi Content Manager.

### Project demonstration videos

After deploying the schema, use the same draft-only Project MCP tools to
read the existing EN and PL drafts and update `demoVideos` on each locale.
Send the complete ordered list with the existing required fields. Each row
requires `title`, `videoUrl` and `language` (`en` or `pl`, the spoken
language), and accepts `description`, `posterUrl`, `subtitlesUrl` and
positive integer `durationSeconds`. Translate the title and description
per locale and reuse approved asset URLs when both use the same recording.
Re-read both drafts after updating to verify the values.

### Project development status

Projects include a non-localized `developmentStatus` enumeration with allowed
values `completed` (default) and `in-progress`. Because it is non-localized,
Strapi synchronizes the status across `en` and `pl` localizations of the same
`documentId` within each document status (draft/published). Keep this distinct
from CMS publication status (`publishedAt`).

## ⚙️ Deployment

Strapi gives you many possible deployment options for your project including [Strapi Cloud](https://cloud.strapi.io). Browse the [deployment section of the documentation](https://docs.strapi.io/dev-docs/deployment) to find the best solution for your use case.

```
yarn strapi deploy
```

## 📚 Learn more

- [Resource center](https://strapi.io/resource-center) - Strapi resource center.
- [Strapi documentation](https://docs.strapi.io) - Official Strapi documentation.
- [Strapi tutorials](https://strapi.io/tutorials) - List of tutorials made by the core team and the community.
- [Strapi blog](https://strapi.io/blog) - Official Strapi blog containing articles made by the Strapi team and the community.
- [Changelog](https://strapi.io/changelog) - Find out about the Strapi product updates, new features and general improvements.

Feel free to check out the [Strapi GitHub repository](https://github.com/strapi/strapi). Your feedback and contributions are welcome!

## ✨ Community

- [Discord](https://discord.strapi.io) - Come chat with the Strapi community including the core team.
- [Forum](https://forum.strapi.io/) - Place to discuss, ask questions and find answers, show your Strapi project and get feedback or just talk with other Community members.
- [Awesome Strapi](https://github.com/strapi/awesome-strapi) - A curated list of awesome things related to Strapi.

---

<sub>🤫 Psst! [Strapi is hiring](https://strapi.io/careers).</sub>
