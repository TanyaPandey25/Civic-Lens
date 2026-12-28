// Which department looks after which issue categories. An admin without a
// department is a main admin and looks after everything, including "Other".
const DEPARTMENTS = [
    { id: "electrical", name: "Electrical", categories: ["Electrical"] },
    { id: "it", name: "IT Support", categories: ["IT & Equipment"] },
    { id: "plumbing", name: "Plumbing & Water", categories: ["Water"] },
    { id: "housekeeping", name: "Housekeeping", categories: ["Sanitation"] },
    { id: "maintenance", name: "Maintenance", categories: ["Infrastructure", "Furniture"] },
    { id: "security", name: "Safety & Security", categories: ["Safety"] }
];

const CATEGORIES = DEPARTMENTS.flatMap(department => department.categories);

const findDepartment = (id) =>
    DEPARTMENTS.find(department => department.id === id) || null;

module.exports = { CATEGORIES, DEPARTMENTS, findDepartment };
