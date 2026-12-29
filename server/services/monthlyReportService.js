// Works out the figures for the monthly report. Nothing is saved: the figures
// always come from the issues that are in the database at that moment.
const { DEPARTMENTS } = require("../config/departments");

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

// A month starts at midnight on campus, wherever the server is
const INDIA_OFFSET = 330 * MINUTE;

const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"
];

const SEVERITIES = ["High", "Medium", "Low"];
const STATUSES = ["Reported", "Under Investigation", "Action Taken", "Resolved"];
const NO_DEPARTMENT = "Not assigned";

const toIndianDate = (date) => new Date(new Date(date).getTime() + INDIA_OFFSET);

// "2026-12" to the month's name, start and end. Null when it is not a month
// or lies in the future.
const parseMonth = (text, now = new Date()) => {
    const match = /^(20\d{2})-(0[1-9]|1[0-2])$/.exec(text || "");

    if (!match) return null;

    const year = Number(match[1]);
    const index = Number(match[2]) - 1;
    const start = new Date(Date.UTC(year, index, 1) - INDIA_OFFSET);

    if (start > now) return null;

    const end = new Date(Date.UTC(year, index + 1, 1) - INDIA_OFFSET);

    return {
        name: `${MONTH_NAMES[index]} ${year}`,
        start,
        end,
        isFinished: end <= now
    };
};

// The place without the extra words a student added in brackets
const getPlace = (location = "") =>
    location.replace(/\s*\([^()]*\)\s*$/, "").trim();

// Only those extra words, such as "near the window"
const getSpot = (location = "") =>
    /\(([^()]*)\)\s*$/.exec(location)?.[1].trim() || "";

const getDepartment = (category) =>
    DEPARTMENTS.find(({ categories }) => categories.includes(category))?.name ||
    NO_DEPARTMENT;

const isOpen = (issue) => issue.status !== "Resolved";

const getDaysBetween = (start, end) => (new Date(end) - new Date(start)) / DAY;

// Average days from the first report to "Resolved", or null
const getAverageDays = (issues) =>
    issues.length === 0
        ? null
        : issues.reduce(
            (sum, issue) =>
                sum + getDaysBetween(issue.createdAt, issue.statusChangedAt),
            0
        ) / issues.length;

const createMonthlyReport = (issues, month, now = new Date()) => {
    const isInMonth = (date) => {
        const time = new Date(date);
        return Boolean(date) && time >= month.start && time < month.end;
    };

    const byDate = (field) => (a, b) => new Date(a[field]) - new Date(b[field]);

    const reported = issues
        .filter(issue => isInMonth(issue.createdAt))
        .sort(byDate("createdAt"));

    // Resolved during the month, also when they were reported earlier
    const resolved = issues
        .filter(issue => !isOpen(issue) && isInMonth(issue.statusChangedAt))
        .sort(byDate("statusChangedAt"));

    // Everything reported before the month ended and still not resolved
    const pending = issues
        .filter(issue =>
            isOpen(issue) && new Date(issue.createdAt) < month.end
        )
        .sort(byDate("createdAt"));

    const emergencies = reported.filter(issue => issue.isEmergency);

    const countReported = (matches) => {
        const own = reported.filter(matches);
        return { reported: own.length, pending: own.filter(isOpen).length };
    };

    const departments = [...DEPARTMENTS.map(({ name }) => name), NO_DEPARTMENT]
        .map(name => {
            const isOwn = (issue) => getDepartment(issue.category) === name;
            const ownResolved = resolved.filter(isOwn);

            return {
                name,
                ...countReported(isOwn),
                resolved: ownResolved.length,
                averageDays: getAverageDays(ownResolved)
            };
        })
        .filter(item =>
            item.name !== NO_DEPARTMENT || item.reported || item.resolved
        );

    // Excel does not tell "Canteen" and "canteen" apart either
    const places = new Map();

    for (const issue of reported) {
        const name = getPlace(issue.location);
        const place = places.get(name.toLowerCase()) || { name, count: 0 };

        place.count += 1;
        places.set(name.toLowerCase(), place);
    }

    return {
        month,
        generatedAt: now,
        reported,
        resolved,
        pending,
        openCount: reported.filter(isOpen).length,
        averageDays: getAverageDays(resolved),
        emergencyCount: emergencies.length,
        openEmergencyCount: emergencies.filter(isOpen).length,
        olderPendingCount: pending.filter(issue =>
            new Date(issue.createdAt) < month.start
        ).length,
        departments,
        severities: SEVERITIES.map(name => ({
            name,
            ...countReported(issue => issue.severity === name)
        })),
        statuses: STATUSES.map(name => ({
            name,
            count: reported.filter(issue => issue.status === name).length
        })),
        places: [...places.values()]
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
            .slice(0, 10)
    };
};

module.exports = {
    createMonthlyReport,
    getDaysBetween,
    getDepartment,
    getPlace,
    getSpot,
    parseMonth,
    toIndianDate
};
