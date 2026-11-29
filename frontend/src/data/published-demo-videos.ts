import { normalizeDemoVideos } from "../lib/demo-videos";
import type { Lang } from "./site-copy";

// Only recordings already published with the owner's approval belong here.
const publishedDemos = {
  servicepulse: {
    source: "ServicePulse/23dcac4784f8c8d17622594fd8d8cebcb5ae6de3/doc/demo",
    durationSeconds: 149,
    title: {
      en: "ServicePulse walkthrough",
      pl: "Prezentacja ServicePulse",
    },
    description: {
      en: "Check a dispatch endpoint, record an HTTP 503 failure, and verify recovery with a new check.",
      pl: "Sprawdź punkt końcowy usługi, zapisz awarię HTTP 503 i potwierdź przywrócenie działania kolejnym sprawdzeniem.",
    },
  },
  "secure-message-vault": {
    source:
      "Secure-message-vault/91059048041f6406ef4e7984c91f55442400b540/docs/demo",
    durationSeconds: 104,
    title: {
      en: "Secure Message Vault walkthrough",
      pl: "Prezentacja Secure Message Vault",
    },
    description: {
      en: "Store and recover an encrypted note, then see the same request denied from another account.",
      pl: "Zapisz i odzyskaj zaszyfrowaną notatkę, a następnie zobacz odmowę dostępu z innego konta.",
    },
  },
};

export function getPublishedDemoVideos(slug: string, lang: Lang) {
  if (!Object.hasOwn(publishedDemos, slug)) return [];

  const demo = publishedDemos[slug as keyof typeof publishedDemos];
  const asset = `https://raw.githubusercontent.com/Nister37/${demo.source}/${slug}-demo-v3`;

  return normalizeDemoVideos([
    {
      title: demo.title[lang],
      description: demo.description[lang],
      videoUrl: `${asset}.mp4`,
      posterUrl: `${asset}-thumbnail.png`,
      subtitlesUrl: `${asset}.vtt`,
      durationSeconds: demo.durationSeconds,
      language: "en",
    },
  ]);
}
