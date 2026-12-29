// Understands Kannada typed in English letters, as in "class nalli fan kelsa
// madtilla". Known words are replaced with English ("class in fan not
// working") before a report is analysed, so everything that understands
// English also works for Kannada. The report itself is saved as it was typed.
const { CONCEPTS } = require("./lexicon");

// English on the left, the ways to say it on the right. Spelling differences
// such as "madtilla", "maadthilla" and "madta illa" are handled by toKey.
// After a verb, * stands for "is happening" and ! for "is not happening".
const GLOSSARY = {
    // ----- Not working or broken -----
    "not working":
        "kelsa mad!, kelsa ag!, kelasa mad!, kelasa ag!, " +
        "work ag!, work mad!, ag!, start ag!, " +
        "tirug!, tirg!, sari illa, sariyilla, sariyagilla, sari agilla, " +
        "nadi!, od!, hogide, hoytu, hogbittide, light hogide, light uri!, " +
        "light uriy!, bulb uri!, bulb uriy!, uri!, uriy!",
    "stopped working":
        "band agide, bandh agide, nintide, nintu hogide, ninthogide, " +
        "nintoytu, off agide, stop agide",
    "not turning on": "on ag!, hatt!, hattalla",
    "not opening":
        "open ag!, open madoke agtilla, tegiyoke agtilla, " +
        "tegiyakke agtilla, tegey!",
    "not closing": "close ag!, muchoke agtilla, muchakke agtilla, much!",
    "not cooling": "cool ag!, cooling ag!, tampag!",
    "can not use":
        "use madoke agtilla, use madakke agtilla, balasoke agtilla",
    broken:
        "muridide, murdide, muridive, muridave, murididave, murdogide, " +
        "muridogide, muridu hogide, murid hogide, muridoytu, murdoytu, " +
        "murdu hogide, kettide, kettogide, kettu hogide, kettoytu, " +
        "kettidave, odedide, odedogide, odedu hogide, odhogide, " +
        "odedoytu, odedogi, murdogi, muridogi, kittogide, kittu hogide, " +
        "kitogide, halagide, halagogide, break agide",
    damaged: "damage agide",
    torn: "haridide, haridogide, haridu hogide",
    loose: "alladta ide, alladt*, loose agide, sadila agide, sadilagide",
    flickering: "blink ag*, blink agide, minuk*",
    "making noise":
        "sadda mad*, sadda bar*, shabda mad*, shabda bar*, sound mad*, " +
        "sound bar*",
    noise: "sadda, shabda",
    "please repair":
        "repair madi, repair madsi, repair madisi, sari madi, sari madsi, " +
        "sari madisi, ripair madi",
    slow: "nidhana, nidhanavagi",
    "not visible": "kan!, kaanis!, kans!",

    // ----- Fire, smoke, gas and explosions -----
    fire: "benki, benkiya",
    "on fire":
        "benki hattide, benki hatkondide, benki hattkondide, " +
        "benki hattikondide, benki biddide, benki hatt*, benki hattittu",
    "fire was put out":
        "benki aarisidare, benki aarogide, benki aari hogide, " +
        "benki aarisi aagide",
    "can not stop the fire": "benki aarisoke agtilla, benki aaris!",
    burning: "uri*, uriy*",
    "light is on": "light uri*, light uriy*, bulb uri*, bulb uriy*",
    burnt: "suttide, suttogide, suttu hogide, suttoytu",
    "burning smell":
        "sutta vasane, suttu vasane, suttiro vasane, sutta smell, " +
        "suttiro smell",
    smoke: "hoge, hogeya",
    cigarette: "cigarette sed*, sigaret sed*, sed*, bidi sed*",
    "gas leak":
        "gas vasane, gas smell bar*, gas sor*, gas leak ag*, " +
        "gas leak agide",
    "chemical smell": "chemical vasane",
    explosion: "spota, sfota, sphota",
    exploded: "sidiyitu, sididide, blast aytu, blast agide",

    // ----- Electricity -----
    "not getting shock": "shock hode!, shock hodey!, current hode!",
    "electric shock":
        "shock hodi*, shock hode*, shock hod*, shock hoditu, shock hodide, " +
        "shock hodeetu, shock hodtu, shock bar*, shock ag*, shock aytu, " +
        "current hodi*, current hode*, current hod*, current hoditu, " +
        "current hodide",
    "switch board leaking":
        "switch board olage hog*, switchboard olage hog*, " +
        "switch board olage bar*, switchboard olage bar*, " +
        "socket olage hog*, socket olage bar*",
    spark: "kidi, kidigalu, kidi bar*, kidi har*, spark bar*",
    electricity: "vidyut, vidyuth, karentu",
    "power cut":
        "current hogide, current hoytu, current hogbittide, power hogide, " +
        "power hoytu, vidyut hogide, karentu hogide",
    wire: "tanti, tantigalu",
    "exposed wire":
        "wire open ide, wire horage bandide, wire horage ide, wire kaans*, " +
        "wire kaan*, tanti kaan*, open wire",
    "cut wire": "wire cut agide, wire kat agide",
    light: "belaku",

    // ----- People in danger -----
    trapped:
        "sikkakondidare, sikkakondidane, sikkakondidale, sikkakondidini, " +
        "sikkakondidivi, sikkondidare, sikkondidane, sikkondidale, " +
        "sikkondidini, sikkondidivi, sikhakondidare, sikhakondidane, " +
        "sikhakondidale, silukidare, silukidane, silukidale, " +
        "silukikondidare, silukikondidane, silukikondidale, " +
        "sikkakondvi, sikkakondru, sikhakondvi, sikhakondru, sikkondvi, " +
        "sikkondru, sikkakondbittidivi, sikkakondbittidare, " +
        "sikki bididdare, sikhakondidini, sikhakondidivi",
    stuck:
        "sikkakondide, sikkondide, sikhakondide, silukide, silukikondide",
    "locked inside":
        "lock agidare, lock agidane, lock agidale, lock agidini, " +
        "lock agidivi",
    "can not get out":
        "horage baroke agtilla, horage barokke agtilla, " +
        "horage barakke agtilla, horage baralu agtilla",
    "can not breathe":
        "usiru katt*, usiru kattide, usiru kattkondide, usiru bartilla, " +
        "usiradoke agtilla, usiradokke agtilla, usiradakke agtilla, " +
        "usirata kashta, usiradakke kashta, usiradokke kashta, usiradoke kashta, usiru tagoloke agtilla, " +
        "usiru tegedukolloke agtilla",
    unconscious:
        "prajne tappide, prajne tappi biddidane, prajne tappi biddidale, " +
        "prajne tappi biddidare, prajne tappidane, prajne tappidale, prajne illa, prajne illade, " +
        "prajne hogide, pragne tappide, pragne tappidane, " +
        "pragne tappidale, pragne illa, gnana tappide, gnana illa, " +
        "jnana tappide, jnana illa, murche hogidane, murche hogidale, " +
        "murche hogidare, murche",
    fainted:
        "tale suttu bandu biddidane, tale suttu bandu biddidale, " +
        "tale suttu bandu bidda, tale suttu bandu bidlu, " +
        "tale suttu bandu bidru, tale sutti bidlu, tale sutti bidru, " +
        "tale sutti biddidane, tale sutti biddidale, tale sutti biddidare, " +
        "tale sutti bidda, tale sutti biddalu, tale sutti biddaru, " +
        "tale tirugi biddidane, tale tirugi biddidale, tale tirugi biddaru",
    dizzy: "tale sutt*, tale suttu bar*",
    "not responding to anyone": "eld!, yel!, eddel!, eddeltilla, yeltilla",
    injured:
        "gaya, gaya agide, gayagide, gayagondidare, gayagondidane, " +
        "gayagondidale, pettu, pettagide, pettu agide, pettu biddide",
    "no one was hurt":
        "yarigu gaya agilla, yarigu gayagilla, yarigu pettu agilla, " +
        "yarigu pettagilla, yarigu enu agilla, yarigu yenu agilla",
    bleeding: "rakta, rakta bar*, rakta sor*, rakta srava, raktasrava",
    "broken arm": "kai muridide, kai murdide, kai murdogide",
    "broken leg":
        "kalu muridide, kalu murdide, kalu murdogide, kalu murid hogide",
    "broken bone":
        "kai murkondidane, kai murkondidale, kalu murkondidane, " +
        "kalu murkondidale, mule muridide, mule murdide",
    pain: "novu, noyuttide, noyta ide",
    "chest pain": "ede novu, yede novu",
    "heart attack": "hrudayaghata, hrudayagata",
    vomiting: "vanti, vanti mad*, vanti ag*, vanthi",
    seizure: "fits bandide, fits bar*",
    accident: "apaghata, apagata, apaghatha",
    died:
        "sattidane, sattidale, sattidare, sattogidane, sattogidale, " +
        "sattu hogidane, sattu hogidale, satta, sattaru",
    sick: "husharilla, hushar illa, arogya sari illa",
    poison: "visha",
    drowning:
        "mulugtidane, mulugtidale, mulugtidare, mulugidane, mulugidale, " +
        "mulugidare",
    fighting:
        "jagala, jagla, jagala mad*, jagala ag*, " +
        "hodedata",
    "beating each other": "hodedadtidare, hodedatidare, hodedadkotidare",
    beating:
        "hoditidare, hoditidane, hodiyuttidare, hodiyuttidane, hodedidare, " +
        "hodedidane, hodedru, hodidru, hodidare, hodidane",
    knife: "chaku, chakuvinda",
    stabbed: "chuchidare, chuchidane, chuchidru",
    gun: "banduku",
    threatening:
        "bedarike, bedarike hak*, bedaris*, bedars*, hedaris*, hedars*",
    rape: "atyachara",
    harassing: "kirukula, kiruku*, kata kod*, kaat kod*, torture kod*",
    bullying: "chudais*, chudays*, regis*, regs*",
    "is following": "himbalis*, himbals*",
    stranger: "aparichita, aparichitaru",
    intruder: "nuggidare, nuggidane, olage nuggidare, olage nuggidane",
    suicide: "atmahatye, aatma hatye, atmahatya",
    "trying to jump":
        "jump madoke hog*, jump madakke hog*, haroke hog*, harakke hog*, " +
        "jigiyoke hog*, jump mad*",
    "send help": "kapadi, kaapaadi",
    "please help": "sahaya madi, sahaya beku, help madi",
    danger: "apaya, apaya ide",
    dangerous: "apayakari, apayakariyagide",
    emergency: "turtu paristiti, tuthu paristiti, turtu paristhithi",
    urgent: "turtu, tuthu",

    // ----- Falling and structures -----
    fell:
        "biddide, biddidane, biddidale, biddidare, biddogide, " +
        "biddu hogide, bidda, biddaru, biddalu, bidlu, bidru, biddoytu, biddive, " +
        "bidbittide, biddbitta",
    "fell from":
        "inda biddidane, inda biddidale, inda biddidare, inda bidda, " +
        "inda biddalu, inda biddaru",
    "from above": "mele inda, melinda",
    falling: "bil*, bilta ide, udur*",
    "about to fall":
        "bilo hage ide, bilo tara ide, bilo hagide, biluva hage ide, " +
        "biluva hagide, bilo tarah ide, beelo haage ide",
    "may fall any time":
        "yavaga bekadru bilbahudu, yavaga beku adru bilbahudu, " +
        "bilbahudu, bilabahudu, yavaga bekadru bil*, yavaga beku adru bil*, yavaga bekadaru bil*",
    "paint peeling off": "paint udur*, banna udur*, paint hog*",
    collapsed:
        "kusidide, kusidu biddide, kusidu biddidane, kusidu biddidale, " +
        "kusid bidda, kusid biddalu, kusidbiddide, kusita, kusi*",
    crack: "biruku, birku, biruku bittide, crack bittide, crack bandide",
    hanging: "netad*, nitad*, jotad*, jotu bidd*, neta*, nita*",
    ceiling: "chavani, chavaniya",
    wall: "gode, godegalu",
    door: "bagilu, baglu, bagila",
    window: "kitaki, kitki, kitiki, kitkiya, kidki",
    stairs: "mettilu, metlu, mettalu, mettilugalu",
    road: "raste",
    pothole: "gundi, gundigalu, raste gundi",
    "deep pit": "alavada gundi",
    pole: "kamba",
    tree: "mara, marada",
    branch: "kombe, kombegalu",
    glass: "gaju, gajina, gajinu",
    "glass pieces": "gajina churu, gaju churu, gajina churugalu",
    lock: "biga",
    locked: "biga hakide, biga hakidare",
    building: "kattada",
    floor: "nela, mahadi, antastu",
    room: "kotadi",

    // ----- Water and drains -----
    water: "niru, nir, nirina",
    "drinking water":
        "kudiyo niru, kudiyuva niru, kudyo niru, kudiyo nirina",
    tap: "nalliyinda, nalli inda, nirina nalli, nalliya",
    "water tank": "nirina tanki, tanki, nirina tank",
    leaking: "sor*, leak ag*, leak agide, leakage ide, tottik*, hanik*",
    "water leaking": "niru bil*, niru sor*, niru tottik*, niru hanik*",
    "water entering":
        "niru nugg*, niru nuggide, niru olage bar*, niru olage bandide",
    "rain water": "male niru, male nirina",
    raining: "male bar*, male bandide",
    "flooded with water":
        "niru tumbide, niru tumbkondide, niru tumbikondide, " +
        "niru tumbi hogide",
    waterlogged:
        "niru nintide, niru nintkondide, niru nintu hogide, niru nintive",
    "contaminated drinking water":
        "kudiyo niru galiju, kudiyo niru kolaku, kudiyo niru clean illa, " +
        "kudiyo niru vasane, kudiyo niru sari illa",
    "dirty water":
        "kolaku niru, galiju niru, kole niru, niru galiju, niru kolaku, " +
        "niru kolakagide, niru clean illa, niru svacha illa, " +
        "niru svachavagilla",
    "water smells":
        "niru vasane bar*, niru vasane ide, niru smell bar*",
    "worms in the water":
        "niralli hula, nirinalli hula, niru nalli hula, niralli hulu, " +
        "niralli hulagalu, nirinalli hulagalu",
    "drain is blocked":
        "charandi block agide, charandi kattkondide, niru hog!, " +
        "charandi jam agide",
    "drain is overflowing": "charandi tumbi har*, charandi tumbi hariy*",
    "toilet overflow": "toilet tumbi har*, toilet tumbi hariy*",
    drain: "charandi",
    overflowing: "tumbi har*, tumbi hariy*, tumbi chell*, overflow ag*",
    full: "tumbide, tumbi hogide, tumbogide, tumbkondide",
    blocked:
        "block agide, kattkondide, kattikondide, jam agide",
    wet: "odde, odde agide, oddeyagide",
    slippery: "jar*, jarike, jarutte",
    "slipped and fell":
        "jari biddidane, jari biddidale, jari biddidare, jari bidda, " +
        "jari biddalu, jari biddaru, jari bil*",

    // ----- Dirt, smells and food -----
    dirty:
        "galiju, galij, galijagide, kolaku, kolakagide, kole, kole agide, " +
        "koleyagide, gabbu, gabbagide",
    "not clean":
        "svacha illa, svachavagilla, svachagilla, clean illa, " +
        "clean agilla, clean agi illa",
    "not cleaned": "clean mad!, clean madilla, clean madlilla, " +
        "gudis!, gudsilla, kasa gudis!, kasa gudsilla, kasa tegey!",
    "please clean":
        "clean madi, clean madsi, clean madisi, svacha madi, svacha madsi",
    garbage: "kasa, kasada, kasa biddide, kasa bididde, kasa bidide",
    dustbin: "kasada butti, kasada dabba, kasada buti",
    "bad smell":
        "vasane, vasne, vasane bar*, ketta vasane, durvasane, durnata, " +
        "gabbu vasane, gabbu nata, nata bar*, naar*, smell bar*",
    toilet: "shauchalaya, shouchalaya, kakkasu",
    bathroom: "bachalu mane, snanada mane",
    food: "uta, tindi",
    "stale food":
        "uta halagide, uta kettide, uta kettogide, uta halaside, " +
        "halasida uta, halsida uta",
    "insects in food":
        "utadalli hula, utadalli hulu, uta nalli hula, utadalli hulagalu, " +
        "utadalli jirale",

    // ----- Animals -----
    snake: "havu, haavu, hav, havugalu",
    cobra: "nagara havu, nagarahavu",
    dog: "nayi, nayigalu, naygalu",
    "stray dog": "bidi nayi, bidi nayigalu, bidi naygalu",
    "dog bite":
        "nayi kachide, nayi kachtu, nayi kachbittu, nayi kachbidtu, nayi kachchitu, nayi kachidhe, " +
        "nayi kadidide, nayi kadiyitu, nayi kachbittide",
    bitten: "kachide, kachtu, kachbittu, kachbidtu, kachidide, kadidide, kachbittide",
    biting: "kach*",
    stung:
        "jenu kachide, jenu hula kachide, jenu nona kachide, " +
        "jenu kach*, jenu hula kach*, chelu kachide",
    monkey: "koti, kotigalu, mangagalu",
    bees: "jenu, jenu hula, jenu nona, jenu nonagalu",
    beehive: "jenugudu, jenu gudu",
    scorpion: "chelu",
    leopard: "chirate",
    insect: "hula, hulu, hulagalu, hulugalu",
    cockroach: "jirale, jirle, jiralegalu, jirlegalu",
    rat: "iligalu",
    mosquito:
        "solle, sollegalu, solle kach*, solle kachide, sollegalu kach*",
    termite: "geddalu, gedalu",
    cat: "bekkugalu",
    cow: "hasu, hasugalu",

    // ----- Theft -----
    thief: "kalla, kallaru",
    stolen:
        "kallatana, kallatana agide, kalavu, kaddidare, kaddidane, " +
        "kaddu hogidare, kaddogidare, kadkond hogidare, kallatana madidare",
    lost: "kaledu hogide, kaledogide, kalkondidini",

    // ----- Furniture -----
    chair: "kurchi, kurchigalu",
    table: "meju, mejina, mejugalu",
    cupboard: "kapatu, bidu",

    // ----- Heat -----
    hot: "bisi, bisi ide",
    "very hot": "tumba bisi, tumba bisi ide, tumba sekhe",
    "heating up": "bisi ag*, bisi agide, heat ag*, heat agide",
    overheating: "over heat ag*, overheat ag*",

    // ----- People -----
    someone: "yaro, yaaro, obba, obbaru, obbanu, obbalu, yarigo",
    girl: "hudugi, hudgi, hudugiyaru, hudgiru, hudugige",
    boy: "huduga, hudga, hudugaru, hudgru, hudugru, huduganige",
    people: "jana, janaru",
    child: "magu, makkalu",
    student: "vidyarthi, vidyarti, vidyarthigalu, vidyarthini",
    friend: "gelati, geleya, snehita, snehite",
    "no one": "yaru illa",
    "some people": "kelavaru, kelavru",
    "two people": "ibbaru",
    we: "navu",
    i: "nanu",
    head: "tale",
    eye: "kannu",
    "no security guard": "security illa, security guard illa",

    // ----- Linking words -----
    and: "mattu, hagu, haage, matte",
    but: "adre, adare, adru, adaru",
    very: "tumba, bahala, jasti",
    in: "alli, dalli, olage, olagade",
    everywhere: "ella kade, ellakade",
    all: "ella",
    big: "dodda",
    always: "yavagalu, yavaglu",
    only: "ashte",
    without: "illade",
    difficult: "kashta",
    days: "dina, dinagalu",
    week: "vara",
    night: "ratri",
    morning: "beligge",
    flowing: "harit*, hariyuttide",
    "to sit": "kutkoloke, kutkolakke, kutkollakke, kulitukollalu",
    near: "hattira, hatra, pakka, pakkadalli",
    on: "mele",
    under: "kelage, kelagade",
    outside: "horage, horagade",
    behind: "hinde",
    front: "munde",
    here: "illi",
    our: "namma, nammage",
    my: "nanna",
    this: "idu, adu, ivu",
    one: "ondu",
    two: "eradu, yeradu",
    now: "iga, igale",
    yesterday: "ninne, ninneyinda",
    today: "ivattu, ivatthu, ivattinda",
    please: "dayavittu, dayamadi, dayavittu madi",
    "come fast": "bega banni, bega baa",
    quickly: "bega",
    holding: "hidkondidare, hidkondidane, hidkondidale, hidkond",
    spilled: "chellide, chelliddare, chellidare, chellogide",
    "after eating": "tindu, tinda mele, tindmele, tindidmele",
    "when touched": "muttidre, muttidare, mutdre, touch madidre",
    problem: "tondare, tondre, tondare ag*, tondare ide, samasye",
    "": "agide, agive, agidave, ag*, aytu, ayitu, mad*, madi, madidare, madsi, madisi, " +
        "swalpa, svalpa, kuda, nodi, banni, bandide, bar*, anta, tara, " +
        "ide, ive, idave, idare, idane, idale, ayte, aite, aithe, iddare, " +
        "iddane, iddale, irodu, inda, ge"
};

