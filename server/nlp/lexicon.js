// What CivicLens knows about campus problems.
//
// Each concept lists the different ways people describe the same thing, so
// "tap dripping" and "faucet leaking" end up as the same words. Phrases are
// stemmed when loaded, which means "leak" also covers "leaks" and "leaking".
// RULES at the end combine concepts, for example a leak next to a socket.
//
// kind      object  - the thing that has a problem
//           hazard  - something that can hurt people
//           fault   - a general way of saying it is broken
//           clue    - only means something together with other concepts
//           ignore  - looks like a hazard but is not one
// category  the category this concept points to
// severity  the lowest severity a report mentioning it can have
// emergency people may be in danger right now
// reason    shown to users to explain the severity
// uncertain the words alone are weak evidence ("people fight for seats"), so
//           the language model has to agree when it is available
const emergency = (category, reason, phrases) => ({
    kind: "hazard", severity: "High", emergency: true, category, reason, phrases
});

const hazard = (severity, category, reason, phrases) => ({
    kind: "hazard", severity, category, reason, phrases
});

const object = (category, phrases) => ({ kind: "object", category, phrases });
const clue = (phrases) => ({ kind: "clue", phrases });
const ignore = (phrases) => ({ kind: "ignore", phrases });

const CONCEPTS = {
    // ----- Emergencies: fire, gas and chemicals -----
    fire: emergency("Safety", "Possible fire", [
        "fire", "on fire", "caught fire", "flame", "blaze", "ablaze",
        "burning", "burning smell", "smell of burning", "engulfed",
        "aag", "benki"
    ]),
    smoke: emergency("Safety", "Smoke reported", ["smoke", "fumes", "dhuan", "dhua"]),
    gas: emergency("Safety", "Possible gas leak", [
        "gas leak", "gas leakage", "leaking gas", "lpg", "carbon monoxide",
        "gas cylinder leaking", "cylinder leak", "cylinder leaking"
    ]),
    explosion: emergency("Safety", "Explosion reported", [
        "explosion", "exploded", "explode", "bomb", "burst into"
    ]),
    maybeblast: {
        ...emergency("Safety", "Explosion reported", ["blast", "loud bang"]),
        uncertain: true
    },
    // A chair can have a broken leg too
    maybeinjury: {
        ...emergency("Safety", "Someone may be hurt", ["broken leg", "broken arm"]),
        uncertain: true
    },
    maybetrapped: {
        ...emergency("Safety", "Someone may be trapped", ["shouting for help"]),
        uncertain: true
    },
    maybefalling: {
        ...emergency("Infrastructure", "Something may be falling", ["falling on us"]),
        uncertain: true
    },
    maybefight: {
        ...emergency("Safety", "Threat to personal safety", ["fight", "fighting"]),
        uncertain: true
    },
    chemical: emergency("Safety", "Dangerous chemical", [
        "chemical spill", "chemical leak", "chemicals spilled", "acid",
        "toxic", "ammonia", "chlorine", "mercury spill", "mercury spilled",
        "radiation", "radioactive"
    ]),

    // ----- Emergencies: electricity -----
    shock: emergency("Electrical", "Electric shock risk", [
        "electric shock", "electrical shock", "got shock", "got a shock",
        "getting shock", "getting a shock", "giving shock", "gives shock",
        "gives a shock", "mild shock", "electrocuted", "electrocution",
        "live wire", "naked wire", "bare wire",
        "current lag", "current laga", "jhatka laga",
        "water in the switchboard", "water in the socket",
        "water is coming out of the socket",
        "water is coming out of the switchboard"
    ]),
    spark: emergency("Electrical", "Electrical sparks or short circuit", [
        "spark", "short circuit", "short circuited", "arcing"
    ]),

    // ----- Emergencies: structures and nature -----
    collapse: emergency("Infrastructure", "Something may be collapsing", [
        "collapse", "caved in", "caving in", "cave in", "about to fall",
        "going to fall", "will fall any time", "can fall any time",
        "could fall any time", "may fall any time", "sinkhole"
    ]),
    disaster: emergency("Safety", "Natural hazard", [
        "earthquake", "tremors", "landslide", "struck by lightning",
        "lightning strike", "lightning struck", "cyclone"
    ]),
    stampede: emergency("Safety", "Crowd danger", ["stampede", "crowd crush"]),
    liftfailure: emergency("Safety", "Dangerous lift fault", [
        "lift fell", "lift dropped", "lift suddenly dropped",
        "lift free fall", "lift is falling", "elevator fell",
        "elevator dropped"
    ]),

    // ----- Emergencies: people -----
    trapped: emergency("Safety", "Someone may be trapped", [
        "trapped", "locked inside", "unable to get out", "can not get out",
        "can not come out", "stranded"
    ]),
    injury: emergency("Safety", "Someone may be hurt", [
        "injured", "injury", "injuries", "unconscious", "bleeding", "blood",
        "faint", "fainted", "passed out", "not breathing", "stopped breathing",
        "not responding to anyone", "heart attack", "cardiac arrest",
        "chest pain", "stroke", "seizure", "convulsion", "fracture",
        "broken bone", "head injury", "stung", "bitten",
        "got hurt", "is hurt", "was hurt", "are hurt", "were hurt",
        "badly hurt", "got burnt", "got burned", "accident",
        "hit by a car", "hit by a bike", "hit by a vehicle", "fell from",
        "electrocuted", "medical emergency", "medical help", "ambulance",
        "drowning", "drowned", "bachao", "behosh", "chot lagi"
    ]),
    breathing: emergency("Safety", "Someone may be unable to breathe", [
        "choking", "suffocating", "suffocation", "breathless",
        "can not breathe", "unable to breathe", "difficulty breathing",
        "difficult to breathe", "trouble breathing", "hard to breathe",
        "asthma attack"
    ]),
    poisoning: emergency("Safety", "Possible poisoning", [
        "food poisoning", "poison", "poisoned", "poisonous", "vomiting",
        "overdose", "allergic reaction", "fell sick after eating",
        "sick after eating"
    ]),
    violence: emergency("Safety", "Threat to personal safety", [
        "assault", "knife", "chaku", "weapon", "gun", "pistol", "gunshot",
        "shooting at", "stabbed", "stabbing", "attack", "attacked", "beating", "beaten up", "threatening",
        "threatened", "threat", "molested", "molesting", "molestation",
        "rape", "raped", "kidnap", "kidnapped", "abducted", "hostage",
        "intruder", "mob", "riot"
    ]),
    selfharm: emergency("Safety", "Someone may need urgent help", [
        "suicide", "suicidal", "self harm", "harm himself", "harm herself",
        "harm themselves", "kill himself", "kill herself",
        "kill themselves", "end his life", "end her life",
        "trying to jump", "about to jump", "going to jump",
        "threatening to jump"
    ]),
    wildanimal: emergency("Safety", "Dangerous animal", [
        "snake", "saap", "saanp", "cobra", "scorpion", "leopard", "dog bite", "dog bit",
        "bitten", "rabid", "rabies", "bees attacking", "swarm"
    ]),
    declared: {
        kind: "clue", category: "Safety", weak: true,
        severity: "High", emergency: true,
        reason: "Reported as an emergency",
        phrases: [
            "emergency", "evacuate", "evacuation", "life threatening",
            "danger to life", "risk to life", "someone will die",
            "might die", "could die", "can kill", "could kill",
            "send help", "need help immediately", "urgent help"
        ]
    },

    // ----- Serious, but not an emergency by themselves -----
    danger: {
        kind: "clue", category: "Safety", weak: true, severity: "High",
        reason: "Described as dangerous",
        phrases: [
            "danger", "dangerous", "unsafe", "not safe", "hazard",
            "hazardous", "someone will get hurt", "someone could get hurt",
            "someone might get hurt", "can cause accident",
            "could cause an accident", "may cause accident"
        ]
    },
    firerisk: hazard("High", "Safety", "Fire risk", [
        "fire hazard", "fire risk", "inflammable", "flammable",
        "overheating", "overheated", "burnt", "burn mark", "melted",
        "melting", "charred"
    ]),
    openpit: hazard("High", "Infrastructure", "Fall risk", [
        "manhole", "open drain", "uncovered drain", "open pit", "deep pit",
        "open shaft", "no railing", "missing railing", "railing is missing",
        "railing is broken", "broken railing", "railing broken",
        "loose railing", "railing is loose"
    ]),
    exposedwire: hazard("High", "Electrical", "Electric shock risk", [
        "exposed wire", "exposed wiring", "open wire", "wires are exposed",
        "wires exposed", "cut wire", "damaged wire", "torn wire"
    ]),
    badwater: hazard("High", "Water", "Unsafe drinking water", [
        "contaminated", "contamination", "water is dirty", "dirty water",
        "worms in water", "worms in the water", "insects in water",
        "insects in the water", "water smells", "water tastes",
        "muddy water", "yellow water", "brown water"
    ]),
    badfood: hazard("High", "Sanitation", "Unsafe food", [
        "stale food", "spoiled food", "rotten food", "insect in food",
        "insects in food", "insect in the food", "worm in food",
        "expired food", "spoilt food"
    ]),
    harassment: hazard("High", "Safety", "Student safety concern", [
        "ragging", "harassment", "harassed", "harassing", "stalking",
        "stalker", "stalked", "eve teasing", "bullying", "bullied",
        "abusing", "abused", "misbehaving", "blackmail", "hidden camera",
        "suspicious person", "suspicious bag", "unattended bag",
        "drugs", "drunk"
    ]),
    flood: hazard("High", "Water", "Flooding", [
        "flood", "flooded", "waterlogged", "water logging", "pipe burst",
        "burst pipe", "pipe has burst"
    ]),
    pastfire: hazard("Medium", "Safety", "Fire that was put out", [
        "fire was put out", "fire is put out", "fire has been put out",
        "fire was extinguished", "fire is extinguished",
        "fire has been extinguished"
    ]),
    firesafety: {
        kind: "object", category: "Safety", severity: "Medium",
        reason: "Fire safety equipment",
        phrases: [
            "fire extinguisher", "extinguisher", "fire alarm", "fire exit",
            "fire door", "fire hose", "fire hydrant", "fire sprinkler",
            "smoke detector", "smoke alarm", "emergency exit",
            "emergency light", "emergency door", "first aid", "first aid kit"
        ]
    },
    leak: hazard("Medium", "Water", "Water leak", [
        "leak", "leakage", "drip", "seepage", "seeping", "water leak",
        "water leakage", "water dripping", "water entering",
        "water is entering", "water falling", "water is falling",
        "water coming through", "water is coming through", "rain water",
        "tapak"
    ]),
    crack: hazard("Medium", "Infrastructure", "Structural damage", [
        "crack", "cracked"
    ]),
    slippery: hazard("Medium", "Sanitation", "Slip risk", [
        "slippery", "slipped", "slipping", "wet floor", "floor is wet",
        "oil spill", "tripping"
    ]),
    glass: hazard("Medium", "Infrastructure", "Broken glass", [
        "broken glass", "shattered", "glass broken", "glass is broken",
        "glass pieces", "sharp edge", "sharp metal", "nail sticking out",
        "rusted nail"
    ]),
    sewage: hazard("Medium", "Sanitation", "Hygiene risk", [
        "sewage", "sewer", "drain overflow", "overflowing drain",
        "drain is overflowing", "toilet overflow", "clogged drain",
        "blocked drain", "drain is blocked", "mould", "mold", "fungus"
    ]),
    poweroutage: hazard("Medium", "Electrical", "Power outage", [
        "power cut", "power outage", "power failure", "no power",
        "no electricity", "no current", "bijli nahi", "bijli nahin",
        "bijli chali gayi", "bijli gayi", "light chali gayi", "current nahi"
    ]),
    nowater: hazard("Medium", "Water", "No water supply", [
        "no water", "no drinking water", "water shortage", "no water supply",
        "paani nahi", "pani nahi", "paani nahin", "pani nahin"
    ]),
    animal: hazard("Medium", "Safety", "Animals on campus", [
        "stray dog", "dogs barking", "monkey", "beehive", "bee hive",
        "wasp", "bees"
    ]),
    theft: hazard("Medium", "Safety", "Security concern", [
        "theft", "stolen", "stole", "robbed", "robbery", "break in",
        "vandalism", "vandalised"
    ]),
    lift: {
        kind: "object", category: "Infrastructure", severity: "Medium",
        reason: "Lift problem",
        phrases: ["lift", "elevator"]
    },

    // ----- Look like hazards but are not -----
    drill: ignore([
        "fire drill", "mock drill", "evacuation drill", "safety drill",
        "fire safety", "fire training", "aag nahi",
        "campfire", "firewall", "fire station", "emergency contact",
        "emergency number"
    ]),
    nobody: ignore([
        "no one", "not only", "no one is hurt", "no one was hurt",
        "no one is injured", "no one was injured", "nobody is hurt",
        "nobody was hurt", "nobody is injured", "nobody was injured",
        "no one is trapped", "nobody is trapped", "no injuries"
    ]),
    figure: ignore([
        "burned out", "burnt out", "burst of", "blood donation",
        "blood donation camp", "blood camp", "glue gun", "heat gun",
        "spark plug", "keys locked inside", "key locked inside",
        "mouse trap", "fell from my", "fall semester"
    ]),
    tobacco: object("Safety", ["cigarette", "tobacco", "vaping", "gutka"]),

    // ----- Clues -----
    person: clue([
        "student", "people", "someone", "somebody", "boy", "girl", "guy",
        "person", "senior", "staff", "friend", "teacher", "professor",
        "faculty", "worker", "child", "kid", "man", "woman", "guard",
        "visitor", "cleaner", "classmate", "i am", "we are"
    ]),
    stuck: clue(["stuck", "locked in", "locked", "can not open"]),
    alarm: clue(["alarm", "siren"]),
    ringing: clue(["ringing", "going off", "went off", "beeping", "sounding", "triggered"]),
    smell: clue(["smell", "smelling", "odour", "odor", "stench"]),
    gasword: clue(["gas", "chemical"]),
    falling: clue(["fall", "fell", "fallen", "falling", "hanging", "hanging loose", "came down", "coming off"]),
    structure: clue(["pillar", "beam", "slab", "concrete", "balcony", "sunshade", "tree", "branch", "pole", "hoarding", "scaffolding", "chandelier"]),
    hot: clue(["very hot", "too hot", "extremely hot", "heating up"]),
    wet: clue(["wet", "rain"]),

    // ----- Electrical -----
    fan: object("Electrical", ["fan", "ceiling fan", "pankha", "pankhe"]),
    light: object("Electrical", ["light", "bulb", "tube light", "tubelight", "lamp", "led"]),
    ac: object("Electrical", ["ac", "a c", "air conditioner", "air conditioning", "aircon"]),
    socket: object("Electrical", ["socket", "plug", "plug point", "power point", "charging point"]),
    switch: object("Electrical", ["switch", "switchboard", "switch board", "swich", "swich board", "swichboard", "fuse", "mcb"]),
    wiring: object("Electrical", ["wire", "wiring", "cable"]),
    electricity: object("Electrical", ["electricity", "bijli", "electrical", "electric", "power supply", "voltage"]),

    // ----- IT & Equipment -----
    projector: object("IT & Equipment", ["projector", "hdmi"]),
    smartboard: object("IT & Equipment", ["smart board", "smartboard", "digital board"]),
    computer: object("IT & Equipment", ["computer", "pc", "laptop", "desktop", "cpu"]),
    monitor: object("IT & Equipment", ["monitor", "display", "screen"]),
    keyboard: object("IT & Equipment", ["keyboard", "mouse"]),
    wifi: object("IT & Equipment", ["wifi", "wi fi", "internet", "network", "router"]),
    printer: object("IT & Equipment", ["printer", "scanner", "xerox machine"]),
    speaker: object("IT & Equipment", ["speaker", "microphone", "mic", "sound system"]),

    // ----- Furniture -----
    chair: object("Furniture", ["chair", "kursi", "seat", "stool"]),
    desk: object("Furniture", ["desk", "table", "bench"]),
    cupboard: object("Furniture", ["cupboard", "almirah", "locker", "shelf", "furniture"]),

    // ----- Water -----
    watercooler: object("Water", ["water cooler", "water purifier", "water dispenser", "water filter", "ro water"]),
    tap: object("Water", ["tap", "nal", "faucet"]),
    pipe: object("Water", ["pipe", "pipeline", "plumbing"]),
    water: object("Water", ["water", "paani", "pani", "drinking water", "water supply", "tank"]),

    // ----- Sanitation -----
    garbage: object("Sanitation", ["garbage", "kachra", "trash", "waste", "litter", "rubbish", "dustbin", "bin"]),
    dirty: object("Sanitation", ["dirty", "ganda", "gandi", "badbu", "unclean", "not clean", "not cleaned", "filthy", "stinking", "bad smell", "foul smell", "smells bad", "smells terrible", "cleanliness", "sanitation"]),
    washroom: object("Sanitation", ["washroom", "toilet", "restroom", "bathroom", "urinal", "flush", "commode"]),
    pest: object("Sanitation", ["cockroach", "rat", "mosquito", "pest", "termite"]),

    // ----- Infrastructure -----
    ceiling: object("Infrastructure", ["ceiling", "roof"]),
    wall: object("Infrastructure", ["wall", "plaster", "paint"]),
    door: object("Infrastructure", ["door", "darwaza", "door handle", "latch", "door lock"]),
    window: object("Infrastructure", ["window", "khidki", "window pane", "blinds"]),
    stairs: object("Infrastructure", ["stairs", "staircase", "railing"]),
    flooring: object("Infrastructure", ["tile", "floor tile", "pavement", "pothole", "road"]),
    noticeboard: object("Infrastructure", ["notice board", "noticeboard", "blackboard", "whiteboard", "green board"]),

    // ----- Ways of saying "it is broken" -----
    fault: {
        kind: "fault",
        phrases: [
            "not working", "not work", "does not work", "do not work",
            "is not working", "stopped working", "not functioning",
            "not functional", "not turning on", "not switching on",
            "not opening", "not closing", "will not turn on", "can not use",
            "out of order", "broken", "broke", "damaged", "damage", "faulty",
            "defective", "dead", "flickering", "malfunction",
            "malfunctioning", "making noise", "needs repair", "repair",
            "kharab", "toota", "tuta", "kaam nahi kar", "nahi chal"
        ]
    }
};

