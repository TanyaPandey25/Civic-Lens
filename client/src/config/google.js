// The ID that Google gives this website for "Sign in with Google". It is
// public, not a secret, and must be the same in server/config/google.js.
// While it is empty, the Google button is not shown.
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
