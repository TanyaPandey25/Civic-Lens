// Finds reports that describe the same problem in the same place.
// Descriptions are compared in two ways: TF-IDF weighted cosine similarity over
// the concepts and words in each one, and how close their meanings are
// according to the language model.
const { CONCEPTS } = require("./lexicon");
const { extractFeatures } = require("./text");
const { cosineSimilarity, embed } = require("./embeddings");
const { translateKannada } = require("./kannada");

const WORD_THRESHOLD = 0.55;
const MEANING_THRESHOLD = 0.6;

// Used when only one of the reports names something we recognise
const UNKNOWN_SUBJECT_THRESHOLD = 0.7;

// What is broken matters far more than how it was described as broken
const WEIGHTS = { object: 1.5, hazard: 1.5, fault: 0.3, clue: 0.3, word: 0.5 };

const toTerms = ({ concepts, words }) => {
    const terms = new Map();

    for (const name of concepts) terms.set(`#${name}`, WEIGHTS[CONCEPTS[name].kind]);
    for (const word of words) terms.set(word, WEIGHTS.word);

    return terms;
};

const isSubject = (term) =>
    term.startsWith("#") &&
    ["object", "hazard"].includes(CONCEPTS[term.slice(1)].kind);

const createWordSimilarity = (descriptions) => {
    const documentFrequency = new Map();

    for (const description of descriptions) {
        for (const term of toTerms(extractFeatures(description)).keys()) {
            documentFrequency.set(term, (documentFrequency.get(term) || 0) + 1);
        }
    }

    const toVector = (description) => {
        const vector = toTerms(extractFeatures(description));

        for (const [term, weight] of vector) {
            const idf = 1 + Math.log(
                (descriptions.length + 1) /
                ((documentFrequency.get(term) || 0) + 1)
            );

            vector.set(term, weight * idf);
        }

        return vector;
    };

    return (first, second) => {
        const a = toVector(first);
        const b = toVector(second);

        let dot = 0;
        for (const [term, weight] of a) dot += weight * (b.get(term) || 0);

        const length = (vector) =>
            Math.hypot(...vector.values());

        return dot === 0 ? 0 : dot / (length(a) * length(b));
    };
};

const getSubjects = (description) =>
    [...toTerms(extractFeatures(description)).keys()].filter(isSubject);

// How sure we are that two reports in the same place are the same problem,
// from 0 to 1. Returns 0 when they are not.
const compare = async (first, second, wordSimilarity) => {
    const subjectsA = getSubjects(first);
    const subjectsB = getSubjects(second);
    const bothKnown = subjectsA.length > 0 && subjectsB.length > 0;

    // Different things in the same room are different problems
    if (bothKnown && !subjectsA.some(term => subjectsB.includes(term))) {
        return 0;
    }

    const words = wordSimilarity(first, second);

    if (bothKnown && words >= WORD_THRESHOLD) return words;

    const [a, b] = await Promise.all([embed(first), embed(second)]);

    if (!a || !b) return words >= WORD_THRESHOLD ? words : 0;

    const meaning = cosineSimilarity(a, b);

    return meaning >= (bothKnown ? MEANING_THRESHOLD : UNKNOWN_SUBJECT_THRESHOLD)
        ? meaning
        : 0;
};

const LAB_WORDS = new Set(["lab", "labs", "laboratory", "the", "dept", "department"]);

const POSITION_WORDS = new Set([
    "the", "a", "in", "at", "on", "of", "to", "near", "next", "behind",
    "beside", "opposite", "side", "back", "front", "area", "by"
]);

const getWords = (text, ignored) =>
    (text.match(/[a-z0-9]+/g) || []).filter(word => !ignored.has(word));

// "PJ Block, Floor 2, CR-203" and "lab 203, pj block" -> comparable parts.
// "detail" is what a student typed after a place, in brackets.
const parseLocation = (location) => {
    const text = String(location || "").toLowerCase();
    const [, place, detail = ""] = text.match(/^(.*?)\s*(?:\(([^()]*)\))?\s*$/s);
    let block = "";

    for (const part of place.split(",").map(value => value.trim())) {
        const match =
            part.match(/^block\s+([a-z0-9]+)/) ||
            part.match(/([a-z0-9]+)\s+block\b/);

        if (match) block = match[1];
    }

    const floor = place.match(/floor\s*(\d+)|(\d+)(?:st|nd|rd|th)\s+floor/);
    const number = place.match(/\b(cr|classroom|class|room|lab)[\s-]*(\d+)/);

    let room = number
        ? `${number[1] === "lab" ? "lab" : "room"} ${number[2]}`
        : "";

    // "DBMS Lab (near CR-203)" is not the classroom CR-203. Its name counts,
    // or the classroom beside it when only "Lab" was typed.
    const lastPart = place.split(",").pop();
    const [nearest] = detail.match(/^near cr-\d+/) || [];

    if (block && nearest && /\blab/.test(lastPart)) {
        const name = getWords(lastPart, LAB_WORDS);

        room = `lab ${name.sort().join(" ") || nearest}`;
    }

    return {
        block,
        floor: /ground floor/.test(place)
            ? "0"
            : floor ? floor[1] || floor[2] : "",
        room,
        words: getWords(place, new Set()).sort().join(" "),
        detail: getWords(detail, POSITION_WORDS)
    };
};

// "near gate 2" and "gate 2" are the same spot, but "badminton court" and
// "basketball court" are not. A missing detail does not rule anything out.
const isSameDetail = (a, b) => {
    if (a.length === 0 || b.length === 0) return true;

    const numbers = [a, b].map(words =>
        words.filter(word => /^\d+$/.test(word)).join(" ")
    );

    if (numbers[0] && numbers[1] && numbers[0] !== numbers[1]) return false;

    const shared = a.filter(word => b.includes(word)).length;

    return shared > Math.min(a.length, b.length) / 2;
};

const isSamePlace = (first, second) => {
    const a = parseLocation(first);
    const b = parseLocation(second);

    if (a.block && a.block === b.block && a.room && a.room === b.room) {
        return !a.floor || !b.floor || a.floor === b.floor;
    }

    return a.words === b.words && isSameDetail(a.detail, b.detail);
};

// Returns the candidate issue that best matches, or null
const findDuplicate = async (report, candidates) => {
    const description = translateKannada(report.description);
    const descriptions = candidates.map(issue =>
        translateKannada(issue.description)
    );

    const wordSimilarity = createWordSimilarity([
        description,
        ...descriptions
    ]);

    let best = null;
    let bestScore = 0;

    for (const [index, issue] of candidates.entries()) {
        if (!isSamePlace(report.location, issue.location)) continue;

        const score = await compare(
            description,
            descriptions[index],
            wordSimilarity
        );

        if (score > bestScore) {
            best = issue;
            bestScore = score;
        }
    }

    return best;
};

module.exports = { findDuplicate, isSamePlace };
