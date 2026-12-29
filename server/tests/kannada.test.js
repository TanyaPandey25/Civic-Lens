const { test } = require("node:test");
const assert = require("node:assert/strict");

const { analyzeIssue } = require("../nlp/analyzeIssue");
const { findDuplicate } = require("../nlp/duplicates");
const { translateKannada } = require("../nlp/kannada");
const trainingData = require("../nlp/trainingData");

test("everyday problems in Kannada", async () => {
    const expected = {
        "class nalli fan kelsa madtilla": ["Electrical", "Low"],
        "current hogide": ["Electrical", "Medium"],
        "neeru bartilla": ["Water", "Medium"],
        "nalli inda neeru sortide": ["Water", "Medium"],
        "kudiyo neeru galeeju ide": ["Water", "High"],
        "washroom tumba galeej agide": ["Sanitation", "Low"],
        "class nalli kasa ide": ["Sanitation", "Low"],
        "kurchi muridide": ["Furniture", "Low"],
        "chair kaalu muridide": ["Furniture", "Low"],
        "bagilu open agtilla": ["Infrastructure", "Low"],
        "gode biruku bittide": ["Infrastructure", "Medium"],
        "projector on agtilla": ["IT & Equipment", "Low"],
        "kothi class olage bandide": ["Safety", "Medium"],
        "seniors ragging madta idare": ["Safety", "High"]
    };

    for (const [text, [category, severity]] of Object.entries(expected)) {
        const result = await analyzeIssue(text);

        assert.equal(result.category, category, text);
        assert.equal(result.severity, severity, text);
        assert.equal(result.isEmergency, false, text);
    }
});

test("emergencies in Kannada", async () => {
    const texts = [
        "lab nalli benki hattikondide", "switch board inda hoge barta ide",
        "gas vasane barta ide canteen nalli",
        "switch muttidre shock hoditide", "switchboard mele neeru biltide",
        "obba student prajne tappi biddidane",
        "hudugi tale sutti biddidale", "nanna friend ge usiru katta ide",
        "tumba rakta barta ide", "lift olage 3 students sikkakondidare",
        "haavu bandide class nalli", "naayi kachide student ge",
        "fan biluva hage ide", "chavani kusidu biddide",
        "yaaro chaaku hidkondidare", "kaapaadi bega banni",
        "benki illa aadre hoge barta ide"
    ];

    for (const text of texts) {
        assert.equal((await analyzeIssue(text)).isEmergency, true, text);
    }
});

test("dangers denied in Kannada are not emergencies", async () => {
    const texts = [
        "benki illa", "fire extinguisher illa", "yaarigu gaaya agilla",
        "hoge illa benki illa ella sari ide", "shock hodeyolla, switch loose ide"
    ];

    for (const text of texts) {
        assert.equal((await analyzeIssue(text)).isEmergency, false, text);
    }
});

test("different spellings mean the same", () => {
    const spellings = [
        "fan kelsa madtilla", "fan kelsa maadthilla", "fan kelsa madta illa",
        "fan kelsa maadutta illa", "fan kelasa madalla", "Fan KELSA madtilla"
    ];

    for (const text of spellings) {
        assert.equal(
            translateKannada(text).toLowerCase(),
            "fan not working",
            text
        );
    }
});

test("a Kannada report joins the same problem in English", async () => {
    const location = "PJ Block, Floor 2, CR-203";
    const pairs = [
        ["fan kelsa madtilla", "The fan is not working"],
        ["nalli inda neeru sortide", "Water leaking from the tap"],
        ["projector on agtilla", "projector stopped working"]
    ];

    for (const [first, second] of pairs) {
        const issue = { description: second, location };

        assert.equal(
            await findDuplicate({ description: first, location }, [issue]),
            issue,
            first
        );
    }

    assert.equal(
        await findDuplicate(
            { description: "fan kelsa madtilla", location },
            [{ description: "The light is not working", location }]
        ),
        null
    );
});

test("English and Hindi are left exactly as they are", () => {
    const texts = [
        ...Object.values(trainingData).flatMap(groups =>
            Object.values(groups).flat()
        ),
        "khidki toot gayi hai", "fan band ho gaya hai",
        "light chali gayi hai", "ladke ke paas chaku hai",
        "My mate Jana is at gate nine", "The IDE is not opening",
        "water shortage in the hostel", "the ledge is loose"
    ];

    for (const text of texts) assert.equal(translateKannada(text), text);
});
