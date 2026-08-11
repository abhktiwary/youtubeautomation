import Anthropic from "@anthropic-ai/sdk";

export interface StoryLine {
  character: "chintu" | "gudiya" | "tommy";
  text: string;
  emotion: "idle" | "happy" | "surprised" | "excited" | "sad" | "wave";
}

export interface StoryScene {
  background: string;
  sceneDirection: string;
  lines: StoryLine[];
}

export interface StoryEpisode {
  title: string;
  youtubeDescription: string;
  tags: string[];
  moralOfTheStory: string;
  scenes: StoryScene[];
}

const STORY_TOOL_SCHEMA = {
  name: "submit_episode",
  description: "Submit today's finished episode script.",
  input_schema: {
    type: "object" as const,
    additionalProperties: false,
    required: ["title", "youtubeDescription", "tags", "moralOfTheStory", "scenes"],
    properties: {
      title: { type: "string", description: "Catchy YouTube title, under 70 characters, Henglish is fine" },
      youtubeDescription: { type: "string", description: "2-4 sentence YouTube video description" },
      tags: { type: "array", items: { type: "string" }, minItems: 5, maxItems: 15 },
      moralOfTheStory: { type: "string", description: "One sentence, the simple lesson kids take away" },
      scenes: {
        type: "array",
        minItems: 3,
        maxItems: 8,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["background", "sceneDirection", "lines"],
          properties: {
            background: {
              type: "string",
              enum: ["home_living_room", "backyard_garden", "park", "school_classroom", "beach"],
            },
            sceneDirection: { type: "string", description: "One line describing what happens visually in this scene" },
            lines: {
              type: "array",
              minItems: 1,
              maxItems: 12,
              items: {
                type: "object",
                additionalProperties: false,
                required: ["character", "text", "emotion"],
                properties: {
                  character: { type: "string", enum: ["chintu", "gudiya", "tommy"] },
                  text: {
                    type: "string",
                    description:
                      "Spoken dialogue line in Henglish (Hindi+English code-switched, Roman script, preschool-simple vocabulary, one short sentence)",
                  },
                  emotion: {
                    type: "string",
                    enum: ["idle", "happy", "surprised", "excited", "sad", "wave"],
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

export async function generateEpisode(params: {
  showBible: unknown;
  previousTitles: string[];
}): Promise<StoryEpisode> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");

  const client = new Anthropic({ apiKey });

  const message = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5",
    max_tokens: 4096,
    system:
      "You write short, gentle, preschool-safe daily episodes for a Henglish (Hindi-English code-switched) " +
      "kids YouTube show. The cast, world, and art style are FIXED — never invent new named characters or change " +
      "personalities. Keep dialogue extremely simple (ages 2-5), positive, non-scary, with one small kindness/curiosity " +
      "lesson per episode. Avoid anything resembling other existing kids' shows' plots, songs, or characters.",
    tools: [STORY_TOOL_SCHEMA],
    tool_choice: { type: "tool", name: "submit_episode" },
    messages: [
      {
        role: "user",
        content:
          `Show bible (fixed cast, backgrounds, tone):\n${JSON.stringify(params.showBible, null, 2)}\n\n` +
          `Titles already used, do not repeat the plot: ${JSON.stringify(params.previousTitles)}\n\n` +
          `Write today's brand-new episode.`,
      },
    ],
  });

  const toolUse = message.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Claude did not return a structured episode");
  }
  return toolUse.input as StoryEpisode;
}
