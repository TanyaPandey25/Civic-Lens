const { test } = require("node:test");
const assert = require("node:assert/strict");

const { analyzeIssue, analyzeWords } = require("../nlp/analyzeIssue");
const { findDuplicate, isSamePlace } = require("../nlp/duplicates");

// Written the way students might actually phrase things
const EMERGENCIES = {
    fire: [
        "There is a fire in the lab", "fier in the canteen",
        "Flames coming out of the generator room", "curtains are burning",
        "Something smells like it is burning in CR-203",
        "The fire alarm is ringing on the second floor",
        "alarm has been going off for ten minutes",
        "No one has noticed the fire behind the library",
        "canteen kitchen caught fire pls come fast", "2nd floor me aag lagi hai"
    ],
    smoke: [
        "Smoke is coming out of the switchboard", "The socket is smoking",
        "a student noticed the projector smoking", "strange fumes in chemistry lab"
    ],
    gasAndChemicals: [
        "I can smell gas near the canteen", "strong chemical smell in the lab",
        "LPG cylinder is leaking in the mess", "someone dropped acid in the chem lab",
        "ammonia bottle broke", "mercury spilled from a thermometer"
    ],
    electrical: [
        "The socket sparks when I plug in my charger",
        "I got an electric shock from the water cooler",
        "Fan not working and sparks are coming from it",
        "water is dripping on the switchboard",
        "rain water entering the electrical panel",
        "electric wire has fallen on the road", "wires hanging near the staircase"
    ],
    structures: [
        "Plaster falling from the roof", "ceiling fan is about to fall",
        "a big tree fell near the parking", "The balcony slab is hanging",
        "part of the wall collapsed", "window glass fell from the third floor",
        "lift suddenly dropped two floors", "earthquake, everyone is outside"
    ],
    trapped: [
        "Two students are stuck in the lift", "we are stuck in the elevator",
        "someone is locked in the washroom", "I am trapped on the terrace"
    ],
    medical: [
        "A student fainted and is unconscious", "a boy collapsed during the match",
        "girl is not breathing", "my friend is having a seizure",
        "person bleeding badly near gate 2", "bike accident at the main gate",
        "Many students are vomiting after lunch in the canteen",
        "he is having chest pain", "student is unconcious in the hostel",
        "someone fell from the first floor", "it is difficult to breathe in here"
    ],
    violence: [
        "students are fighting in the parking lot", "a man with a knife near the gate",
        "outsiders attacked a student", "someone is threatening students",
        "a student is trying to jump from the terrace"
    ],
    animals: [
        "Snake in the garden", "dog bit a student near the gate",
        "bees attacking people near block 3",
        "Bees everywhere, students are getting stung"
    ],
    declared: [
        "This is an emergency, come quickly", "we need to evacuate the building"
    ]
};

const NOT_EMERGENCIES = [
    "There is no fire extinguisher on this floor",
    "Fire drill notice was not shared", "The window frame is loose",
    "Fire alarm not working", "No smoke or fire, just a broken fan",
    "Students smoking in the washroom", "The door is stuck",
    "The window is stuck", "Lift not working", "The spare chairs are missing",
    "Everything is fine now", "The network firewall blocks our site",
    "Water cooler switch not working", "bulb burnt out in CR-101",
    "Blood donation camp posters are still on the wall",
    "notice board has outdated posters", "emergency light is not working",
    "wifi keeps disconnecting", "the washroom is locked",
    "AC is not cooling", "bench is broken", "projector is not displaying colours",
    "stray dogs near the canteen", "The food in the canteen is expensive",
    "The class is too hot", "water is leaking from the tap",
    "The chair hurts my back", "dustbin is overflowing",
    "The back row chair has a broken leg", "Table has a broken leg",
    "A stray cat keeps entering the lab"
];

for (const [group, texts] of Object.entries(EMERGENCIES)) {
    for (const text of texts) {
        test(`emergency (${group}): ${text}`, async () => {
            // The word lists must catch these even without the language model
            assert.equal(analyzeWords(text).isEmergency, true);

            const result = await analyzeIssue(text);
            assert.equal(result.isEmergency, true);
            assert.equal(result.severity, "High");
            assert.ok(result.severityReason);
        });
    }
}

