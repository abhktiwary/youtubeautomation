/**
 * ONE-TIME SETUP SCRIPT.
 *
 * Generates the fixed set of character pose PNGs and background PNGs used by every
 * future episode. Run this once, review the images in assets/characters and
 * assets/backgrounds, regenerate any you don't like, then commit them. The daily
 * pipeline never calls this script — it only reuses these saved files, which is
 * what keeps the characters visually consistent day to day.
 *
 * Usage: npm run characters:generate            (generates everything that's missing)
 *        npm run characters:generate -- --force  (regenerates everything)
 */
import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import OpenAI from "openai";
import { BACKGROUNDS_ASSETS_DIR, CHARACTERS_ASSETS_DIR, CHARACTERS_JSON } from "./lib/paths.js";

const POSE_PROMPTS: Record<string, string> = {
  idle: "standing neutral relaxed pose, gentle smile",
  happy: "big joyful smile, arms slightly raised, excited pose",
  surprised: "wide eyes, open mouth, surprised pose, hands near face",
  talk1: "mouth open mid-speech, casual standing pose",
  talk2: "mouth closed/small, casual standing pose (for talking animation, pairs with talk1)",
  wave: "waving one hand hello, friendly smile",
};

async function fileExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function generateCharacterPoseImage(openai: OpenAI, character: any, pose: string, outPath: string) {
  const prompt =
    `${character.visualDescription}. Pose: ${POSE_PROMPTS[pose]}. ` +
    `Full body, centered, isolated on a plain solid white background, flat 2D vector cartoon illustration, ` +
    `no text, no watermark, consistent character design for a children's animated show.`;

  const result = await openai.images.generate({
    model: "gpt-image-1",
    prompt,
    size: "1024x1024",
    background: "transparent",
  });

  const b64 = result.data?.[0]?.b64_json;
  if (!b64) throw new Error(`No image returned for ${character.id}/${pose}`);
  await fs.writeFile(outPath, Buffer.from(b64, "base64"));
  console.log(`Generated ${outPath}`);
}

async function generateBackgroundImage(openai: OpenAI, bg: { id: string; description: string }, outPath: string) {
  const prompt =
    `${bg.description}. Flat 2D vector cartoon illustration background for a children's animated show, ` +
    `wide 16:9 composition, no characters, no text, bright saturated colors, consistent art style.`;

  const result = await openai.images.generate({
    model: "gpt-image-1",
    prompt,
    size: "1536x1024",
  });

  const b64 = result.data?.[0]?.b64_json;
  if (!b64) throw new Error(`No image returned for background ${bg.id}`);
  await fs.writeFile(outPath, Buffer.from(b64, "base64"));
  console.log(`Generated ${outPath}`);
}

async function main() {
  const force = process.argv.includes("--force");
  const provider = process.env.IMAGE_PROVIDER || "openai";
  if (provider !== "openai") {
    throw new Error(
      `IMAGE_PROVIDER="${provider}" is not implemented in this script yet. ` +
        `Only "openai" (OpenAI Images API) is wired up. Swap in Replicate/Stability/Leonovo by ` +
        `writing an equivalent generate*Image function using that provider's API and calling it below.`
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");
  const openai = new OpenAI({ apiKey });

  const data = JSON.parse(await fs.readFile(CHARACTERS_JSON, "utf-8"));

  await fs.mkdir(CHARACTERS_ASSETS_DIR, { recursive: true });
  await fs.mkdir(BACKGROUNDS_ASSETS_DIR, { recursive: true });

  for (const character of data.characters) {
    for (const pose of character.poses as string[]) {
      const outPath = path.join(CHARACTERS_ASSETS_DIR, `${character.id}_${pose}.png`);
      if (!force && (await fileExists(outPath))) {
        console.log(`Skipping ${outPath} (already exists, use --force to regenerate)`);
        continue;
      }
      await generateCharacterPoseImage(openai, character, pose, outPath);
    }
  }

  for (const bg of data.backgrounds) {
    const outPath = path.join(BACKGROUNDS_ASSETS_DIR, `${bg.id}.png`);
    if (!force && (await fileExists(outPath))) {
      console.log(`Skipping ${outPath} (already exists, use --force to regenerate)`);
      continue;
    }
    await generateBackgroundImage(openai, bg, outPath);
  }

  console.log("\nDone. Review the generated images, regenerate any with --force if needed, then commit assets/.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