// Combinations that mean more than their parts. When a clause contains a
// concept from every list in "when", the concept in "then" is added too.
const ELECTRICAL = ["socket", "switch", "wiring", "electricity"];
const OVERHEAD = [
    "fan", "light", "ceiling", "wall", "window", "ac", "projector",
    "speaker", "structure", "glass"
];

const RULES = [
    { when: [["leak", "flood", "wet", "slippery"], ELECTRICAL], then: "shock" },
    { when: [["exposedwire"], ["person", "wet", "water", "falling"]], then: "shock" },
    { when: [["wiring"], ["falling"]], then: "shock" },
    { when: [["alarm", "firesafety"], ["ringing"]], then: "fire" },
    { when: [["hot"], ELECTRICAL], then: "firerisk" },
    { when: [["smell"], ["gasword"]], then: "gas" },
    { when: [OVERHEAD, ["falling"]], then: "maybefalling" },
    { when: [["person"], ["stuck"]], then: "maybetrapped" },
    { when: [["lift"], ["stuck"], ["person"]], then: "trapped" },
    { when: [["person"], ["collapse"]], then: "injury" }
];

// Words that carry no meaning when comparing two reports
const STOPWORDS = [
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being", "am",
    "it", "its", "this", "that", "these", "those", "there", "here", "i", "we",
    "you", "he", "she", "they", "my", "our", "your", "their", "of", "in",
    "on", "at", "to", "from", "for", "with", "by", "and", "or", "but", "so",
    "as", "if", "when", "while", "since", "has", "have", "had", "do", "does",
    "did", "will", "would", "can", "could", "should", "may", "please", "very",
    "too", "also", "just", "still", "again", "now", "today", "yesterday",
    "due", "some", "any", "all", "one", "two", "few", "many", "multiple",
    "get", "got", "getting", "need", "needs", "issue", "problem", "report",
    "complaint", "sir", "madam", "kindly", "near", "outside", "inside",
    "behind", "front", "beside", "next", "above", "below", "class",
    "classroom", "room", "lab", "block", "floor", "building", "corridor",
    "entrance", "campus", "college", "continuous", "continuously", "come",
    "coming", "out", "up", "down", "large", "big", "small", "hai", "hain",
    "ho", "raha", "rahi", "rahe", "aa", "gaya", "gayi", "me", "mein", "ka",
    "ki", "ke", "se", "par"
];