for (const text of NOT_EMERGENCIES) {
    test(`not an emergency: ${text}`, async () => {
        assert.equal((await analyzeIssue(text)).isEmergency, false);
    });
}

test("severity from wording", async () => {
    const expected = {
        Low: ["chair broken", "light not working", "fan is slow"],
        Medium: ["Water is leaking from the tap", "Lift not working"],
        High: [
            "Corridor is flooded", "The railing is broken on the stairs",
            "open manhole near the gate", "exposed wires in CR-301",
            "seniors are ragging juniors", "drinking water is contaminated",
            "insects in food at the canteen", "this staircase is dangerous",
            "socket is overheating"
        ]
    };

    for (const [severity, texts] of Object.entries(expected)) {
        for (const text of texts) {
            assert.equal((await analyzeIssue(text)).severity, severity, text);
        }
    }
});

test("categories", async () => {
    const expected = {
        "ac not working": "Electrical",
        "fan not working": "Electrical",
        "washroom light not working": "Electrical",
        "Water cooler is not working": "Water",
        "chair is broken": "Furniture",
        "projecter not turning on": "IT & Equipment",
        "wifi is very slow": "IT & Equipment",
        "The classroom ceiling has developed a large crack and needs repair.": "Infrastructure",
        "washroom is dirty": "Sanitation",
        "There is a fire near the socket": "Safety",
        "The electrical socket near the classroom entrance is damaged and sparks": "Electrical",
        "issue": "Other"
    };

    for (const [text, category] of Object.entries(expected)) {
        assert.equal((await analyzeIssue(text)).category, category, text);
    }
});

const issue = (description, location = "PJ Block, Floor 2, CR-203") =>
    ({ description, location });

const isDuplicate = async (a, b) =>
    (await findDuplicate(a, [issue("projector is blurry"), b])) === b;

test("same problem in different words is a duplicate", async () => {
    const pairs = [
        [issue("Fan not working"), issue("The ceiling fan is broken")],
        [issue("tap is dripping"), issue("Water leaking from the tap")],
        [issue("tube light flickering"), issue("Light isn't working")],
        [issue("AC not working since yesterday"), issue("the air conditioner stopped working")],
        [issue("Fire in the room!"), issue("room is on fire, please send help")],
        [issue("washroom is stinking"), issue("toilet smells terrible")],
        [
            issue("fan not working", "lab 203 pj block"),
            issue("the fan in lab 3 isn't working", "lab 203, pj block")
        ]
    ];

    for (const [a, b] of pairs) {
        assert.ok(await isDuplicate(a, b), `${a.description} / ${b.description}`);
    }
});

test("different problems or places are not duplicates", async () => {
    const pairs = [
        [issue("Fan not working"), issue("Light not working")],
        [issue("Chair broken"), issue("Window broken")],
        [issue("Door is stuck"), issue("Window is stuck")],
        [issue("washroom is dirty"), issue("tap is leaking in the washroom")],
        [issue("Fan not working"), issue("Fan not working", "PJ Block, Floor 2, CR-204")],
        [issue("Fan not working"), issue("Fan not working", "PG Block, Floor 2, CR-203")],
        [issue("issue"), issue("chair broken")]
    ];

    for (const [a, b] of pairs) {
        assert.ok(!(await isDuplicate(a, b)), `${a.description} / ${b.description}`);
    }
});