// Words that turn what comes before them into "no ...", as in "niru illa"
const MISSING = "illa, bar!, bandilla, barlilla, sig!, agilla, ilva, iralla, yenu illa, enu illa";

// Also English or Hindi words, such as "gaya". They only count in a report
// that has other Kannada words in it.
const SHARED_WORDS =
    "ninne, melinda, alli, dina, vara, ella, navu, nanu, matte, solle, visha, tara, mara, nanna, jana, odde, " +
    "kalla, uta, dalli, gaya, illi, hula, kidi, mele, bisi, idu, adu, " +
    "kasa, koti, gundi, ide, ayte, chaku, kidki, sadda, bidu, madi, inda, " +
    "kuda, ge, pakka, bega, hinde, munde, iga, satta, nodi, obba, " +
    "gode, meju, neta*";

// Endings that Kannada adds to a noun, as in "washroomnalli" (in the
// washroom) and "benkiyinda" (from the fire)
const ENDINGS = [
    ["inalli", " in"], ["nalli", " in"], ["dalli", " in"], ["yalli", " in"],
    ["valli", " in"], ["galalli", " in"], ["alli", " in"],
    ["yinda", ""], ["dinda", ""], ["vinda", ""],
    ["ninda", ""], ["inda", ""],
    ["galu", ""], ["yige", ""], ["ige", ""], ["kke", ""], ["ge", ""],
    ["yannu", ""], ["annu", ""], ["ina", ""], ["ya", ""], ["da", ""],
    ["na", ""], ["u", ""]
];

