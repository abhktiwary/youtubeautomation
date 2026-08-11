import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { PUBLIC_AUDIO_DIR, PUBLIC_DIR, ROOT_DIR, dayOutputDir, todayDateStr } from "./lib/paths.js";
import type { Timeline } from "../remotion/timeline-types.js";

async function fileExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

export async function renderVideoForToday(dateStr = todayDateStr()) {
  const outDir = dayOutputDir(dateStr);
  const timeline: Timeline = JSON.parse(await fs.readFile(path.join(outDir, "timeline.json"), "utf-8"));

  // Remotion's browser renderer only serves files under public/ via staticFile(),
  // so the day's generated audio has to be copied in before rendering.
  await fs.rm(PUBLIC_AUDIO_DIR, { recursive: true, force: true });
  await fs.cp(path.join(outDir, "audio"), PUBLIC_AUDIO_DIR, { recursive: true });

  // Background music is an optional one-time asset (see README) — don't hard-fail
  // a render just because it hasn't been added yet.
  const hasMusicBed = await fileExists(path.join(PUBLIC_DIR, "music", "cheerful_loop.mp3"));
  if (!hasMusicBed) {
    console.warn("No public/music/cheerful_loop.mp3 found — rendering without background music.");
  }

  const inputProps = { timeline, hasMusicBed };

  console.log("Bundling Remotion project...");
  const serveUrl = await bundle({
    entryPoint: path.join(ROOT_DIR, "src/remotion/index.ts"),
  });

  console.log("Selecting composition...");
  const composition = await selectComposition({
    serveUrl,
    id: "StoryVideo",
    inputProps,
  });

  const outputLocation = path.join(outDir, "video.mp4");
  console.log(`Rendering video (${(timeline.totalDurationFrames / timeline.fps).toFixed(1)}s) -> ${outputLocation}`);

  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation,
    inputProps,
    onProgress: ({ progress }) => {
      process.stdout.write(`\rRendering: ${Math.round(progress * 100)}%`);
    },
  });
  console.log("\nVideo render complete.");

  return { outputLocation, outDir };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  renderVideoForToday().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
