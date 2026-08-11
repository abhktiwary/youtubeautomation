import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const ROOT_DIR = path.resolve(__dirname, "../../..");
export const DATA_DIR = path.join(ROOT_DIR, "data");
// Everything under public/ is what Remotion serves to the browser renderer via staticFile().
export const PUBLIC_DIR = path.join(ROOT_DIR, "public");
export const CHARACTERS_ASSETS_DIR = path.join(PUBLIC_DIR, "characters");
export const BACKGROUNDS_ASSETS_DIR = path.join(PUBLIC_DIR, "backgrounds");
export const MUSIC_ASSETS_DIR = path.join(PUBLIC_DIR, "music");
export const PUBLIC_AUDIO_DIR = path.join(PUBLIC_DIR, "audio");
export const OUTPUT_DIR = path.join(ROOT_DIR, "output");

export const CHARACTERS_JSON = path.join(DATA_DIR, "characters.json");

/** Each day's generated artifacts live under output/<date>/ so runs never clobber each other. */
export function dayOutputDir(dateStr: string): string {
  return path.join(OUTPUT_DIR, dateStr);
}

export function todayDateStr(date = new Date()): string {
  return date.toISOString().slice(0, 10); // YYYY-MM-DD
}
