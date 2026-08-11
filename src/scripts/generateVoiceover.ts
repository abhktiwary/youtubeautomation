import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { parseBuffer } from "music-metadata";
import { synthesizeSpeech } from "./lib/elevenlabs.js";
import { CHARACTERS_JSON, dayOutputDir, todayDateStr } from "./lib/paths.js";
import type { StoryEpisode } from "./lib/anthropic.js";

const FPS = 30;
const GAP_BETWEEN_LINES_SEC = 0.4;
const GAP_BETWEEN_SCENES_SEC = 1.0;

interface TimelineLine {
  character: string;
  text: string;
  emotion: string;
  audioFile: string; // relative to the day's output dir
  startFrame: number;
  durationFrames: number;
}

interface TimelineScene {
  background: string;
  sceneDirection: string;
  startFrame: number;
  durationFrames: number;
  lines: TimelineLine[];
}

interface Timeline {
  title: string;
  fps: number;
  totalDurationFrames: number;
  scenes: TimelineScene[];
}

async function mp3DurationSeconds(buf: Buffer): Promise<number> {
  const meta = await parseBuffer(buf, "audio/mpeg");
  return meta.format.duration ?? 3; // sane fallback if a file can't be probed
}

export async function generateVoiceoverForToday(dateStr = todayDateStr()) {
  const outDir = dayOutputDir(dateStr);
  const story: StoryEpisode = JSON.parse(await fs.readFile(path.join(outDir, "story.json"), "utf-8"));
  const characterData = JSON.parse(await fs.readFile(CHARACTERS_JSON, "utf-8"));

  const voiceIdByCharacter: Record<string, string> = {};
  for (const c of characterData.characters) {
    voiceIdByCharacter[c.id] = c.voice.elevenLabsVoiceId;
  }

  const audioDir = path.join(outDir, "audio");
  await fs.mkdir(audioDir, { recursive: true });

  // scene.startFrame/durationFrames are GLOBAL (position in the full episode).
  // line.startFrame/durationFrames are LOCAL to their scene (Remotion re-bases
  // useCurrentFrame() to 0 at the start of each <Sequence>, so line timing must
  // match that same local coordinate space).
  let globalCursor = 0;
  const scenes: TimelineScene[] = [];

  for (let sceneIdx = 0; sceneIdx < story.scenes.length; sceneIdx++) {
    const scene = story.scenes[sceneIdx];
    const sceneStartFrame = globalCursor;
    const lines: TimelineLine[] = [];
    let sceneLocalCursor = 0;

    for (let lineIdx = 0; lineIdx < scene.lines.length; lineIdx++) {
      const line = scene.lines[lineIdx];
      const voiceId = voiceIdByCharacter[line.character];
      if (!voiceId) throw new Error(`No voice configured for character "${line.character}"`);

      console.log(`Synthesizing scene ${sceneIdx + 1} line ${lineIdx + 1}: ${line.character}: "${line.text}"`);
      const audioBuf = await synthesizeSpeech({ voiceId, text: line.text });
      const fileName = `scene${sceneIdx + 1}_line${lineIdx + 1}.mp3`;
      await fs.writeFile(path.join(audioDir, fileName), audioBuf);

      const durationSec = await mp3DurationSeconds(audioBuf);
      const durationFrames = Math.ceil(durationSec * FPS);

      lines.push({
        character: line.character,
        text: line.text,
        emotion: line.emotion,
        audioFile: path.join("audio", fileName),
        startFrame: sceneLocalCursor,
        durationFrames,
      });

      sceneLocalCursor += durationFrames + Math.round(GAP_BETWEEN_LINES_SEC * FPS);
    }

    const sceneDurationFrames = sceneLocalCursor;
    scenes.push({
      background: scene.background,
      sceneDirection: scene.sceneDirection,
      startFrame: sceneStartFrame,
      durationFrames: sceneDurationFrames,
      lines,
    });

    globalCursor = sceneStartFrame + sceneDurationFrames + Math.round(GAP_BETWEEN_SCENES_SEC * FPS);
  }

  const timeline: Timeline = {
    title: story.title,
    fps: FPS,
    totalDurationFrames: globalCursor,
    scenes,
  };

  const timelinePath = path.join(outDir, "timeline.json");
  await fs.writeFile(timelinePath, JSON.stringify(timeline, null, 2));
  console.log(`Timeline written: ${timelinePath} (${(globalCursor / FPS).toFixed(1)}s)`);
  return { timeline, outDir };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateVoiceoverForToday().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
