import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";

export const Thumbnail: React.FC<{ title: string; mainCharacter: string }> = ({ title, mainCharacter }) => {
  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(135deg, #FFD166 0%, #FF6B6B 50%, #4ECDC4 100%)",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Img
        src={staticFile(`characters/${mainCharacter}_happy.png`)}
        style={{ position: "absolute", right: 40, bottom: 0, height: "95%" }}
      />
      <div
        style={{
          position: "absolute",
          top: 60,
          left: 60,
          maxWidth: "60%",
          fontFamily: "sans-serif",
          fontWeight: 900,
          fontSize: 72,
          color: "white",
          textShadow: "0 6px 0 rgba(0,0,0,0.25)",
          lineHeight: 1.1,
        }}
      >
        {title}
      </div>
    </AbsoluteFill>
  );
};
