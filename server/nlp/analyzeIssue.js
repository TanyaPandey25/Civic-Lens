const { CONCEPTS } = require("./lexicon");
const { extractFeatures } = require("./text");
const { classify } = require("./classifier");
const { translateKannada } = require("./kannada");

const SEVERITY_RANK = { Low: 0, Medium: 1, High: 2 };

// Increase this when the analysis changes, so saved reports are analysed again
const ANALYSIS_VERSION = 5;

const EMERGENCY_THRESHOLD = 0.4;
const UNCERTAIN_THRESHOLD = 0.3;
const SERIOUS_THRESHOLD = 0.6;
const CATEGORY_THRESHOLD = 0.3;

const CATEGORY_WEIGHT = { object: 2, hazard: 3, clue: 1 };
const EMERGENCY_WEIGHT = 10;

// Words that describe where the problem is more often than what it is
const LOCATION_LIKE = new Set(["washroom", "water", "door", "stairs"]);

const PLAIN_KINDS = ["object", "hazard", "fault"];

// Whether the word lists alone are enough: they know every word of a simple
// report about one kind of problem, such as "The door is broken". The
// language model tends to exaggerate these.
const isPlainReport = ({ concepts, isDenial, isExplained }) => {
    if (!isExplained) return false;
    if (concepts.size === 0) return isDenial;

    const known = [...concepts].map(name => CONCEPTS[name]);
    const categories = new Set(
        known.map(concept => concept.category).filter(Boolean)
    );

    return (
        known.every(concept => PLAIN_KINDS.includes(concept.kind)) &&
        categories.size === 1
    );
};

// Works out category and severity from the known words and phrases.
// emergencyScore is the language model's opinion, or null without the model.
const analyzeWords = (report, emergencyScore = null) => {
    const { concepts } = extractFeatures(translateKannada(report));
    const scores = new Map();

    let severity = "Low";
    let severityReason = "";
    let isEmergency = false;

    for (const name of concepts) {
        const concept = CONCEPTS[name];

        if (
            concept.uncertain &&
            emergencyScore !== null &&
            emergencyScore < UNCERTAIN_THRESHOLD
        ) {
            continue;
        }

        if (concept.category) {
            const weight = concept.weak || LOCATION_LIKE.has(name)
                ? 1
                : concept.emergency
                    ? EMERGENCY_WEIGHT
                    : CATEGORY_WEIGHT[concept.kind];

            scores.set(
                concept.category,
                (scores.get(concept.category) || 0) + weight
            );
        }

        if (
            concept.severity &&
            (SEVERITY_RANK[concept.severity] > SEVERITY_RANK[severity] ||
                (concept.emergency && !isEmergency))
        ) {
            severity = concept.severity;
            severityReason = concept.reason;
        }

        if (concept.emergency) isEmergency = true;
    }

    let category = "Other";
    let bestScore = 0;

    // The first category mentioned wins a tie
    for (const [name, score] of scores) {
        if (score > bestScore) {
            category = name;
            bestScore = score;
        }
    }

    return { category, severity, severityReason, isEmergency };
};

const names = (concepts, kind) =>
    [...concepts].filter(name => CONCEPTS[name].kind === kind);

// Things that are a problem by themselves, without a word such as "broken"
const PROBLEM_OBJECTS = ["dirty", "garbage", "pest"];

// The categories of the separate problems in one report, as in "The projector
// is broken and the washroom is dirty"
const findProblemCategories = (description, emergencyScore) =>
    String(description || "")
        .split(/[.,;!?\n]+|\b(?:and|also|aur)\b/i)
        .filter(part => {
            const { concepts } = extractFeatures(part);

            return (
                names(concepts, "fault").length > 0 ||
                names(concepts, "hazard").length > 0 ||
                PROBLEM_OBJECTS.some(name => concepts.has(name))
            );
        })
        .map(part => analyzeWords(part, emergencyScore).category)
        .filter(category => category !== "Other");

const withOtherCategories = (result, description) => {
    // Unclear words such as "broken leg" are a danger only if the report is one
    const emergencyScore = result.isEmergency ? null : 0;
    const categories = findProblemCategories(description, emergencyScore);

    return {
        ...result,
        otherCategories: [...new Set(categories)]
            .filter(category => category !== result.category)
    };
};

// Full analysis: known words and phrases first, then the language model for
// anything described in a way the word lists do not cover.
const analyzeText = async (description) => {
    const features = extractFeatures(description);
    const prediction = await classify(features.text || description);

    if (!prediction) {
        // Version 0 means it is analysed again once the model is available
        return { ...analyzeWords(description), version: 0 };
    }

    if (isPlainReport(features)) {
        return { ...analyzeWords(description, 0), version: ANALYSIS_VERSION };
    }

    const { emergency, serious } = prediction.level;
    const result = analyzeWords(description, emergency);

    if (emergency >= EMERGENCY_THRESHOLD && !result.isEmergency) {
        result.isEmergency = true;
        result.severity = "High";
        result.severityReason = "Sounds like an emergency";
    } else if (
        result.severity === "Low" &&
        serious + emergency >= SERIOUS_THRESHOLD
    ) {
        result.severity = "Medium";
        result.severityReason = "Sounds like it needs quick action";
    }

    if (result.category === "Other") {
        const [category, score] = Object.entries(prediction.category)
            .sort((a, b) => b[1] - a[1])[0];

        if (score >= CATEGORY_THRESHOLD) result.category = category;
    }

    return { ...result, version: ANALYSIS_VERSION };
};

// The full analysis, with any second problem the report mentions
const analyzeIssue = async (report) => {
    const description = translateKannada(report);

    return withOtherCategories(await analyzeText(description), description);
};

module.exports = {
    ANALYSIS_VERSION,
    SEVERITY_RANK,
    analyzeIssue,
    analyzeWords
};
