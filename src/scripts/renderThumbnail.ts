import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { ROOT_DIR, dayOutputDir, todayDateStr } from "./lib/paths.js";
import type { StoryEpisode } from "./lib/anthropic.js";

export async function renderThumbnailForToday(dateStr = todayDateStr()) {
  const outDir = dayOutputDir(dateStr);
  const story: StoryEpisode = JSON.parse(await fs.readFile(path.join(outDir, "story.json"), "utf-8"));

  const serveUrl = await bundle({ entryPoint: path.join(ROOT_DIR, "src/remotion/index.ts") });
  const composition = await selectComposition({
    serveUrl,
    id: "Thumbnail",
    inputProps: { title: story.title, mainCharacter: "chintu" },
  });

  const outputLocation = path.join(outDir, "thumbnail.png");
  await renderStill({
    composition,
    serveUrl,
    output: outputLocation,
    inputProps: { title: story.title, mainCharacter: "chintu" },
  });

  console.log(`Thumbnail rendered: ${outputLocation}`);
  return { outputLocation, outDir };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  renderThumbnailForToday().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