// Places that are not in the word lists of lexicon.js
const PLACE_WORDS = [
    "class", "classroom", "room", "lab", "block", "floor", "corridor",
    "canteen", "library", "hostel", "gate", "garden", "ground", "office",
    "campus", "college", "building", "auditorium", "parking", "hall",
    "mess", "food", "drain", "exam", "side", "bed"
];

// Words that only a double letter tells apart: "illi" is "here"
const LOOKALIKES = { ili: "rat", bekku: "cat", beku: "need" };

const HAPPENING = [
    "tide", "tite", "tade", "te", "ta", "tive", "tidare", "tidane",
    "tidale", "tidave", "tare", "tane", "tale", "tidini", "tidivi", "tiro"
];

const NOT_HAPPENING = [
    "tilla", "illa", "tirlilla", "tiralilla", "lilla", "olla", "alla", "talla"
];

// Reduces the many ways to spell a word to one: "maadthilla", "madutilla"
// and "madta illa" all become "madtila"
const toKey = (words) =>
    words
        .map(word =>
            word
                .toLowerCase()
                .replace(/ee|ii/g, "i")
                .replace(/oo|uu/g, "u")
        )
        .join("")
        .replace(/([tdbkgpc])h/g, "$1")
        .replace(/sh/g, "s")
        .replace(/w/g, "v")
        .replace(/(.)\1+/g, "$1")
        .replace(/((?<=.)u)?ta?i(?=(d(e|are|ane|ale|ave|ini|ivi)|te|la|ve|ro)$)/, "ti")
        .replace(/(?<=.)ut(?=(ade|are|ane|ale|e|a)$)/, "t");

