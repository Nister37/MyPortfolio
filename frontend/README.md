# Astro Starter Kit: Minimal

```sh
bun create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command               | Action                                           |
| :-------------------- | :----------------------------------------------- |
| `bun install`         | Installs dependencies                            |
| `bun dev`             | Starts local dev server at `localhost:4321`      |
| `bun build`           | Build your production site to `./dist/`          |
| `bun preview`         | Preview your build locally, before deploying     |
| `bun astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `bun astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

## Project demonstration videos

Add a **Demo video** row in each Strapi project locale. Supply a title, an MP4
or WebM URL, and the spoken language. The description, poster, WebVTT subtitles
and duration in seconds are optional. Multiple rows appear in display order.
Viewers can enable WebVTT in the native controls. The V3 recordings already
include English captions in the picture.

Prefer approved media from immutable GitHub Releases owned by the portfolio
owner. Already published media in the repositories' `doc/demo` or `docs/demo`
folders can use a full Git commit SHA. Astro materializes those assets at build
time and serves the video, poster and WebVTT from the site's origin. Give each
new release its own tag so the build cache distinguishes versions. Other hosts
need browser-compatible video and byte ranges, with same-origin subtitles.

The existing public ServicePulse and Secure Message Vault recordings have
commit-pinned defaults. A configured video list from Strapi takes precedence.
Defaults apply only to case studies that the build already includes from its
published project data or existing fallback list.

For local Air Freight verification, put the V3 MP4, WebP poster and VTT in
`tests/fixtures/private-air-freight/`. The Playwright fixture uses small
sample assets when these files are absent. To verify playback for Air Freight
Operations, Secure Message Vault, and ServicePulse and confirm CatSOS and
PackPlay have no walkthrough, run the tests with the existing local recordings.

```powershell
$env:DEMO_VIDEO_FIXTURE_MEDIA_DIR = 'C:/PortfolioDemos'
bun run test:e2e
```

The fixture server binds to loopback and serves these files only into the
isolated test build. GitHub Pages builds use a clean checkout and consume
published Strapi records and approved public media.
