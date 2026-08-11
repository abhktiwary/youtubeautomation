import React from "react";

export const Subtitles: React.FC<{ speaker: string; text: string }> = ({ speaker, text }) => {
  if (!text) return null;
  return (
    <div
      style={{
        position: "absolute",
        bottom: 90,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        padding: "0 120px",
      }}
    >
      <div
        style={{
          background: "rgba(0,0,0,0.65)",
          borderRadius: 24,
          padding: "16px 32px",
          maxWidth: "80%",
          textAlign: "center",
        }}
      >
        <div style={{ color: "#FFD700", fontFamily: "sans-serif", fontWeight: 800, fontSize: 28, marginBottom: 4 }}>
          {speaker}
        </div>
        <div style={{ color: "white", fontFamily: "sans-serif", fontWeight: 700, fontSize: 40, lineHeight: 1.3 }}>
          {text}
        </div>
      </div>
    </div>
  );
};