// Words that cannot change how serious a report is. Unlike STOPWORDS, this
// leaves out words such as "coming", "down" and "big".
const FILLERS = [
    "a", "an", "the", "is", "are", "was", "were", "it", "its", "this", "that",
    "these", "those", "there", "here", "i", "we", "my", "our", "of", "in",
    "on", "at", "for", "with", "and", "or", "has", "have", "had", "please",
    "very", "just", "only", "still", "again", "now", "today", "yesterday",
    "some", "any", "one", "small", "minor", "sir", "madam", "kindly", "near",
    "sign", "signs", "cr", "class", "classroom", "room", "lab", "block", "floor",
    "building", "corridor", "campus", "college", "hall",
    "canteen", "library", "hostel", "gate", "garden", "ground", "office",
    "hai", "hain", "ho", "raha", "rahi", "rahe", "aa", "gaya", "gayi", "me",
    "mein", "ka", "ki", "ke", "se", "par"
];

// Correctly spelled words that are one letter away from a word above. Without
// this list, "photo attached" would be read as "photo attacked".
const NOT_TYPOS = [
    "meeting", "pain", "aged", "aging", "selling", "attached", "painter",
    "charged", "sleeping", "seeking", "printed", "raising", "detective",
    "ranging", "bearing", "shipping", "scattered", "failing", "filling",
    "breeding", "cooking", "explore", "explored", "evaluate", "evaluation",
    "sinking", "unclear", "freed", "slapped", "slapping", "spelling",
    "scanned", "teaches", "shipped", "cleaned", "charted", "sweeping",
    "handing", "processor", "sticking", "commuter", "seeming", "protector",
    "skipped", "skipping", "stacked", "swelling", "pets", "chloride",
    "amusing", "betting", "burying", "stalled", "stamped", "pointer",
    "downing", "stinging", "blending", "raiding", "boating", "clearer",
    "sipping", "tipping", "interned", "robbers"
];

const NEGATIONS = ["no", "not", "without", "never"];

// Words after which an earlier "no" stops counting, as in "no fire only smoke"
// and "can not stop the fire"
const CONTRASTS = [
    "only", "just", "still", "stop", "stopped", "control", "controlled",
    "contain", "contained", "extinguish", "extinguished", "put", "handle"
];

module.exports = {
    CONCEPTS,
    RULES,
    STOPWORDS,
    FILLERS,
    NOT_TYPOS,
    NEGATIONS,
    CONTRASTS
};
