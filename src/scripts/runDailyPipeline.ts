import "dotenv/config";
import { generateStoryForToday } from "./generateStory.js";
import { generateVoiceoverForToday } from "./generateVoiceover.js";
import { renderVideoForToday } from "./renderVideo.js";
import { renderThumbnailForToday } from "./renderThumbnail.js";
import { uploadToYoutubeForToday } from "./uploadToYoutube.js";
import { todayDateStr } from "./lib/paths.js";

async function main() {
  const dateStr = todayDateStr();
  console.log(`=== Daily episode pipeline for ${dateStr} ===`);

  console.log("\n[1/5] Generating story...");
  const { episode } = await generateStoryForToday(dateStr);
  console.log(`Title: ${episode.title}`);

  console.log("\n[2/5] Generating voiceover...");
  await generateVoiceoverForToday(dateStr);

  console.log("\n[3/5] Rendering video...");
  await renderVideoForToday(dateStr);

  console.log("\n[4/5] Rendering thumbnail...");
  await renderThumbnailForToday(dateStr);

  console.log("\n[5/5] Uploading to YouTube...");
  const result = await uploadToYoutubeForToday(dateStr);

  console.log("\n=== Done ===");
  if (result.uploaded) {
    console.log(`Live at: https://youtu.be/${result.videoId}`);
  } else {
    console.log("Not uploaded (PUBLISH_TO_YOUTUBE=false). Video rendered locally only.");
  }
}

main().catch((err) => {
  console.error("\nPipeline failed:", err);
  process.exit(1);
});
