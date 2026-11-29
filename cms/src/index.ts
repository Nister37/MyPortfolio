import type { Core } from "@strapi/strapi";
import { errors } from "@strapi/utils";
import demoVideo from "./components/project/demo-video.json";
import repositoryLink from "./components/project/repository-link.json";

const GITHUB_REPO = "Nister37/MyPortfolio";
const WORKFLOW_FILE = "deploy.yml";
const BRANCH = "master";
const PROJECT_UID = "api::project.project";
const repositoryUrl = new RegExp(repositoryLink.attributes.url.regex);
const demoAssetUrl = new RegExp(demoVideo.attributes.videoUrl.regex);

// Avoid triggering multiple rebuilds when Strapi batches publish operations.
let rebuildScheduled = false;

async function triggerGitHubDeploy(strapiInstance: Core.Strapi) {
  const token = process.env.GITHUB_REBUILD_TOKEN;

  if (!token) {
    strapiInstance.log.warn(
      "[github-webhook] GITHUB_REBUILD_TOKEN is not set — skipping rebuild.",
    );
    return;
  }

  const url = `https://api.github.com/repos/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ref: BRANCH }),
  });

  if (response.ok || response.status === 204) {
    strapiInstance.log.info("[github-webhook] GitHub Pages rebuild triggered.");
  } else {
    const text = await response.text();
    strapiInstance.log.error(
      `[github-webhook] Rebuild trigger failed: ${response.status} ${text}`,
    );
  }
}

const WATCHED_UIDS = [
  "api::blog-post.blog-post",
  PROJECT_UID,
  "api::certificate.certificate",
];

async function ensureLocalesAndMigrateLegacyRows(strapi: Core.Strapi) {
  const localesService = strapi.plugin("i18n")?.service("locales") as
    | {
        findByCode: (code: string) => Promise<unknown>;
        create: (locale: { code: string; name: string }) => Promise<unknown>;
        getDefaultLocale: () => Promise<string | null>;
        setDefaultLocale: (params: { code: string }) => Promise<unknown>;
      }
    | undefined;

  if (localesService) {
    if (!(await localesService.findByCode("en"))) {
      await localesService.create({ code: "en", name: "English (en)" });
      strapi.log.info("[i18n-bootstrap] Created default locale 'en'.");
    }
    const defaultLocale = await localesService.getDefaultLocale();
    if (!defaultLocale) {
      await localesService.setDefaultLocale({ code: "en" });
      strapi.log.info("[i18n-bootstrap] Set default locale to 'en'.");
    }
    if (!(await localesService.findByCode("pl"))) {
      await localesService.create({ code: "pl", name: "Polish (pl)" });
      strapi.log.info("[i18n-bootstrap] Created secondary locale 'pl'.");
    }
  }

  const knex = strapi.db.connection;

  // Idempotently migrate pre-i18n rows (locale IS NULL) in place without
  // altering document_id, publication state, or component relations.
  if (await knex.schema.hasTable("projects")) {
    const updatedProjects = await knex("projects")
      .whereNull("locale")
      .update({ locale: "en" });
    if (updatedProjects > 0) {
      strapi.log.info(
        `[i18n-bootstrap] Assigned locale 'en' to ${updatedProjects} legacy project row(s).`,
      );
    }
  }

  if (await knex.schema.hasTable("blog_posts")) {
    const updatedPlPosts = await knex("blog_posts")
      .whereNull("locale")
      .where("language", "pl")
      .update({ locale: "pl" });
    const updatedEnPosts = await knex("blog_posts")
      .whereNull("locale")
      .update({ locale: "en" });
    if (updatedPlPosts + updatedEnPosts > 0) {
      strapi.log.info(
        `[i18n-bootstrap] Assigned locale to legacy blog_post row(s): en=${updatedEnPosts}, pl=${updatedPlPosts}.`,
      );
    }
  }
}

export default {
  register() {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await ensureLocalesAndMigrateLegacyRows(strapi);

    // Strapi v5 Document Service middleware — runs for every document action.
    strapi.documents.use(async (context, next) => {
      if (
        context.uid === PROJECT_UID &&
        (context.action === "create" || context.action === "update") &&
        "data" in context.params
      ) {
        // Strapi runs its full field validation at publish time. Reject
        // unsafe URLs earlier when a repository URL is supplied to a draft.
        const repositories = context.params.data?.repositories;
        if (
          Array.isArray(repositories) &&
          repositories.some(
            (entry) =>
              entry?.url != null &&
              (typeof entry.url !== "string" || !repositoryUrl.test(entry.url)),
          )
        ) {
          throw new errors.ValidationError(
            "Repository URLs must use https://github.com/owner/repository.",
          );
        }

        const demoVideos = context.params.data?.demoVideos;
        if (Array.isArray(demoVideos)) {
          for (const entry of demoVideos) {
            if (
              entry?.videoUrl != null &&
              (typeof entry.videoUrl !== "string" ||
                !demoAssetUrl.test(entry.videoUrl.trim()))
            ) {
              throw new errors.ValidationError(
                "Demo video URLs must use https:// or a root-relative path.",
              );
            }
            for (const optionalField of [
              "posterUrl",
              "subtitlesUrl",
            ] as const) {
              const value = entry?.[optionalField];
              if (
                value != null &&
                value !== "" &&
                (typeof value !== "string" || !demoAssetUrl.test(value.trim()))
              ) {
                throw new errors.ValidationError(
                  `Demo video ${optionalField} must use https:// or a root-relative path.`,
                );
              }
            }
            if (
              entry?.durationSeconds != null &&
              (typeof entry.durationSeconds !== "number" ||
                !Number.isInteger(entry.durationSeconds) ||
                entry.durationSeconds < 1)
            ) {
              throw new errors.ValidationError(
                "Demo video durationSeconds must be a positive integer.",
              );
            }
          }
        }
      }

      const result = await next();

      // Fire after a publish action on watched content types.
      if (
        context.action === "publish" &&
        WATCHED_UIDS.includes(context.uid as string)
      ) {
        if (!rebuildScheduled) {
          rebuildScheduled = true;
          // Small delay so rapid consecutive publishes only trigger one rebuild.
          setTimeout(async () => {
            rebuildScheduled = false;
            await triggerGitHubDeploy(strapi);
          }, 3000);
        }
      }

      return result;
    });
  },
};
