// Public values only. They are compiled into the browser bundle, so never put secrets here.
// Next.js inlines NEXT_PUBLIC_* at build time, so each variable must be read by its full name.
export const config = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "",
  cognitoRegion: process.env.NEXT_PUBLIC_COGNITO_REGION ?? "us-east-1",
  cognitoClientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID ?? "",
};
