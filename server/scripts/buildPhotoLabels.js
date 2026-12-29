// Turns the descriptions in vision/photoLabels.js into vectors. Run it with
// "npm run build-photo-labels" after changing one. Downloads the text half
// of the model (about 170 MB) into server/.models the first time.
const fs = require("fs");
const path = require("path");

const {
    OFFENSIVE_PHOTOS,
    PROBLEM_PHOTOS,
    UNRELATED_PHOTOS
} = require("../vision/photoLabels");

const MODEL = "Xenova/mobileclip_s0";

async function build() {
    const { AutoTokenizer, CLIPTextModelWithProjection } =
        await import("@huggingface/transformers");

    const options = { cache_dir: path.join(__dirname, "..", ".models") };
    const tokenizer = await AutoTokenizer.from_pretrained(MODEL, options);
    const model = await CLIPTextModelWithProjection.from_pretrained(MODEL, {
        ...options,
        dtype: "fp32"
    });

    const labels = [
        ...PROBLEM_PHOTOS,
        ...UNRELATED_PHOTOS.flatMap(item => item.labels),
        ...OFFENSIVE_PHOTOS.flatMap(item => item.labels)
    ];

    const { text_embeds: output } = await model(
        tokenizer(labels, { padding: "max_length", truncation: true })
    );

    const vectors = output.normalize().tolist().map(vector =>
        vector.map(value => Number(value.toFixed(5)))
    );

    const lines = labels.map((label, index) =>
        `${JSON.stringify(label)}:${JSON.stringify(vectors[index])}`
    );

    fs.writeFileSync(
        path.join(__dirname, "..", "vision", "photoLabels.json"),
        `{\n${lines.join(",\n")}\n}\n`
    );

    console.log(`Saved ${labels.length} descriptions.`);
}

build();
