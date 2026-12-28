// VITE_API_URL wins when it is set. Otherwise use the local server while
// developing and the hosted backend in production builds.
export const API =
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV
        ? "http://localhost:5000/api"
        : "https://civiclens-backend-oru7.onrender.com/api");

const SERVER_URL = API.replace(/\/api\/?$/, "");

// Uploaded images are stored as server paths; hosted images are full URLs.
export const resolveImageUrl = (path) =>
    /^https?:\/\//.test(path) ? path : `${SERVER_URL}${path}`;