const expand = (phrase) => {
    if (phrase.endsWith("*")) {
        return HAPPENING.map(ending => phrase.slice(0, -1) + ending);
    }

    if (phrase.endsWith("!")) {
        return NOT_HAPPENING.map(ending => phrase.slice(0, -1) + ending);
    }

    return [phrase];
};

const toKeys = (phrases) =>
    phrases
        .split(",")
        .map(phrase => phrase.trim())
        .flatMap(expand)
        .map(phrase => toKey(phrase.split(" ")));

const meanings = new Map();

for (const [english, phrases] of Object.entries(GLOSSARY)) {
    for (const key of toKeys(phrases)) {
        if (!meanings.has(key)) meanings.set(key, english);
    }
}

// Verbs do not take the endings of nouns
const nouns = new Map(
    Object.entries(GLOSSARY).flatMap(([english, phrases]) =>
        phrases
            .split(",")
            .filter(phrase => !/[*!]$/.test(phrase))
            .map(phrase => [toKey(phrase.trim().split(" ")), english])
    )
);

const missing = new Set(toKeys(MISSING));
const shared = new Set(toKeys(SHARED_WORDS));
const longestKey = Math.max(...[...meanings.keys()].map(key => key.length));

// English words that can have a Kannada ending, and phrases such as "fire
// extinguisher" that "illa" denies as a whole
const englishWords = new Set([
    ...PLACE_WORDS,
    ...Object.values(CONCEPTS)
        .flatMap(concept => concept.phrases)
        .filter(phrase => !phrase.includes(" ") && phrase.length > 2)
]);

