import { google } from "googleapis";

export const YOUTUBE_OAUTH_SCOPES = ["https://www.googleapis.com/auth/youtube"];

export function getOAuth2Client(redirectUri: string) {
  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET are not set");
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function getAuthorizedYoutubeClient() {
  const refreshToken = process.env.YOUTUBE_REFRESH_TOKEN;
  if (!refreshToken) {
    throw new Error(
      "YOUTUBE_REFRESH_TOKEN is not set. Run `npm run youtube:auth` once to generate it (see README)."
    );
  }
  // redirect_uri is irrelevant once we already have a refresh token
  const oauth2Client = getOAuth2Client("http://localhost");
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  return google.youtube({ version: "v3", auth: oauth2Client });
}
