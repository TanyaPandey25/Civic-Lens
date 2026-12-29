// The ID that Google gives this website for "Sign in with Google". It is
// public, not a secret, and must be the same in client/src/config/google.js.
// While it is empty, signing in with Google is switched off.
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";

module.exports = { GOOGLE_CLIENT_ID };
