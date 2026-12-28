// Every place a student can choose. Change this file when the campus changes;
// the report form and the filters in Explore Issues both read it.
//
// A saved location looks like one of these:
//   PJ Block, Floor 2, CR-203
//   PJ Block, Floor 2, Washroom (left end)
//   PJ Block, Floor 2, DBMS Lab (near CR-203)
//   PJ Block, Floor 2, DBMS Lab (near CR-203, second row)
//   PJ Block, Central Library
//   Sports Complex (badminton court)
//   Outside, Parking area (near gate 2)
//   Outside (behind the workshop)

const floorName = (number) =>
    number === 0 ? "Ground Floor" : `Floor ${number}`;

const numbered = (name, first, count) =>
    Array.from({ length: count }, (_, index) => `${name}${first + index}`);

// Floors from the ground floor up to the given one
const createFloors = (top, getPlaces) =>
    Array.from({ length: top + 1 }, (_, number) => ({
        name: floorName(number),
        ...getPlaces(number)
    }));

// CR-001 to CR-008 on the ground floor, CR-101 to CR-108 on floor 1
const classrooms = (count) => (number) => ({
    classrooms: numbered(`CR-${number}0`, 1, count),
    labs: []
});

const SHARED_AREAS = ["Corridor", "Stairs", "Lift", "Washroom"];

// PJ Block's staircases are named by what they are next to
const PJ_SHARED_AREAS = [
    "Corridor",
    "Lift",
    "Staircase near lift",
    "Staircase near accounts section",
    "Washroom"
];

const PJ_GROUND_FLOOR = {
    classrooms: [],
    labs: [],
    rooms: [
        "Auditorium 1",
        "Auditorium 2",
        "Reception",
        "Open walking area",
        "Administrative offices",
        "Accounts section",
        "Principal's office"
    ]
};

const BUILDINGS = {
    // hasOtherLabs: labs that are not in the list, so the student types the name
    "PJ Block": {
        floors: createFloors(7, number =>
            number === 0 ? PJ_GROUND_FLOOR : classrooms(8)(number)
        ),
        sharedAreas: PJ_SHARED_AREAS,
        libraries: ["Central Library", "Reference Library"],
        hasOtherLabs: true
    },
    "PG Block": {
        floors: createFloors(7, number =>
            number === 0
                ? { ...classrooms(2)(number), rooms: ["Open area"] }
                : classrooms(8)(number)
        ),
        hasOtherLabs: true
    },
    "Science Block": {
        floors: createFloors(3, number => ({
            classrooms: [],
            labs: number < 2
                ? numbered("Chemistry Lab ", number * 2 + 1, 2)
                : numbered("Physics Lab ", (number - 2) * 2 + 1, 2)
        }))
    },
    "Mechanical Block": {
        floors: createFloors(3, number => ({
            ...classrooms(3)(number),
            labs: [
                ...numbered("Lab ", 1, 3),
                ...(number === 0 ? ["IDEA Lab"] : [])
            ]
        }))
    },
    "APS Block": {
        floors: createFloors(5, classrooms(8)),
        hasOtherLabs: true
    },
    // No floors or classrooms, only an optional description of the spot
    "Sports Complex": { floors: [], example: "badminton court" },
    "Canteen": { floors: [], example: "near the counter" }
};

// Full names for the menus. The short name is saved with the report.
const FULL_NAMES = {
    "Central Library":
        "Central Library (B.S. Narayan Memorial Knowledge Resource Centre)"
};

export const getFullName = (place) => FULL_NAMES[place] || place;

const findFloor = (building, name) =>
    BUILDINGS[building]?.floors.find(floor => floor.name === name);

const getSharedAreas = (building) =>
    BUILDINGS[building]?.sharedAreas || SHARED_AREAS;

// What a student might type under "Where exactly?"
export const getDetailExample = ({ isOutside, building, room }) => {
    if (isOutside) return "near gate 2";
    if (BUILDINGS[building]?.example) return BUILDINGS[building].example;

    return getSharedAreas(building).includes(room)
        ? "left end"
        : "near the window";
};

export const BUILDING_NAMES = Object.keys(BUILDINGS);

export const OUTSIDE = "Outside";
export const SOMEWHERE_ELSE = "Somewhere else";

export const OUTDOOR_SPOTS = [
    "Main gate",
    "Parking area",
    "Sports ground",
    "Garden",
    "Road or pathway",
    SOMEWHERE_ELSE
];

export const EMPTY_PLACE = {
    isOutside: false,
    building: "",
    floor: "",
    room: "",
    lab: "",
    spot: "",
    detail: ""
};

export const getFloors = (building) =>
    (BUILDINGS[building]?.floors || []).map(floor => floor.name);

export const getLibraries = (building) => BUILDINGS[building]?.libraries || [];

// Whether a student may type a lab name. The lab is found by the classroom
// next to it, so the chosen floor needs classrooms.
export const hasOtherLabs = (building, floorName) =>
    Boolean(BUILDINGS[building]?.hasOtherLabs) &&
    findFloor(building, floorName)?.classrooms.length !== 0;

// The rooms on a floor, in named groups. Empty for a library.
export const getRoomGroups = (building, floorName) => {
    const floor = findFloor(building, floorName);

    if (!floor) return [];

    return [
        { name: "Classrooms", rooms: floor.classrooms },
        { name: "Labs", rooms: floor.labs },
        { name: "Rooms and open areas", rooms: floor.rooms || [] },
        { name: "Shared areas", rooms: getSharedAreas(building) }
    ].filter(group => group.rooms.length > 0);
};

// Commas and brackets separate the parts of a saved location
const cleanText = (text) =>
    text.replace(/[,()]+/g, " ").replace(/\s+/g, " ").trim();

const withDetail = (place, detail) => detail ? `${place} (${detail})` : place;

const formatLabName = (lab) =>
    /\blab(s|oratory|oratories)?\b/i.test(lab) ? lab : `${lab} Lab`;

// Turns the choices in the report form into the location that is saved.
// Returns "" while something is still missing.
export const formatPlace = (place) => {
    const { isOutside, building, floor, room, spot } = place;
    const detail = cleanText(place.detail);
    const lab = cleanText(place.lab);

    if (isOutside) {
        if (!spot) return "";
        if (spot !== SOMEWHERE_ELSE) {
            return withDetail(`${OUTSIDE}, ${spot}`, detail);
        }

        return detail ? withDetail(OUTSIDE, detail) : "";
    }

    if (!building) return "";
    if (getFloors(building).length === 0) return withDetail(building, detail);
    if (getLibraries(building).includes(floor)) {
        return withDetail(`${building}, ${floor}`, detail);
    }
    if (!floor || !room) return "";

    if (lab && hasOtherLabs(building, floor)) {
        return withDetail(
            `${building}, ${floor}, ${formatLabName(lab)}`,
            [`near ${room}`, detail].filter(Boolean).join(", ")
        );
    }

    return withDetail(`${building}, ${floor}, ${room}`, detail);
};

// Splits a saved location for the filters. "area" is the floor, library or
// outdoor spot.
export const parsePlace = (location = "") => {
    const [building = "", area = "", room = ""] = location
        .replace(/\s*\([^()]*\)\s*$/, "")
        .split(",")
        .map(part => part.trim());

    return {
        building,
        area: building === OUTSIDE && !area ? SOMEWHERE_ELSE : area,
        room
    };
};