const englishPhrases = new Set(
    Object.values(CONCEPTS)
        .flatMap(concept => concept.phrases)
        .filter(phrase => phrase.includes(" "))
);

// "canteenalli" -> "canteen in". Returns null for any other word.
const removeEnding = (word) => {
    const typed = word.toLowerCase();
    const key = toKey([word]);

    if (key.length < 5) return null;

    for (const [ending, meaning] of ENDINGS) {
        for (const spelling of [ending, ending.replace("ll", "l")]) {
            const start = typed.slice(0, -spelling.length);

            if (
                typed.endsWith(spelling) &&
                start.length > 3 &&
                englishWords.has(start)
            ) {
                return { english: start + meaning, isSure: meaning !== "" };
            }
        }

        const root = key.slice(0, -toKey([ending]).length);

        if (!key.endsWith(toKey([ending])) || root.length < 3) continue;

        // The last vowel is often dropped: "niru" (water) and "niralli"
        for (const form of [root, `${root}u`]) {
            if (nouns.get(form)) {
                return {
                    english: nouns.get(form) + meaning,
                    isSure: !shared.has(form)
                };
            }
        }
    }

    return null;
};

// The longest known phrase that starts at a position, or null
const findPhrase = (words, start) => {
    let best = null;

    for (let end = start + 1; end <= words.length; end++) {
        const key = toKey(words.slice(start, end));

        if (key.length > longestKey + 3 || !/^[a-z]+$/.test(key)) break;

        if (missing.has(key)) {
            best = { length: end - start, isMissing: true, isSure: true };
        } else if (meanings.has(key)) {
            best = {
                length: end - start,
                english: meanings.get(key),
                isSure: !shared.has(key)
            };
        }
    }

    return best;
};

