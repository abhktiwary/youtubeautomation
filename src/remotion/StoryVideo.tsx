import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import type { Timeline } from "./timeline-types";
import { Scene } from "./Scene";

export const StoryVideo: React.FC<{ timeline: Timeline; hasMusicBed?: boolean }> = ({
  timeline,
  hasMusicBed = false,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {hasMusicBed && <Audio src={staticFile("music/cheerful_loop.mp3")} volume={0.12} loop />}

      {timeline.scenes.map((scene, i) => (
        <Sequence key={i} from={scene.startFrame} durationInFrames={scene.durationFrames}>
          <Scene scene={scene} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
