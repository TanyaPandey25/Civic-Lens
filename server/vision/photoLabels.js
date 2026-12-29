// What a photo is compared with. Each description was turned into a vector
// by scripts/buildPhotoLabels.js and saved in photoLabels.json, so the
// server only has to load the image half of the model.
// After changing a description, run "npm run build-photo-labels".

const PROBLEM_PHOTOS = [
    "a photo of damaged furniture",
    "a photo of a broken chair",
    "a photo of a water leak",
    "a photo of a stained ceiling",
    "a photo of a cracked wall",
    "a photo of an electrical socket",
    "a photo of loose electrical wires",
    "a photo of a dirty toilet",
    "a photo of garbage and litter",
    "a photo of a broken window",
    "a photo of a broken door",
    "a photo of a classroom",
    "a photo of a computer or projector",
    "a photo of a ceiling fan",
    "a photo of a light fixture",
    "a photo of a corridor or staircase",
    "a photo of broken floor tiles",
    "a photo of a pipe or tap",
    "a photo of smoke or fire in a building",
    "a photo of a flooded floor",
    "a photo of an air conditioner",
    "a photo of a building"
];

// Matches any of the words, also in plural. "faint*" matches every word that
// starts with "faint".
const words = (list) =>
    new RegExp(
        `\\b(${list
            .split(" ")
            .map(word =>
                word.endsWith("*") ? `${word.slice(0, -1)}\\w*` : `${word}s?`
            )
            .join("|")})\\b`,
        "i"
    );

// Subjects that rarely show a campus problem. "relevantWhen" lists words in
// the report that make the subject fit after all, such as a stray dog.
const UNRELATED_PHOTOS = [
    {
        subject: "people",
        labels: [
            "a selfie",
            "a portrait of a person",
            "a photo of a group of friends posing"
        ],
        relevantWhen: words(
            "person people man men woman women boy girl student staff " +
            "crowd faint* unconscious collaps* injur* hurt bleed* " +
            "fight* attack* stranger intruder trapped stuck ragging " +
            "harass*"
        )
    },
    {
        subject: "an animal",
        labels: [
            "a photo of a cat",
            "a photo of a dog",
            "a photo of an animal"
        ],
        relevantWhen: words(
            "animal dog cat snake monkey rat mouse mice rodent bird " +
            "pigeon bee wasp insect lizard cockroach pest cow bitten " +
            "bite"
        )
    },
    {
        subject: "food",
        labels: ["a photo of food on a plate"],
        relevantWhen: words(
            "food canteen cafeteria mess meal lunch breakfast dinner " +
            "snack hygien*"
        )
    },
    {
        subject: "a meme, drawing or logo",
        labels: [
            "a meme with a funny caption",
            "a cartoon or anime drawing",
            "a movie poster",
            "a logo",
            "a painting"
        ],
        relevantWhen: words(
            "poster graffiti vandal* mural banner painting drawing"
        )
    },
    {
        subject: "a screenshot or a page of text",
        labels: [
            "a screenshot of a phone or computer screen",
            "a page of text"
        ],
        relevantWhen: words(
            "screen software website portal app error login computer " +
            "laptop monitor display projector wifi wi-fi internet " +
            "network notice sign board printer email message"
        )
    },
    {
        subject: "scenery",
        labels: [
            "a photo of a beach",
            "a photo of mountains and nature",
            "a photo of a flower"
        ],
        relevantWhen: words(
            "tree branch branches garden plant grass lawn bush leaves " +
            "landslide outdoor"
        )
    },
    {
        subject: "a vehicle",
        labels: ["a photo of a car"],
        relevantWhen: words(
            "car bike scooter bus van truck vehicle parking parked " +
            "motorcycle traffic road gate accident"
        )
    },
    {
        subject: "a party, concert or match",
        labels: [
            "a photo of a party",
            "a concert or a sports match"
        ],
        relevantWhen: words(
            "party event fest concert music noise loud stage sport " +
            "match ground court gym crowd auditorium"
        )
    }
];

// Subjects that break the community guidelines, so the photo is refused
const OFFENSIVE_PHOTOS = [
    {
        subject: "a rude gesture",
        labels: ["a photo of a person showing the middle finger"],
        relevantWhen: words("injur* hurt cut wound* finger hand bandage*")
    },
    {
        subject: "something violent or gory",
        labels: ["a gory photo of a dead body"],
        relevantWhen: words(
            "injur* hurt cut wound* blood bleed* accident attack* bitten " +
            "fight* fell dead animal"
        )
    }
];

module.exports = { OFFENSIVE_PHOTOS, PROBLEM_PHOTOS, UNRELATED_PHOTOS };