test("reports are only compared within the same place", () => {
    const same = [
        ["PJ Block, Floor 2, CR-203", "PJ Block, Floor 2, CR-203"],
        ["PG Block, Ground Floor, CR-001", "PG Block, Ground Floor, CR-001"],
        ["PJ Block, Ground Floor, Principal's office", "PJ Block, Ground Floor, Principal's office"],
        ["lab 203, pj block", "lab 203, floor 2, pj block"],
        ["PJ Block, Floor 2, DBMS Lab (near CR-203)", "PJ Block, Floor 2, dbms laboratory (near CR-204)"],
        ["PJ Block, Floor 2, Lab (near CR-203)", "PJ Block, Floor 2, Lab (near CR-203)"],
        ["PJ Block, Floor 2, DBMS Lab (near CR-203)", "PJ Block, Floor 2, DBMS Lab (near CR-203, second row)"],
        ["PJ Block, Floor 2, Lab (near CR-203, second row)", "PJ Block, Floor 2, Lab (near CR-203)"],
        ["PJ Block, Floor 2, CR-203", "PJ Block, Floor 2, CR-203 (near the window)"],
        ["PJ Block, Floor 2, CR-203 (second row)", "PJ Block, Floor 2, CR-203 (near the window)"],
        ["PJ Block, Floor 2, Washroom", "PJ Block, Floor 2, Washroom (left end)"],
        ["PJ Block, Floor 2, Washroom (left side)", "PJ Block, Floor 2, Washroom (left end)"],
        ["PJ Block, Central Library", "PJ Block, Central Library"],
        ["PJ Block, Central Library", "PJ Block, Central Library (near the window)"],
        ["Sports Complex", "Sports Complex (badminton court)"],
        ["Canteen", "Canteen (near the counter)"],
        ["Sports Complex (badminton)", "Sports Complex (Badminton court)"],
        ["Outside, Parking area (near gate 2)", "Outside, Parking area (gate 2)"],
        ["Outside (behind the workshop)", "Outside (near the workshop)"]
    ];
    const different = [
        ["PJ Block, Floor 2, CR-203", "PJ Block, Floor 2, DBMS Lab (near CR-203)"],
        ["PJ Block, Floor 2, DBMS Lab (near CR-203)", "PJ Block, Floor 2, Networks Lab (near CR-203)"],
        ["PJ Block, Floor 2, DBMS Lab 1 (near CR-203)", "PJ Block, Floor 2, DBMS Lab 2 (near CR-203)"],
        ["PJ Block, Floor 2, Lab (near CR-203)", "PJ Block, Floor 2, Lab (near CR-204)"],
        ["PJ Block, Central Library", "PJ Block, Reference Library"],
        ["PJ Block, Ground Floor, Auditorium 1", "PJ Block, Ground Floor, Auditorium 2"],
        ["PJ Block, Floor 1, Staircase near lift", "PJ Block, Floor 1, Staircase near accounts section"],
        ["PJ Block, Floor 1, Staircase near lift", "PJ Block, Floor 1, Lift"],
        ["PJ Block, Floor 1, Staircase near lift (left end)", "PJ Block, Floor 1, Staircase near lift (right end)"],
        ["PJ Block, Floor 2, Washroom (near CR-201)", "PJ Block, Floor 2, Washroom (near CR-208)"],
        ["PJ Block, Floor 2, Corridor (opposite CR-203)", "PJ Block, Floor 2, CR-203"],
        ["PJ Block, Floor 2, Lab (near CR-203, second row)", "PJ Block, Floor 2, Lab (near CR-204, second row)"],
        ["Mechanical Block, Ground Floor, IDEA Lab", "Mechanical Block, Ground Floor, Lab 1"],
        ["PJ Block, Floor 1, Washroom", "PJ Block, Floor 2, Washroom"],
        ["Mechanical Block, Ground Floor, Lab 1", "Mechanical Block, Floor 1, Lab 1"],
        ["Science Block, Ground Floor, Chemistry Lab 1", "Science Block, Floor 2, Physics Lab 1"],
        ["Sports Complex (badminton court)", "Sports Complex (basketball court)"],
        ["Outside, Parking area (gate 1)", "Outside, Parking area (gate 2)"],
        ["Outside, Parking area", "Outside, Garden"],
        ["Outside (behind the workshop)", "Outside (near the hostel)"]
    ];

    for (const [a, b] of same) assert.ok(isSamePlace(a, b), `${a} / ${b}`);
    for (const [a, b] of different) assert.ok(!isSamePlace(a, b), `${a} / ${b}`);
});

