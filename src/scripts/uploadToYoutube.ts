import "dotenv/config";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { getAuthorizedYoutubeClient } from "./lib/youtube.js";
import { dayOutputDir, todayDateStr } from "./lib/paths.js";
import type { StoryEpisode } from "./lib/anthropic.js";

const FILM_AND_ANIMATION_CATEGORY_ID = "1";

export async function uploadToYoutubeForToday(dateStr = todayDateStr()) {
  const outDir = dayOutputDir(dateStr);
  const story: StoryEpisode = JSON.parse(await fsp.readFile(path.join(outDir, "story.json"), "utf-8"));
  const videoPath = path.join(outDir, "video.mp4");
  const thumbnailPath = path.join(outDir, "thumbnail.png");

  const publish = (process.env.PUBLISH_TO_YOUTUBE || "false").toLowerCase() === "true";
  if (!publish) {
    console.log(
      `PUBLISH_TO_YOUTUBE is not "true" — skipping upload. Rendered video is at ${videoPath}. ` +
        `Watch it locally, and set PUBLISH_TO_YOUTUBE=true when you're ready to go live.`
    );
    return { uploaded: false };
  }

  const youtube = getAuthorizedYoutubeClient();

  console.log(`Uploading "${story.title}" to YouTube...`);
  const insertRes = await youtube.videos.insert({
    part: ["snippet", "status"],
    requestBody: {
      snippet: {
        title: story.title,
        description: `${story.youtubeDescription}\n\nMoral: ${story.moralOfTheStory}`,
        tags: story.tags,
        categoryId: FILM_AND_ANIMATION_CATEGORY_ID,
      },
      status: {
        // Required self-certification for children's content — disables features
        // YouTube doesn't allow on "made for kids" videos (personalized ads, comments, etc).
        selfDeclaredMadeForKids: true,
        privacyStatus: (process.env.YOUTUBE_PRIVACY_STATUS as "private" | "unlisted" | "public") || "private",
      },
    },
    media: {
      body: fs.createReadStream(videoPath),
    },
  });

  const videoId = insertRes.data.id;
  console.log(`Uploaded: https://youtu.be/${videoId}`);

  if (fs.existsSync(thumbnailPath) && videoId) {
    console.log("Setting custom thumbnail...");
    await youtube.thumbnails.set({
      videoId,
      media: { body: fs.createReadStream(thumbnailPath) },
    });
  }

  return { uploaded: true, videoId };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  uploadToYoutubeForToday().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
