// Recognises nudity and sexual photos with a small model that runs inside
// this server. No outside service sees the photos.
//
// Model: Marqo/nsfw-image-detection-384 (Apache 2.0), as exported by ICIJ.
// One exact version is downloaded, and its checksum is compared, so the file
// can not be swapped for another one.
const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");

const MODEL_URL =
    "https://huggingface.co/ICIJ/nsfw-image-detection-384-onnx/resolve/" +
    "4f63fac119fb24a9d98393e57549b1427530ca52/marqo-nsfw-384.onnx";
const CHECKSUM =
    "50256dde930a4ceeb8953246ba7345158e02cc0a201a173402ab3e6e3a76f40a";

const MODEL_FILE = path.join(
    __dirname, "..", ".models", "explicit-photos.onnx"
);

const IMAGE_SIZE = 384;
const RETRY_DELAY = 5 * 60 * 1000;

// Photos of campus problems score below 0.1. Beach photos and close-ups of
// skin can reach 0.7.
const EXPLICIT_THRESHOLD = 0.7;

let session = null;
let retryAt = 0;

const isIntact = (file) =>
    crypto.createHash("sha256").update(file).digest("hex") === CHECKSUM;

const readModel = async () => {
    const saved = await fs.readFile(MODEL_FILE).catch(() => null);

    if (saved && isIntact(saved)) return saved;

    const response = await fetch(MODEL_URL);

    if (!response.ok) throw new Error(`Download failed: ${response.status}`);

    const file = Buffer.from(await response.arrayBuffer());

    if (!isIntact(file)) throw new Error("The download was damaged");

    await fs.mkdir(path.dirname(MODEL_FILE), { recursive: true });
    await fs.writeFile(MODEL_FILE, file);

    return file;
};

const loadExplicitModel = () => {
    if (!session && Date.now() >= retryAt) {
        session = readModel()
            .then(file =>
                require("onnxruntime-node").InferenceSession.create(file, {
                    // The hosting plan has little memory and processor time
                    enableCpuMemArena: false,
                    intraOpNumThreads: 1
                })
            )
            .catch(error => {
                console.error("Explicit photo model unavailable:", error.message);
                session = null;
                retryAt = Date.now() + RETRY_DELAY;
                return null;
            });
    }

    return session;
};

// Red, green and blue values from -1 to 1, one colour after the other
const readPixels = async (image) => {
    const data = await sharp(image)
        .resize(IMAGE_SIZE, IMAGE_SIZE, { fit: "cover" })
        .toColourspace("srgb")
        .removeAlpha()
        .raw()
        .toBuffer();

    const pixelCount = IMAGE_SIZE * IMAGE_SIZE;
    const pixels = new Float32Array(pixelCount * 3);

    for (let index = 0; index < pixelCount; index++) {
        for (let colour = 0; colour < 3; colour++) {
            pixels[colour * pixelCount + index] =
                data[index * 3 + colour] / 127.5 - 1;
        }
    }

    return pixels;
};

// Whether a photo is explicit. False when the model is not available.
const isExplicit = async (image) => {
    const model = await loadExplicitModel();

    if (!model) return false;

    const { Tensor } = require("onnxruntime-node");

    const { logits } = await model.run({
        pixel_values: new Tensor(
            "float32",
            await readPixels(image),
            [1, 3, IMAGE_SIZE, IMAGE_SIZE]
        )
    });

    const [explicit, ordinary] = logits.data;

    return 1 / (1 + Math.exp(ordinary - explicit)) > EXPLICIT_THRESHOLD;
};

module.exports = { isExplicit, loadExplicitModel };