// Each of these was once judged wrongly
test("simple reports are not exaggerated", async () => {
    const expected = {
        "The door is broken": ["Infrastructure", "Low"],
        "There is a small crack in the wall": ["Infrastructure", "Medium"],
        "There is no power in the classroom": ["Electrical", "Medium"],
        "There is a monkey in the corridor": ["Safety", "Medium"],
        "The fire was put out yesterday": ["Safety", "Medium"],
        "Fire drill tomorrow morning": ["Other", "Low"],
        "The exam was a shock for everyone": ["Other", "Low"]
    };

    for (const [text, [category, severity]] of Object.entries(expected)) {
        const result = await analyzeIssue(text);

        assert.equal(result.isEmergency, false, text);
        assert.equal(result.category, category, text);
        assert.equal(result.severity, severity, text);
    }
});

test("denied dangers are not emergencies", async () => {
    const texts = [
        "There is no fire", "There is no smoke in the lab", "no sign of fire",
        "The switch is not sparking, it is just loose", "There is no gas leak",
        "aag nahi lagi hai", "there was no fight in the canteen"
    ];

    for (const text of texts) {
        assert.equal((await analyzeIssue(text)).isEmergency, false, text);
    }
});

test('a "no" never hides a real danger', async () => {
    const texts = [
        "we can not stop the fire", "The fire was not put out",
        "no fire yet but there is a lot of smoke",
        "There is no fire only smoke",
        "There is no smoke but a student is lying unresponsive",
        "The fire was put out but it has started again",
        "there is no doctor and she is bleeding",
        "the door is broken and a man is trying to get in"
    ];

    for (const text of texts) {
        assert.equal((await analyzeIssue(text)).isEmergency, true, text);
    }
});

test("typos in dangerous words are understood", async () => {
    const texts = [
        "ther is smok coming from the socket", "swich board is sparkng"
    ];

    for (const text of texts) {
        assert.equal(analyzeWords(text).isEmergency, true, text);
    }
});

test("ordinary words are not mistaken for dangerous ones", () => {
    const texts = [
        "photo attached of the broken bench", "cooking class was cancelled",
        "mosquito breeding near the garden", "the meeting room is locked",
        "please treat this soon"
    ];

    for (const text of texts) {
        assert.equal(analyzeWords(text).isEmergency, false, text);
    }
});

test("common Hindi words", async () => {
    const expected = {
        "pankha kharab hai": ["Electrical", "Low"],
        "bijli nahi hai": ["Electrical", "Medium"],
        "paani nahi aa raha hai": ["Water", "Medium"],
        "darwaza toota hai": ["Infrastructure", "Low"],
        "socket se dhua aa raha hai": ["Safety", "High"]
    };

    for (const [text, [category, severity]] of Object.entries(expected)) {
        const result = await analyzeIssue(text);

        assert.equal(result.category, category, text);
        assert.equal(result.severity, severity, text);
    }
});

test("a broken leg is an emergency only if it is a person's", async () => {
    const expected = {
        "The chair is broken and a student has a broken leg": true,
        "My friend has a broken arm": true,
        "Chair has a broken leg": false,
        "The student's chair has a broken leg": false,
        "The table has a broken leg and the student complained": false
    };

    for (const [text, isEmergency] of Object.entries(expected)) {
        assert.equal((await analyzeIssue(text)).isEmergency, isEmergency, text);
    }
});

test("a report about two problems keeps both categories", async () => {
    const getCategories = async (text) => {
        const { category, otherCategories } = await analyzeIssue(text);

        return [category, ...otherCategories].sort();
    };

    assert.deepEqual(
        await getCategories("The projector is broken and the washroom is dirty"),
        ["IT & Equipment", "Sanitation"]
    );
    assert.deepEqual(
        await getCategories("The fan is broken and the light is flickering"),
        ["Electrical"]
    );
    assert.deepEqual(
        await getCategories("The chair is broken and the exam is tomorrow"),
        ["Furniture"]
    );
    assert.deepEqual(
        await getCategories("Chair has a broken leg"),
        ["Furniture"]
    );
    assert.deepEqual(
        await getCategories("The chair is broken and a student has a broken leg"),
        ["Furniture", "Safety"]
    );
});
