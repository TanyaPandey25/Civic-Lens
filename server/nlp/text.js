// Turns a report into a list of concepts and meaningful words:
// normalise -> split into clauses -> tokenise -> correct typos -> stem ->
// match the longest known phrase -> drop negated hazards -> apply rules.
const stemmer = require("stemmer");
const {
    CONCEPTS,
    RULES,
    STOPWORDS,
    FILLERS,
    NOT_TYPOS,
    NEGATIONS,
    CONTRASTS
} = require("./lexicon");

const NEGATION_WINDOW = 3;
const MIN_LENGTH_FOR_EDIT = 7;

const stopwords = new Set(STOPWORDS);
const fillers = new Set(FILLERS);
const negations = new Set(NEGATIONS);
const contrasts = new Set(CONTRASTS);
const notTypos = new Set(NOT_TYPOS);
const auxiliaries = new Set(["is", "are", "was", "were", "keep", "keeps"]);

const stem = (word) => stemmer(word);

// "leak pipe" -> concept name, for every phrase in the lexicon
const phraseToConcept = new Map();
let longestPhrase = 1;

// Single words we can correct typos towards
const knownWords = new Set();

// Every form of the words that describe an emergency, such as "spark",
// "sparks" and "sparking". Typos in these matter most.
const urgentWords = new Set();

const getForms = (word) => [
    word,
    `${word}s`,
    `${word}ed`,
    `${word}ing`,
    `${word.replace(/e$/, "")}ing`
];

for (const [name, concept] of Object.entries(CONCEPTS)) {
    for (const phrase of concept.phrases) {
        const words = phrase.split(" ");

        phraseToConcept.set(words.map(stem).join(" "), name);
        longestPhrase = Math.max(longestPhrase, words.length);

        if (words.length === 1) {
            knownWords.add(words[0]);

            if (concept.emergency) {
                getForms(words[0]).forEach(form => urgentWords.add(form));
            }
        }
    }
}

const isKnown = (word) =>
    phraseToConcept.has(stem(word)) || stopwords.has(word) || negations.has(word);

// Two neighbouring letters swapped, as in "fier" for "fire"
const isTransposition = (a, b) => {
    if (a.length !== b.length || a === b) return false;

    let i = 0;
    while (a[i] === b[i]) i++;

    return (
        a[i] === b[i + 1] &&
        a[i + 1] === b[i] &&
        a.slice(i + 2) === b.slice(i + 2)
    );
};

// Exactly one letter missing, added or different
const isOneEditApart = (a, b) => {
    if (Math.abs(a.length - b.length) > 1 || a === b) return false;

    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;

    return (
        a.slice(i + 1) === b.slice(i + 1) ||
        a.slice(i) === b.slice(i + 1) ||
        a.slice(i + 1) === b.slice(i)
    );
};

// The last letter or a vowel left out, as in "smok" or "sparkng". Other
// missing letters are not accepted, because "treat" is not "threat".
const isMissingLetter = (typed, word) =>
    word.length === typed.length + 1 &&
    [...word].some((letter, index) =>
        (index === word.length - 1 || "aeiou".includes(letter)) &&
        word.slice(0, index) + word.slice(index + 1) === typed
    );

// Fix simple typos in important words. Short words only accept swapped
// letters, so ordinary words like "frame" are never read as "flame".
const correctTypo = (word) => {
    if (word.length < 4 || notTypos.has(word) || isKnown(word)) return word;

    for (const urgent of urgentWords) {
        if (isMissingLetter(word, urgent)) return urgent;
    }

    for (const known of knownWords) {
        if (known[0] !== word[0] || known.length < 4) continue;

        if (isTransposition(word, known)) return known;

        if (
            word.length >= MIN_LENGTH_FOR_EDIT &&
            known.length >= MIN_LENGTH_FOR_EDIT &&
            isOneEditApart(word, known)
        ) {
            return known;
        }
    }

    return word;
};

