const sharp = require("sharp");

const Photo = require("../models/Photo");
const { translateKannada } = require("../nlp/kannada");
const { isExplicit } = require("../vision/explicitModel");
const { findWrongSubject } = require("../vision/photoModel");

const PHOTO_PATH = "/api/photos/";

const MAX_SIDE = 1280;
const MIN_SIDE = 200;

// Below this much variation a photo is one flat colour
const BLANK_CONTRAST = 5;

// Fingerprints are 256 bits. Copies of a photo differ in only a few.
const FINGERPRINT_SIZE = 16;
const MAX_DIFFERENT_BITS = 20;

const OLD_PHOTO_DAYS = 30;
const MODEL_TIMEOUT = 20 * 1000;

// The hosting plan has little memory
sharp.cache(false);
sharp.concurrency(1);

class UnreadablePhotoError extends Error {}

// Records whether each pixel is brighter than the one beside it. Resizing or
// compressing a photo barely changes the result.
const getFingerprint = async (image) => {
    const pixels = await sharp(image)
        .greyscale()
        .resize(FINGERPRINT_SIZE + 1, FINGERPRINT_SIZE, { fit: "fill" })
        .raw()
        .toBuffer();

    const bytes = Buffer.alloc((FINGERPRINT_SIZE * FINGERPRINT_SIZE) / 8);

    for (let row = 0; row < FINGERPRINT_SIZE; row++) {
        for (let column = 0; column < FINGERPRINT_SIZE; column++) {
            const position = row * (FINGERPRINT_SIZE + 1) + column;

            if (pixels[position] > pixels[position + 1]) {
                const bit = row * FINGERPRINT_SIZE + column;
                bytes[bit >> 3] |= 1 << (bit & 7);
            }
        }
    }

    return bytes.toString("hex");
};

const countDifferentBits = (a, b) => {
    const first = Buffer.from(a, "hex");
    const second = Buffer.from(b, "hex");

    if (first.length !== second.length) return Infinity;

    let count = 0;

    for (let index = 0; index < first.length; index++) {
        let difference = first[index] ^ second[index];

        while (difference) {
            count += difference & 1;
            difference >>= 1;
        }
    }

    return count;
};

const looksLike = (fingerprint) => (other) =>
    countDifferentBits(fingerprint, other) <= MAX_DIFFERENT_BITS;

// The day a camera saved in the photo. Many apps remove it.
const getDateTaken = (exif) => {
    const match = exif
        ?.toString("latin1")
        .match(/(20\d\d):(\d\d):(\d\d) \d\d:\d\d:\d\d/);

    return match ? new Date(+match[1], match[2] - 1, +match[3]) : null;
};

// Give up on a model rather than keep a student waiting
const withTimeout = (promise) =>
    Promise.race([
        promise,
        new Promise(resolve =>
            setTimeout(resolve, MODEL_TIMEOUT, null).unref()
        )
    ]);

// Shrinks a photo, turns it upright and removes hidden details such as the
// place it was taken
const preparePhoto = async (file) => {
    try {
        const source = sharp(file, { limitInputPixels: 60e6 });
        const metadata = await source.metadata();

        const data = await source
            .rotate()
            .resize(MAX_SIDE, MAX_SIDE, {
                fit: "inside",
                withoutEnlargement: true
            })
            .flatten({ background: "#FFFFFF" })
            .jpeg({ quality: 78, mozjpeg: true })
            .toBuffer();

        return { data, metadata };
    } catch {
        throw new UnreadablePhotoError(
            "One of the photos could not be opened. Please choose another."
        );
    }
};

// The answer of a photo model, or null when it fails or takes too long
const ask = (answer) =>
    withTimeout(
        answer.catch(error => {
            console.error("Photo check failed:", error.message);
            return null;
        })
    );

// Why a photo may not show the reported problem, or null when it seems fine
const findProblem = async (photo, { subject, knownFingerprints, earlier }) => {
    const { data, metadata, fingerprint } = photo;

    const { channels } = await sharp(data).stats();

    if (channels.every(channel => channel.stdev < BLANK_CONTRAST)) {
        return "This photo is blank or completely dark.";
    }

    if (Math.min(metadata.width, metadata.height) < MIN_SIDE) {
        return "This picture is too small to show the problem clearly.";
    }

    if (earlier.some(looksLike(fingerprint))) {
        return "This photo is attached twice.";
    }

    if (knownFingerprints.some(looksLike(fingerprint))) {
        return "This photo was already used in another report.";
    }

    const dateTaken = getDateTaken(metadata.exif);

    if (
        dateTaken &&
        Date.now() - dateTaken > OLD_PHOTO_DAYS * 24 * 60 * 60 * 1000
    ) {
        const day = dateTaken.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

        return `This photo was taken on ${day}, so it may be out of date.`;
    }

    return subject
        ? `This looks like ${subject}, not a campus problem.`
        : null;
};

// Looks at what a photo shows. "warning" says why it may be false, and
// "isOffensive" that it breaks the community guidelines.
const checkPhoto = async (photo, description, context) => {
    if (await ask(isExplicit(photo.data))) {
        return {
            isOffensive: true,
            warning: "This photo may show nudity or something sexual."
        };
    }

    const wrong = await ask(
        findWrongSubject(photo.data, translateKannada(description))
    );

    if (wrong?.isOffensive) {
        return {
            isOffensive: true,
            warning: `This photo may show ${wrong.subject}.`
        };
    }

    return {
        isOffensive: false,
        warning: await findProblem(photo, {
            ...context,
            subject: wrong?.subject
        })
    };
};

// Prepares the uploaded photos and looks for false or offensive ones. Photos
// are handled one at a time to keep memory use low.
const inspectPhotos = async (files, description) => {
    const known = await Photo.find().select("fingerprint").lean();
    const knownFingerprints = known.map(photo => photo.fingerprint);
    const photos = [];

    for (const file of files) {
        const photo = await preparePhoto(file.buffer);

        photo.fingerprint = await getFingerprint(photo.data);

        const result = await checkPhoto(photo, description, {
            knownFingerprints,
            earlier: photos.map(item => item.fingerprint)
        });

        photos.push({ ...photo, ...result });
    }

    return photos;
};

// Saves the photos and returns the address of each one
const savePhotos = async (photos) => {
    const saved = await Photo.insertMany(
        photos.map(({ data, fingerprint }) => ({
            data,
            fingerprint,
            contentType: "image/jpeg"
        }))
    );

    return saved.map(photo => `${PHOTO_PATH}${photo._id}`);
};

const isSavedPhoto = (imageUrl) => imageUrl.startsWith(PHOTO_PATH);

const deletePhotos = (imageUrls) =>
    Photo.deleteMany({
        _id: {
            $in: imageUrls
                .filter(isSavedPhoto)
                .map(imageUrl => imageUrl.slice(PHOTO_PATH.length))
        }
    });

module.exports = {
    UnreadablePhotoError,
    deletePhotos,
    inspectPhotos,
    isSavedPhoto,
    savePhotos
};
