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

## Project repository links

Projects have an optional, ordered `repositories` field using the repeatable
`project.repository-link` component. Each row has a required `name` and `url`
and an optional `description`. Use an HTTPS GitHub repository URL such as
`https://github.com/example-owner/example-backend`. Both portfolio languages use
the same project record. Keep `githubUrl` for older projects. The frontend uses
it when the component list has no valid entries.

Once the schema has been approved and deployed, use a Strapi MCP token with
Project read and update permission, including the repository subfields. Call
`get_project` using the draft's `documentId` and `populate: ["repositories"]`.
Send `update_project` with the current `title`, `slug`, and `summary`, plus the
complete repository list in display order. The MCP tool requires those three
project fields even when they are unchanged. The following example shows the
tool arguments with placeholder values.

```json
{
  "documentId": "existing-draft-document-id",
  "data": {
    "title": "Existing project title",
    "slug": "existing-project-slug",
    "summary": "Existing project summary",
    "repositories": [
      {
        "name": "Backend",
        "url": "https://github.com/example-owner/example-backend",
        "description": "Spring Boot · Domain logic"
      },
      {
        "name": "Frontend",
        "url": "https://github.com/example-owner/example-frontend"
      }
    ]
  }
}
```

Read the draft again to verify order and URLs. When editing existing rows,
preserve their component IDs if the MCP tool exposes them. Use Strapi Content
Manager when the token lacks field access or MCP cannot preserve existing rows.
Keep the project in draft until publication is separately approved.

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
