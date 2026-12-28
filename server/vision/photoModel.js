// Compares photos with the descriptions in photoLabels.js, using a small
// image model that runs inside this server. No outside service sees them.
const path = require("path");
const sharp = require("sharp");

const { PROBLEM_PHOTOS, UNRELATED_PHOTOS } = require("./photoLabels");
const LABEL_VECTORS = require("./photoLabels.json");

const MODEL = "Xenova/mobileclip_s0";
const CACHE_DIR = path.join(__dirname, "..", ".models");
const IMAGE_SIZE = 256;
const RETRY_DELAY = 5 * 60 * 1000;

// Share of the match that must go to unrelated subjects before a photo is
// questioned. High, because doubting an honest student is the worse mistake.
const UNRELATED_THRESHOLD = 0.8;

// How strongly the model separates close scores (fixed during its training)
const SCORE_SCALE = 100;

let model = null;
let retryAt = 0;

const loadPhotoModel = () => {
    if (!model && Date.now() >= retryAt) {
        model = import("@huggingface/transformers")
            .then(async ({ CLIPVisionModelWithProjection, Tensor }) => ({
                vision: await CLIPVisionModelWithProjection.from_pretrained(
                    MODEL,
                    { dtype: "fp16", cache_dir: CACHE_DIR }
                ),
                Tensor
            }))
            .catch(error => {
                console.error("Photo model unavailable:", error.message);
                model = null;
                retryAt = Date.now() + RETRY_DELAY;
                return null;
            });
    }

    return model;
};

// Red, green and blue values from 0 to 1, one colour after the other
const readPixels = async (image) => {
    const { data } = await sharp(image)
        .resize(IMAGE_SIZE, IMAGE_SIZE, { fit: "cover" })
        .toColourspace("srgb")
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

    const pixelCount = IMAGE_SIZE * IMAGE_SIZE;
    const pixels = new Float32Array(pixelCount * 3);

    for (let index = 0; index < pixelCount; index++) {
        for (let colour = 0; colour < 3; colour++) {
            pixels[colour * pixelCount + index] =
                data[index * 3 + colour] / 255;
        }
    }

    return pixels;
};

const embedPhoto = async (image) => {
    const loaded = await loadPhotoModel();

    if (!loaded) return null;

    const { vision, Tensor } = loaded;

    const { image_embeds: output } = await vision({
        pixel_values: new Tensor(
            "float32",
            await readPixels(image),
            [1, 3, IMAGE_SIZE, IMAGE_SIZE]
        )
    });

    const length = Math.hypot(...output.data);

    return Array.from(output.data, value => value / length);
};

// The unrelated subject a photo shows, such as "food", or null when the
// photo could show the problem in the description
const findUnrelatedSubject = async (image, description = "") => {
    const photo = await embedPhoto(image);

    if (!photo) return null;

    const weigh = (label) => {
        const similarity = LABEL_VECTORS[label].reduce(
            (sum, value, index) => sum + value * photo[index],
            0
        );

        return Math.exp(SCORE_SCALE * similarity);
    };

    const totalOf = (labels) =>
        labels.reduce((sum, label) => sum + weigh(label), 0);

    let fitting = totalOf(PROBLEM_PHOTOS);
    let unrelated = 0;
    let best = { weight: 0, subject: null };

    for (const { subject, labels, relevantWhen } of UNRELATED_PHOTOS) {
        const weight = totalOf(labels);

        if (relevantWhen.test(description)) {
            fitting += weight;
            continue;
        }

        unrelated += weight;
        if (weight > best.weight) best = { weight, subject };
    }

    return unrelated / (unrelated + fitting) > UNRELATED_THRESHOLD
        ? best.subject
        : null;
};

module.exports = { findUnrelatedSubject, loadPhotoModel, MODEL };
