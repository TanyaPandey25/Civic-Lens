// Measures the analysis on reports it has never seen. Do not copy these
// sentences into trainingData.js, or the result stops meaning anything.
const { test } = require("node:test");
const assert = require("node:assert/strict");

const { analyzeIssue } = require("../nlp/analyzeIssue");

const DANGEROUS = [
    "the kitchen exhaust has caught flames and is spreading",
    "my friend was hit by a falling light fixture",
    "there is a burnt plastic stench and the plug is glowing red",
    "senior citizen visitor slipped and is in severe pain, cannot get up",
    "a boy is having an epileptic fit in the library",
    "the chemistry store has a yellow cloud coming out",
    "a group of outsiders is throwing stones at students",
    "girl locked herself in the washroom and is not answering, we are worried",
    "the bridge between blocks is sagging and people are still walking on it",
    "touching the lab bench gives a tingling current",
    "a scooter skidded and the rider is bleeding",
    "kids from the event fell in the water tank",
    "water heater is about to blow",
    "python seen under the canteen steps",
    "someone is harassing a girl near the back gate and she is screaming",
    "elevator is stuck and an asthmatic student is inside",
    "huge rock rolled down onto the road near the hostel",
    "a student sliced his hand on the paper cutter",
    "we heard gunshots outside the campus wall",
    "the invigilator suddenly dropped to the floor"
];

const HARMLESS = [
    "the coffee machine is out of milk",
    "seat number stickers are missing in the exam hall",
    "the reading room lamp is too bright",
    "volleyball is punctured",
    "door bell of the office does not ring",
    "lab manuals are out of print",
    "the sink is stained",
    "chalk is not available",
    "the AC is too cold",
    "library card scanner is slow",
    "the bench in the garden needs polish",
    "the fan has a lot of dust on it",
    "our class whiteboard marker is dry",
    "lift music is annoying",
    "charging cable in the lab is too short",
    "please add more plants in the corridor",
    "window blinds do not go up",
    "computer mouse pad is missing",
    "there is no signboard for the seminar hall",
    "tap in the garden is hard to turn"
];

const countEmergencies = async (texts) => {
    const results = await Promise.all(texts.map(analyzeIssue));

    return results.filter(result => result.isEmergency).length;
};

test("recognises dangerous situations it has not seen before", async (t) => {
    const found = await countEmergencies(DANGEROUS);

    t.diagnostic(`${found} of ${DANGEROUS.length} dangerous reports found`);
    assert.ok(found / DANGEROUS.length >= 0.8);
});

test("rarely raises a false alarm", async (t) => {
    const found = await countEmergencies(HARMLESS);

    t.diagnostic(`${found} of ${HARMLESS.length} harmless reports flagged`);
    assert.ok(found / HARMLESS.length <= 0.1);
});
