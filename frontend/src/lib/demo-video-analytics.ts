import { trackAnalyticsEvent } from "./analytics";

const PROGRESS_MILESTONES = [25, 50, 75] as const;
type ProgressMilestone = (typeof PROGRESS_MILESTONES)[number];

export type DemoVideoAnalyticsSession = {
  onPlay: () => void;
  onTimeUpdate: (currentTime: number, duration: number) => void;
  onEnded: () => void;
};

export type ProjectDemoVideoTracker = {
  onPlay: (videoId: string) => void;
  onTimeUpdate: (
    videoId: string,
    currentTime: number,
    duration: number,
  ) => void;
  onEnded: (videoId: string) => void;
};

export function createDemoVideoAnalyticsSession(
  projectSlug: string,
  videoId: string,
): DemoVideoAnalyticsSession {
  let hasPlayed = false;
  let hasCompleted = false;
  const reached = new Set<ProgressMilestone>();

  return {
    onPlay() {
      if (hasPlayed) return;
      hasPlayed = true;
      trackAnalyticsEvent("demo-video-play", {
        project: projectSlug,
        video: videoId,
      });
    },
    onTimeUpdate(currentTime: number, duration: number) {
      if (
        !Number.isFinite(duration) ||
        duration <= 0 ||
        !Number.isFinite(currentTime) ||
        currentTime < 0
      ) {
        return;
      }

      const percent = (currentTime / duration) * 100;
      for (const milestone of PROGRESS_MILESTONES) {
        if (percent >= milestone && !reached.has(milestone)) {
          reached.add(milestone);
          trackAnalyticsEvent("demo-video-progress", {
            project: projectSlug,
            video: videoId,
            progress: `${milestone}%`,
          });
        }
      }
    },
    onEnded() {
      if (hasCompleted) return;
      hasCompleted = true;
      trackAnalyticsEvent("demo-video-complete", {
        project: projectSlug,
        video: videoId,
      });
    },
  };
}

export function createProjectDemoVideoTracker(
  projectSlug: string,
): ProjectDemoVideoTracker {
  const sessions = new Map<string, DemoVideoAnalyticsSession>();

  function getSession(videoId: string): DemoVideoAnalyticsSession {
    let session = sessions.get(videoId);
    if (!session) {
      session = createDemoVideoAnalyticsSession(projectSlug, videoId);
      sessions.set(videoId, session);
    }
    return session;
  }

  return {
    onPlay(videoId: string) {
      getSession(videoId).onPlay();
    },
    onTimeUpdate(videoId: string, currentTime: number, duration: number) {
      getSession(videoId).onTimeUpdate(currentTime, duration);
    },
    onEnded(videoId: string) {
      getSession(videoId).onEnded();
    },
  };
}