// "nalli" is "in" after a place ("class nalli") and otherwise a tap
const readNalli = (words, index) => {
    const next = findPhrase(words, index + 1)?.english;
    const isTap =
        index === 0 ||
        /(alli|^(ee|aa|ondu))$/i.test(words[index - 1]) ||
        ["leaking", "broken", "loose"].includes(next);

    return { length: 1, english: isTap ? "tap" : "in", isSure: true };
};

const readWord = (words, index) => {
    const word = words[index];

    if (/^nall?i$/i.test(word)) {
        const phrase = findPhrase(words, index);

        return phrase?.length > 1 ? phrase : readNalli(words, index);
    }

    const lookalike = LOOKALIKES[word.toLowerCase()];

    if (lookalike) return { length: 1, english: lookalike, isSure: false };

    const phrase = findPhrase(words, index);

    if (phrase) return phrase;

    const noun = removeEnding(word);

    return noun && { length: 1, ...noun };
};

// Puts "no" in front of the thing that is missing
const addMissing = (output) => {
    let start = output.length - 1;

    if (start > 0 && englishPhrases.has(output.slice(-2).join(" "))) start--;

    output.splice(Math.max(0, start), 0, "no");
};

const readClause = (clause) => {
    const words = clause
        .replace(/-(?=n?alli\b|inda\b|ge\b|u\b)/gi, " ")
        .split(/\s+/)
        .filter(Boolean);

    const output = [];
    let isKannada = false;

    for (let index = 0; index < words.length;) {
        const found = readWord(words, index);

        if (!found) {
            output.push(words[index].toLowerCase());
            index++;
            continue;
        }

        if (found.isMissing) {
            addMissing(output);
        } else if (found.english) {
            output.push(...found.english.split(" "));
        }

        isKannada = isKannada || found.isSure;
        index += found.length;
    }

    return { text: output.join(" "), isKannada };
};

// The report with its Kannada words in English. Anything without Kannada in
// it is returned exactly as it is.
const translateKannada = (text) => {
    const original = String(text || "");

    const parts = original.split(/(\s*[.,;:!?()\n]+\s*)/).map((part, index) =>
        index % 2 === 0
            ? readClause(part)
            : { text: part, isKannada: false }
    );

    return parts.some(part => part.isKannada)
        ? parts.map(part => part.text).join("")
        : original;
};

module.exports = { translateKannada };
