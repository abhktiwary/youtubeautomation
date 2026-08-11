import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { generateEpisode } from "./lib/anthropic.js";
import { CHARACTERS_JSON, OUTPUT_DIR, dayOutputDir, todayDateStr } from "./lib/paths.js";

async function listPreviousTitles(): Promise<string[]> {
  try {
    const days = await fs.readdir(OUTPUT_DIR);
    const titles: string[] = [];
    for (const day of days) {
      const storyPath = path.join(OUTPUT_DIR, day, "story.json");
      try {
        const raw = await fs.readFile(storyPath, "utf-8");
        titles.push((JSON.parse(raw) as { title: string }).title);
      } catch {
        // no story.json for that day yet, skip
      }
    }
    return titles.slice(-30); // keep the prompt small
  } catch {
    return [];
  }
}

export async function generateStoryForToday(dateStr = todayDateStr()) {
  const showBible = JSON.parse(await fs.readFile(CHARACTERS_JSON, "utf-8"));
  const previousTitles = await listPreviousTitles();

  const episode = await generateEpisode({ showBible, previousTitles });

  const outDir = dayOutputDir(dateStr);
  await fs.mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "story.json");
  await fs.writeFile(outPath, JSON.stringify(episode, null, 2));

  console.log(`Story generated: ${outPath}`);
  console.log(`Title: ${episode.title}`);
  return { episode, outDir };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateStoryForToday().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
