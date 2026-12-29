const test = require("node:test");
const assert = require("node:assert/strict");

const {
    createMonthlyReport,
    getSpot,
    parseMonth
} = require("../services/monthlyReportService");
const { createWorkbook } = require("../services/monthlyReportExcel");

const NOW = new Date("2026-12-29T10:00:00Z");

const issue = (changes) => ({
    description: "The fan is not working",
    location: "PJ Block, Floor 2, CR-203 (near the window)",
    category: "Electrical",
    severity: "Low",
    status: "Reported",
    isEmergency: false,
    reportCount: 1,
    createdAt: "2026-12-10T06:00:00Z",
    statusChangedAt: null,
    ...changes
});

test("only real months up to now are accepted", () => {
    assert.equal(parseMonth("2026-12", NOW).name, "December 2026");
    assert.equal(parseMonth("2026-12", NOW).isFinished, false);
    assert.equal(parseMonth("2026-11", NOW).isFinished, true);

    for (const text of ["2027-01", "2026-13", "December", "", undefined]) {
        assert.equal(parseMonth(text, NOW), null, text);
    }
});

test("a month starts and ends at midnight in India", () => {
    const issues = [
        issue({ createdAt: "2026-11-30T18:29:00Z" }),
        issue({ createdAt: "2026-11-30T18:31:00Z" })
    ];

    for (const month of ["2026-11", "2026-12"]) {
        const report = createMonthlyReport(issues, parseMonth(month, NOW), NOW);
        assert.equal(report.reported.length, 1, month);
    }
});

test("the figures come from the issues of that month", () => {
    const report = createMonthlyReport(
        [
            issue({}),
            issue({ severity: "High", isEmergency: true }),
            issue({
                category: "Water",
                status: "Resolved",
                statusChangedAt: "2026-12-14T06:00:00Z"
            }),
            // Reported earlier but fixed this month
            issue({
                createdAt: "2026-11-28T06:00:00Z",
                status: "Resolved",
                statusChangedAt: "2026-12-04T06:00:00Z"
            }),
            // Reported earlier and still open
            issue({ createdAt: "2026-11-02T06:00:00Z", category: "Other" })
        ],
        parseMonth("2026-12", NOW),
        NOW
    );

    assert.equal(report.reported.length, 3);
    assert.equal(report.openCount, 2);
    assert.equal(report.resolved.length, 2);
    assert.equal(report.averageDays, 5);
    assert.equal(report.openEmergencyCount, 1);
    assert.equal(report.olderPendingCount, 1);
    assert.equal(report.pending.length, 3);
    assert.deepEqual(report.places, [
        { name: "PJ Block, Floor 2, CR-203", count: 3 }
    ]);

    const electrical = report.departments.find(
        ({ name }) => name === "Electrical"
    );
    assert.deepEqual(electrical, {
        name: "Electrical",
        reported: 2,
        pending: 2,
        resolved: 1,
        averageDays: 6
    });
});

test("the exact spot is kept apart from the place", () => {
    assert.equal(getSpot("PJ Block, CR-203 (near the window)"), "near the window");
    assert.equal(getSpot("Canteen"), "");
    assert.equal(getSpot(), "");
});

test("a workbook is made for busy and for empty months", async () => {
    const month = parseMonth("2026-12", NOW);
    const unusual = issue({
        description: "=1+1 <b>ಫ್ಯಾನ್ ಕೆಟ್ಟಿದೆ</b> \u0007 😡",
        category: "Other"
    });

    for (const issues of [[], [unusual, ...Array.from({ length: 120 }, () => issue({}))]]) {
        const file = await createWorkbook(createMonthlyReport(issues, month, NOW));

        // An Excel file is a zip file
        assert.equal(file.subarray(0, 2).toString(), "PK");
    }
});
