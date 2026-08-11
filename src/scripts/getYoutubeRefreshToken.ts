/**
 * ONE-TIME LOCAL SETUP SCRIPT — run this yourself on your own machine, not in CI.
 *
 * Walks through Google's OAuth consent flow for the YouTube channel you want to
 * upload to, then prints a refresh token. Paste that into .env (local) and into
 * your GitHub repo secrets (for the scheduled workflow) as YOUTUBE_REFRESH_TOKEN.
 *
 * Prerequisite: a Google Cloud project with "YouTube Data API v3" enabled and an
 * OAuth client of type "Desktop app" (YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET in .env).
 *
 * Usage: npm run youtube:auth
 */
import "dotenv/config";
import http from "node:http";
import { URL } from "node:url";
import { getOAuth2Client, YOUTUBE_OAUTH_SCOPES } from "./lib/youtube.js";

const PORT = 8991;
const REDIRECT_URI = `http://localhost:${PORT}/oauth2callback`;

async function main() {
  const oauth2Client = getOAuth2Client(REDIRECT_URI);

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent", // forces a refresh_token to be issued even on repeat runs
    scope: YOUTUBE_OAUTH_SCOPES,
  });

  console.log("\n1. Open this URL and sign in with the Google account that owns your YouTube channel:\n");
  console.log(authUrl);
  console.log("\n2. Approve access. You'll be redirected back here automatically.\n");

  const code: string = await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      if (!req.url) return;
      const url = new URL(req.url, `http://localhost:${PORT}`);
      const code = url.searchParams.get("code");
      const error = url.searchParams.get("error");

      if (error) {
        res.end(`Authorization failed: ${error}. You can close this tab.`);
        server.close();
        reject(new Error(error));
        return;
      }
      if (code) {
        res.end("Authorization successful! You can close this tab and return to the terminal.");
        server.close();
        resolve(code);
      }
    });
    server.listen(PORT);
  });

  const { tokens } = await oauth2Client.getToken(code);
  if (!tokens.refresh_token) {
    throw new Error(
      "No refresh_token returned. If you've authorized this app before, revoke access at " +
        "https://myaccount.google.com/permissions and run this script again."
    );
  }

  console.log("\nSuccess! Add this to your .env and to your GitHub repo secrets:\n");
  console.log(`YOUTUBE_REFRESH_TOKEN=${tokens.refresh_token}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
