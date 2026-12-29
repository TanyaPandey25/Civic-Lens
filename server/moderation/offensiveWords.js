// Finds swear words, slurs and sexual insults in English, and in Hindi and
// Kannada typed in English letters. Only words that are almost always
// offensive are listed, because campus reports have honest uses for many
// others: "cockroach", "ganda" (dirty), "naayi" (dog) or "Tullu pump".
// Words are written the ways people usually spell them.
const ENGLISH = [
    "fuck", "fucks", "fucked", "fucker", "fuckers", "fuckin", "fucking",
    "fuckoff", "fuckup", "fuk", "fuking", "fck", "fcking", "fcuk", "phuck",
    "motherfucker", "motherfuckers", "motherfucking", "mofo", "stfu",
    "shit", "shits", "shitty", "shithole", "shithead", "bullshit",
    "bitch", "bitches", "bitching", "biatch", "bastard", "bastards",
    "asshole", "assholes", "arsehole", "arseholes", "dumbass", "jackass",
    "dick", "dicks", "dickhead", "dickheads", "cocksucker", "cocksuckers",
    "pussy", "pussies", "cunt", "cunts", "twat", "twats", "wanker",
    "wankers", "slut", "sluts", "slutty", "whore",
    "whores", "boobs", "boobies", "tits", "titties", "blowjob", "blowjobs",
    "handjob", "dildo", "horny", "jerkoff",
    "nigger", "niggers", "nigga", "niggas", "faggot", "faggots", "retard",
    "retards", "retarded", "tranny", "trannies", "kys"
];

const HINDI = [
    "madarchod", "maderchod", "madarchodh", "madrchod", "motherchod",
    "behenchod", "behenchodh", "bhenchod", "benchod", "banchod",
    "bahenchod", "bhosdike", "bhosdi", "bhosdiwale", "bhosadike", "bhosda",
    "bosdike", "bsdk", "chutiya", "chutiye", "chutiyapa", "chutia",
    "chutiyo", "chootiya", "gaandu", "gandu", "gaand", "gand", "lund",
    "lauda", "lawda", "lavda", "lavde", "lawde", "loda",
    "lodu", "randi", "randwa", "raand", "harami", "haramkhor",
    "haramzada", "haramzade", "haramzadi", "jhatu", "jhaatu", "jhant",
    "jhaant", "chodu", "tatte", "bhadwa", "bhadwe", "bhadva", "kutiya",
    "bhangi", "chamar"
];

const KANNADA = [
    "sulemaga", "sulemagane", "sulemagne", "sulemakkalu", "soolemaga",
    "soolemagane", "soolemagne", "soolemakkalu", "sule maga",
    "sule magane", "sule magne", "sule makkalu", "soole maga",
    "soole magane", "soole magne", "soole makkalu", "bolimaga",
    "bolimagane", "bolimagne", "bolimakkalu", "boli maga", "boli magane",
    "boli magne", "boli makkalu", "bosudi", "bosadi", "bosdi", "bevarsi",
    "bevarsee", "thika muchkond", "tika muchkond", "tika muchu",
    "thika muchu", "tika mucho", "thika mucho", "ninnakkan", "ninakkan",
    "ninnamman", "ninamman", "nin akkan", "ninn akkan", "nin amman",
    "ninn amman", "nin ammun", "ninna amman", "ninna akkan", "thullu",
    "tunne", "thunne", "shaata", "lowde", "lowda", "loudeka",
    "loudeke baal", "lowdeke baal", "naayi maga", "naayi magane",
    "nayi maga", "nayi magane", "nayi magne", "naayi magne"
];

const PHRASES = [
    "kill yourself", "suck my", "son of a bitch", "teri maa ki",
    "teri maa ka", "maa ki aankh", "maa chuda", "gaand mara", "jerk off"
];

// Also real names, so they are allowed when someone signs up
const NAMES = new Set(["dick", "randi", "lund", "lauda", "loda"]);

const all = [...new Set([...ENGLISH, ...HINDI, ...KANNADA, ...PHRASES])];
const words = new Set(all.filter(item => !item.includes(" ")));
const phrases = all
    .filter(item => item.includes(" "))
    .map(item => item.split(" "));

// Signs that people use in place of letters, as in "sh1t" and "f@ck"
const LOOKALIKES = {
    0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i"
};

// "f*ck" and "f#ck", but not "f***", which shows nothing any more
const matchesHidden = (text) => {
    const letters = text.replace(/[^a-z]/g, "").length;

    if (!/^[a-z][a-z*#]*$/.test(text) || !/[*#]/.test(text)) return false;
    if (letters < 2 || text.length < 4) return false;

    const pattern = new RegExp(`^${text.replace(/[*#]/g, "[a-z]")}$`);

    return [...words].some(word => pattern.test(word));
};

// The ways a typed word could be meant: "fuuuck" and "$h1t" are read as
// plain words
const getReadings = (typed) => {
    const text = typed.toLowerCase();
    const readings = [text];

    // A word needs a letter of its own, so CR-455 is still a room
    if (/[a-z]/.test(text)) {
        readings.push(
            text
                .replace(/[!]+$/, "")
                .replace(/[013457@$!]/g, sign => LOOKALIKES[sign])
        );
    }

    return readings.flatMap(reading => [
        reading,
        reading.replace(/(.)\1{2,}/g, "$1$1"),
        reading.replace(/(.)\1{2,}/g, "$1"),
        reading.replace(/(.)\1+$/, "$1")
    ]);
};

const isOffensive = (typed) =>
    getReadings(typed).some(reading =>
        words.has(reading.replace(/^[^a-z]+|[^a-z]+$/g, ""))
    ) || matchesHidden(typed.toLowerCase());

// Every typed word with its place in the text
const getTokens = (text) =>
    [...text.matchAll(/[\p{L}\p{N}@$!*#]+/gu)].map(match => ({
        typed: match[0],
        start: match.index,
        end: match.index + match[0].length
    }));

// Where the offensive words in a text start and end
const findOffensive = (text, { isName = false } = {}) => {
    const tokens = getTokens(String(text || ""));
    const found = [];

    tokens.forEach((token, index) => {
        if (
            isOffensive(token.typed) &&
            !(isName && NAMES.has(token.typed.toLowerCase()))
        ) {
            found.push(token);
        }

        for (const phrase of phrases) {
            const group = tokens.slice(index, index + phrase.length);

            if (
                group.length === phrase.length &&
                group.every((item, place) =>
                    getReadings(item.typed).includes(phrase[place])
                )
            ) {
                found.push({ start: token.start, end: group.at(-1).end });
            }
        }

        // Letters typed one by one, as in "f u c k" and "f.u.c.k"
        const isSingle = (item) => item && item.typed.length === 1;

        if (isSingle(token) && !isSingle(tokens[index - 1])) {
            let last = index;
            while (isSingle(tokens[last + 1])) last++;

            const letters = tokens
                .slice(index, last + 1)
                .map(item => item.typed)
                .join("");

            if (letters.length > 3 && isOffensive(letters)) {
                found.push({ start: token.start, end: tokens[last].end });
            }
        }
    });

    return found;
};

const hasOffensiveWords = (text, options) =>
    findOffensive(text, options).length > 0;

// "This fucking fan" -> "This f****** fan"
const maskOffensiveWords = (text) => {
    const letters = String(text || "").split("");

    for (const { start, end } of findOffensive(text)) {
        for (let index = start + 1; index < end; index++) {
            if (/\S/.test(letters[index])) letters[index] = "*";
        }
    }

    return letters.join("");
};

module.exports = { hasOffensiveWords, maskOffensiveWords };
