const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    hasOffensiveWords,
    maskOffensiveWords
} = require("../moderation/offensiveWords");
const trainingData = require("../nlp/trainingData");

test("offensive words are found, also when they are disguised", () => {
    const texts = [
        "this fucking fan", "F*CK this lab", "f u c k", "f.u.c.k", "sh1t",
        "$hit", "fuuuuck", "a$$hole", "kill yourself", "madarchod",
        "Chutiyaaa", "sule magane", "boli maga fan sari madi"
    ];

    for (const text of texts) assert.ok(hasOffensiveWords(text), text);
});

test("ordinary reports are never called offensive", () => {
    const texts = [
        ...Object.values(trainingData).flatMap(groups =>
            Object.values(groups).flat()
        ),
        "cockroach in CR-455", "the stopcock is stuck",
        "Tullu pump kelsa madtilla", "washroom ganda hai, gandh aa rahi hai",
        "library cum reading room", "a nail pricks my leg",
        "assessment in the bass class", "rating 5*4", "a c in c r 2 0 3",
        "Shital Dikshit", "beedi naayi gate hattira ide"
    ];

    for (const text of texts) assert.ok(!hasOffensiveWords(text), text);
});

test("offensive words are hidden in an emergency", () => {
    assert.equal(
        maskOffensiveWords("There is a fucking fire in the lab!"),
        "There is a f****** fire in the lab!"
    );
    assert.equal(maskOffensiveWords("fire in CR-203"), "fire in CR-203");
    assert.ok(!hasOffensiveWords(maskOffensiveWords("shit, fire")));
});

test("real names are allowed", () => {
    assert.ok(!hasOffensiveWords("Randi Lund", { isName: true }));
    assert.ok(hasOffensiveWords("Fuck You", { isName: true }));
});
