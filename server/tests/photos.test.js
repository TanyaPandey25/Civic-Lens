const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const sharp = require("sharp");

const Photo = require("../models/Photo");
const {
    UnreadablePhotoError,
    inspectPhotos
} = require("../services/photoService");

let savedFingerprints = [];

// These tests run without a database
Photo.find = () => ({
    select: () => ({
        lean: async () =>
            savedFingerprints.map(fingerprint => ({ fingerprint }))
    })
});

const noise = (width, height) =>
    sharp({
        create: {
            width,
            height,
            channels: 3,
            background: "#808080",
            noise: { type: "gaussian", mean: 128, sigma: 60 }
        }
    });

const inspect = (...buffers) =>
    inspectPhotos(buffers.map(buffer => ({ buffer })), "broken chair");

let picture;

before(async () => {
    // Coarse blocks, which survive compression like the shapes in a photo
    const blocks = await noise(16, 16).png().toBuffer();

    picture = await sharp(blocks)
        .resize(2400, 1800, { fit: "fill" })
        .jpeg()
        .toBuffer();
});

test("a large photo is shrunk", async () => {
    const [photo] = await inspect(picture);
    const { width, format } = await sharp(photo.data).metadata();

    assert.equal(width, 1280);
    assert.equal(format, "jpeg");
});

test("a file that is not a photo is refused", async () => {
    await assert.rejects(
        inspect(Buffer.from("not a photo")),
        UnreadablePhotoError
    );
});

test("a blank photo is questioned", async () => {
    const black = await sharp({
        create: { width: 800, height: 600, channels: 3, background: "#050505" }
    }).jpeg().toBuffer();

    const [photo] = await inspect(black);
    assert.match(photo.warning, /blank/);
});

test("a tiny picture is questioned", async () => {
    const [photo] = await inspect(
        await sharp(picture).resize(120, 90).jpeg().toBuffer()
    );

    assert.match(photo.warning, /too small/);
});

test("a photo attached twice is questioned", async () => {
    const copy = await sharp(picture)
        .resize(900)
        .jpeg({ quality: 40 })
        .toBuffer();

    const [, second] = await inspect(picture, copy);
    assert.match(second.warning, /attached twice/);
});

test("a photo from another report is questioned", async () => {
    const [saved] = await inspect(picture);

    savedFingerprints = [saved.fingerprint];
    const [photo] = await inspect(picture);
    savedFingerprints = [];

    assert.match(photo.warning, /another report/);
});

test("an old photo is questioned", async () => {
    const old = await sharp(picture)
        .withExif({ IFD2: { DateTimeOriginal: "2023:03:04 10:00:00" } })
        .jpeg()
        .toBuffer();

    const [photo] = await inspect(old);
    assert.match(photo.warning, /4 March 2023/);
});

test("an ordinary photo is not called offensive", async () => {
    const [photo] = await inspect(picture);

    assert.equal(photo.isOffensive, false);
});
