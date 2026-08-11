import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import type { TimelineScene } from "./timeline-types";
import { Subtitles } from "./Subtitles";

const CHARACTER_SLOT_X: Record<string, number> = {
  chintu: 25,
  gudiya: 50,
  tommy: 75,
};

const TALK_FRAME_TOGGLE_EVERY = 5; // ~6 mouth flaps/sec at 30fps

/**
 * Rendered inside a <Sequence from={scene.startFrame}>, so useCurrentFrame() here
 * is already scene-local (0 at scene start) — matches TimelineLine.startFrame.
 */
export const Scene: React.FC<{ scene: TimelineScene }> = ({ scene }) => {
  const localFrame = useCurrentFrame();

  const activeLine = scene.lines.find(
    (line) => localFrame >= line.startFrame && localFrame < line.startFrame + line.durationFrames
  );

  const lastLineByCharacter = new Map<string, (typeof scene.lines)[number]>();
  for (const line of scene.lines) {
    if (line.startFrame <= localFrame) lastLineByCharacter.set(line.character, line);
  }

  const charactersOnStage = Array.from(new Set(scene.lines.map((l) => l.character)));

  // slow Ken Burns drift across the scene
  const zoom = interpolate(localFrame, [0, Math.max(scene.durationFrames, 1)], [1, 1.06], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <Img
          src={staticFile(`backgrounds/${scene.background}.png`)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      {charactersOnStage.map((characterId) => {
        const isSpeaking = activeLine?.character === characterId;
        const lastLine = lastLineByCharacter.get(characterId);
        let pose = "idle";
        if (isSpeaking) {
          const talkToggle = Math.floor(localFrame / TALK_FRAME_TOGGLE_EVERY) % 2 === 0;
          pose = talkToggle ? "talk1" : "talk2";
        } else if (lastLine) {
          pose = lastLine.emotion === "wave" ? "wave" : "idle";
        }

        return (
          <Img
            key={characterId}
            src={staticFile(`characters/${characterId}_${pose}.png`)}
            style={{
              position: "absolute",
              bottom: 0,
              left: `${CHARACTER_SLOT_X[characterId] ?? 50}%`,
              transform: "translateX(-50%)",
              height: "70%",
            }}
          />
        );
      })}

      {activeLine && <Subtitles speaker={activeLine.character} text={activeLine.text} />}

      {scene.lines.map((line, i) => (
        <Sequence key={i} from={line.startFrame} durationInFrames={line.durationFrames} layout="none">
          <Audio src={staticFile(line.audioFile)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
