# Chintu Aur Dost — Daily Henglish Kids Show (AI-automated)

Fully automated pipeline that writes, voices, animates, and uploads one new
Henglish (Hindi+English) preschool story episode per day, starring a **fixed**
cast (Chintu, Gudiya, Tommy) so the channel looks consistent day to day — the
same approach real "kids-show automation" channels use, rather than trying to
get an AI video model to redraw consistent characters from scratch every day.

## How it works

```
generateStory        -> Claude writes today's script (structured JSON, fixed cast)
generateVoiceover     -> ElevenLabs TTS per line -> data/output/<date>/audio/*.mp3
renderVideo           -> Remotion composites backgrounds + character poses + subtitles
                          + audio into output/<date>/video.mp4
renderThumbnail       -> Remotion renders output/<date>/thumbnail.png
uploadToYoutube        -> YouTube Data API v3 upload (skipped unless PUBLISH_TO_YOUTUBE=true)
```

`npm run pipeline:daily` runs all five steps in order. `.github/workflows/daily-video.yml`
runs that same pipeline on a schedule in GitHub Actions, so it works even when your
laptop is off.

Character and background art is **generated once** (`npm run characters:generate`)
and reused forever — that's what keeps Chintu/Gudiya/Tommy looking the same in
every episode. The daily job never regenerates art.

## One-time setup (do this before the daily automation can run)

### 1. Install dependencies
```bash
npm install
```

### 2. Get API keys and fill in `.env`
```bash
cp .env.example .env
```
- **`ANTHROPIC_API_KEY`** — from https://console.anthropic.com (story writing)
- **`ELEVENLABS_API_KEY`** — from https://elevenlabs.io (Henglish voiceover; the
  `eleven_multilingual_v2` model handles Hindi-English code-switching well)
- **`OPENAI_API_KEY`** — from https://platform.openai.com (one-time character/background art)

### 3. Pick/clone 3 voices in ElevenLabs
Create or choose a voice for Chintu, Gudiya, and Tommy in the ElevenLabs voice
library, then paste each Voice ID into `data/characters.json`
(`characters[].voice.elevenLabsVoiceId`) — replacing the `REPLACE_WITH_VOICE_ID`
placeholders.

### 4. Generate the character & background art (one time)
```bash
npm run characters:generate
```
This writes PNGs to `public/characters/` and `public/backgrounds/`. **Open and
review them** — kids' show art directly affects watch time/trust. Re-run with
`-- --force` to regenerate everything, or hand-edit `POSE_PROMPTS` in
`src/scripts/generateCharacterAssets.ts` and re-run for just the poses you don't like.
If you'd rather use a human illustrator or Midjourney/Leonardo instead of OpenAI's
image API, just drop correctly-named PNGs directly into `public/characters/` and
`public/backgrounds/` yourself (see `data/characters.json` for the required filenames)
and skip this script.

### 5. Add background music
Drop two royalty-free loops at:
- `public/music/cheerful_loop.mp3`
- `public/music/calm_loop.mp3`

(YouTube Audio Library, Pixabay Music, or Epidemic Sound are safe royalty-free sources —
using copyrighted music on a monetized/public channel risks a claim or strike.)

### 6. Set up YouTube upload credentials
1. In [Google Cloud Console](https://console.cloud.google.com), create a project,
   enable **YouTube Data API v3**, then create an OAuth client of type **Desktop app**.
   Put its client ID/secret into `.env` as `YOUTUBE_CLIENT_ID` / `YOUTUBE_CLIENT_SECRET`.
2. Run the one-time local auth flow (opens a browser, you sign in as the channel owner):
   ```bash
   npm run youtube:auth
   ```
   Paste the printed `YOUTUBE_REFRESH_TOKEN` into `.env`.

### 7. Test one full episode locally, without publishing
```bash
PUBLISH_TO_YOUTUBE=false npm run pipeline:daily
```
Watch `output/<today>/video.mp4`. Iterate on `data/characters.json` (tone, cast,
backgrounds) and the prompts in `src/scripts/lib/anthropic.ts` until you're happy.

### 8. Wire up the daily cloud automation
In your GitHub repo → Settings → Secrets and variables → Actions, add:
`ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`, `YOUTUBE_CLIENT_ID`,
`YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN`.

Push this repo (character art, backgrounds, and music must be **committed** —
they're the one-time assets the daily job reuses). The workflow runs daily at
09:00 IST. Trigger it manually first from the Actions tab (**Run workflow**,
leave "publish" unchecked) to confirm a full cloud run renders correctly before
letting the scheduled run actually publish (scheduled runs default to
`PUBLISH_TO_YOUTUBE=true` — see `.github/workflows/daily-video.yml`).

## Important things to know before you scale this up

- **"Made for kids" compliance**: the upload script sets
  `selfDeclaredMadeForKids: true`, which is legally required for children's
  content in most jurisdictions (COPPA in the US, similar rules elsewhere).
  This automatically disables personalized ads, comments, and some other
  features on every video — that's expected, not a bug.
- **YouTube's reused/repetitive content policy**: channels that publish
  formulaic, mass-produced content can be limited or fully demonetized under
  YouTube's "inauthentic content" policy. Giving Claude real creative range in
  `src/scripts/lib/anthropic.ts` (varied plots/settings/lessons, not just
  mad-libs on one template) and reviewing episodes periodically matters for
  long-term monetization eligibility, not just for content quality.
- **Original characters only**: `data/characters.json` deliberately describes
  original characters (Chintu/Gudiya/Tommy), not Cocomelon's actual characters,
  music, or branding — copying those would be a copyright/trademark problem.
  Treat Cocomelon as a *format* reference (daily short preschool episodes, fixed
  cast, simple lessons), not something to imitate visually or audibly.
- **Cost per episode** (rough, pay-as-you-go pricing, verify current rates
  yourself): a few cents of Claude usage, ElevenLabs TTS billed per character
  (a ~4 minute episode is a few thousand characters), and GitHub Actions minutes
  (free tier covers a daily few-minute job easily). Character/background art is
  a one-time cost, not a daily one.
- **First real audit before going fully public**: keep `YOUTUBE_PRIVACY_STATUS=private`
  (or run with `publish=false`) until you've watched several full episodes and are
  confident in tone, pacing, and pronunciation — Henglish TTS quality varies by voice.

## Repo layout
```
data/characters.json        Fixed show bible: cast, personalities, backgrounds, music
public/characters/          Generated character pose PNGs (committed, reused daily)
public/backgrounds/         Generated background PNGs (committed, reused daily)
public/music/               Background music loops (you supply)
src/remotion/                Video composition (React components Remotion renders to mp4)
src/scripts/                 Node pipeline scripts (story, voiceover, render, upload)
output/<date>/               Per-day generated story.json, timeline.json, audio, video, thumbnail
.github/workflows/           Daily scheduled GitHub Actions run
```