const splitIntoClauses = (text) =>
    String(text || "")
        .toLowerCase()
        .replace(/[’‘`]/g, "'")
        .replace(/\bcan't\b/g, "can not")
        .replace(/\bcannot\b/g, "can not")
        .replace(/\bwon't\b/g, "will not")
        .replace(/n't\b/g, " not")
        .replace(/\b(is|does|do|are|was|did|has)nt\b/g, "$1 not")
        .split(/[.,;:!?\n]+|\bbut\b/)
        .map(clause => clause.match(/[a-z0-9]+/g) || [])
        .filter(words => words.length > 0);

// "students smoking" and "smoking in the corridor" are about cigarettes,
// while "the socket is smoking" is about a fire
const isPersonSmoking = (words, index, found) => {
    if (words[index] !== "smoking") return false;

    let previous = index - 1;
    while (auxiliaries.has(words[previous])) previous--;

    return (
        found.has("tobacco") ||
        previous < 0 ||
        phraseToConcept.get(stem(words[previous])) === "person"
    );
};

// Reads one clause. Returns
// found       - the concepts in it
// words       - other meaningful words, stemmed
// remaining   - its words without the hazards it denies, as in "no fire"
// unexplained - words that are neither in the lexicon nor fillers
// isDenial    - whether it says that a hazard is not there
const readClause = (clause) => {
    const corrected = clause.map(correctTypo);
    const stems = corrected.map(stem);

    const found = new Set();
    const words = new Set();
    const unexplained = new Set();
    const denied = new Set();

    let lastNegation = -Infinity;

    // The person or object mentioned last
    let lastThing = null;

    // True from a "no" until a word that is not part of the denial. "no sign
    // of fire" denies the fire, but "can not stop the fire" does not.
    let isDirect = false;
    let i = 0;

    while (i < corrected.length) {
        const word = corrected[i];
        let match = null;
        let length = Math.min(longestPhrase, corrected.length - i);

        for (; length > 0; length--) {
            match = phraseToConcept.get(stems.slice(i, i + length).join(" "));

            if (match) break;
        }

        if (match) {
            if (isPersonSmoking(corrected, i, found)) match = "tobacco";

            // A broken leg is an injury if it is a person's, not a chair's
            if (match === "maybeinjury" && lastThing === "person") {
                match = "injury";
            }

            const { kind, severity } = CONCEPTS[match];

            const isNegated =
                severity &&
                kind !== "object" &&
                i - lastNegation <= NEGATION_WINDOW;

            if (isNegated && isDirect) {
                for (let k = lastNegation; k < i + length; k++) denied.add(k);
            } else {
                isDirect = false;
            }

            if (kind !== "ignore" && !isNegated) found.add(match);
            if (kind === "object" || match === "person") lastThing = match;

            i += length;
            continue;
        }

        if (negations.has(word)) {
            lastNegation = i;
            isDirect = true;
            unexplained.add(i);
        } else {
            if (word === "and" || contrasts.has(word)) {
                lastNegation = -Infinity;
                isDirect = false;
            }

            // Room and floor numbers, such as "203" and "3rd"
            const isNumber = /^\d+(st|nd|rd|th)?$/.test(word);

            if (!fillers.has(word) && !isNumber) {
                isDirect = false;
                unexplained.add(i);
            }

            if (!stopwords.has(word) && !/^\d+$/.test(word)) {
                words.add(stems[i]);
            }
        }

        i++;
    }

    for (const { when, then } of RULES) {
        if (when.every(options => options.some(name => found.has(name)))) {
            found.add(then);
        }
    }

    return {
        found,
        words,
        remaining: corrected.filter((_, index) => !denied.has(index)),
        unexplained: [...unexplained].filter(index => !denied.has(index)),
        isDenial: denied.size > 0
    };
};

// Returns { concepts, words, text, isDenial, isExplained } for a report.
// "text" leaves out denied hazards, for the language model, which does not
// understand "no". "isExplained" is true when the lexicon knows every word.
const extractFeatures = (text) => {
    const clauses = splitIntoClauses(text).map(readClause);
    const isDenial = clauses.some(clause => clause.isDenial);

    return {
        concepts: new Set(clauses.flatMap(clause => [...clause.found])),
        words: new Set(clauses.flatMap(clause => [...clause.words])),
        text: isDenial
            ? clauses
                .map(clause => clause.remaining.join(" "))
                .filter(Boolean)
                .join(", ")
            : String(text || ""),
        isDenial,
        isExplained: clauses.every(clause => clause.unexplained.length === 0)
    };
};

module.exports = { extractFeatures };
