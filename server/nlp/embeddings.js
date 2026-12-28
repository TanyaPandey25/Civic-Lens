// Turns text into vectors that capture its meaning, using a small language
// model that runs inside this server. No outside service sees the reports.
const path = require("path");

const MODEL = "Xenova/all-MiniLM-L6-v2";
const CACHE_DIR = path.join(__dirname, "..", ".models");
const RETRY_DELAY = 5 * 60 * 1000;
const MAX_CACHE_SIZE = 2000;

const cache = new Map();

let extractor = null;
let retryAt = 0;

const loadModel = () => {
    if (!extractor && Date.now() >= retryAt) {
        extractor = import("@huggingface/transformers")
            .then(({ pipeline }) =>
                pipeline("feature-extraction", MODEL, {
                    dtype: "q8",
                    cache_dir: CACHE_DIR
                })
            )
            .catch(error => {
                console.error("Language model unavailable:", error.message);
                extractor = null;
                retryAt = Date.now() + RETRY_DELAY;
                return null;
            });
    }

    return extractor;
};

// Returns the vector for a text, or null when the model is not available
const embed = async (text) => {
    const key = String(text || "").trim();

    if (cache.has(key)) return cache.get(key);

    const model = await loadModel();

    if (!model) return null;

    const output = await model(key, { pooling: "mean", normalize: true });
    const vector = Array.from(output.data);

    if (cache.size >= MAX_CACHE_SIZE) cache.clear();
    cache.set(key, vector);

    return vector;
};

// The vectors have length 1, so their dot product is the cosine similarity
const cosineSimilarity = (a, b) =>
    a.reduce((sum, value, index) => sum + value * b[index], 0);

module.exports = { cosineSimilarity, embed, loadModel };
