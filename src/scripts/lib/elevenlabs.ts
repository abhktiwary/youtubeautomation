const ELEVENLABS_API_BASE = "https://api.elevenlabs.io/v1";

export async function synthesizeSpeech(params: {
  voiceId: string;
  text: string;
}): Promise<Buffer> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) throw new Error("ELEVENLABS_API_KEY is not set");
  if (params.voiceId.startsWith("REPLACE_")) {
    throw new Error(
      `Character voice is still a placeholder ("${params.voiceId}"). ` +
        `Create/pick a voice in ElevenLabs and paste its Voice ID into data/characters.json.`
    );
  }

  const res = await fetch(`${ELEVENLABS_API_BASE}/text-to-speech/${params.voiceId}`, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text: params.text,
      model_id: process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2",
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
  });

  if (!res.ok) {
    throw new Error(`ElevenLabs TTS failed (${res.status}): ${await res.text()}`);
  }

  return Buffer.from(await res.arrayBuffer());
}
