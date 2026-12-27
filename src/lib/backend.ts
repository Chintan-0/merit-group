/** True when the build was given BACKEND_URL (see next.config.ts). Without it the site runs as the demo. */
export const CONNECTED = process.env.CONNECTED === "1";
