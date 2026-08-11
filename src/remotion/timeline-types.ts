export interface TimelineLine {
  character: string;
  text: string;
  emotion: string;
  audioFile: string;
  startFrame: number;
  durationFrames: number;
}

export interface TimelineScene {
  background: string;
  sceneDirection: string;
  startFrame: number;
  durationFrames: number;
  lines: TimelineLine[];
}

export interface Timeline {
  title: string;
  fps: number;
  totalDurationFrames: number;
  scenes: TimelineScene[];
}

export const EMPTY_TIMELINE: Timeline = {
  title: "Untitled",
  fps: 30,
  totalDurationFrames: 90,
  scenes: [],
};
