import React from "react";
import { Composition } from "remotion";
import { StoryVideo } from "./StoryVideo";
import { Thumbnail } from "./Thumbnail";
import { EMPTY_TIMELINE, type Timeline } from "./timeline-types";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StoryVideo"
        component={StoryVideo}
        fps={30}
        width={1920}
        height={1080}
        durationInFrames={EMPTY_TIMELINE.totalDurationFrames}
        defaultProps={{ timeline: EMPTY_TIMELINE, hasMusicBed: false }}
        calculateMetadata={async ({ props }) => {
          const timeline = props.timeline as Timeline;
          return {
            durationInFrames: Math.max(timeline.totalDurationFrames, 1),
            fps: timeline.fps,
          };
        }}
      />
      <Composition
        id="Thumbnail"
        component={Thumbnail}
        fps={30}
        width={1280}
        height={720}
        durationInFrames={1}
        defaultProps={{ title: EMPTY_TIMELINE.title, mainCharacter: "chintu" }}
      />
    </>
  );
};
