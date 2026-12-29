// Writes the monthly report as an Excel workbook: a summary, and the issues it
// was counted from. The summary uses formulas, so every figure can be checked.
const writeExcelFile = require("write-excel-file/node").default;
const { printedPageHeaderFooter } = require("write-excel-file/features");

const {
    getDaysBetween,
    getDepartment,
    getPlace,
    getSpot,
    toIndianDate
} = require("./monthlyReportService");

const SUMMARY = "Summary";
const REPORTED = "Reported issues";
const RESOLVED = "Resolved issues";
const PENDING = "Pending issues";

const NONE = "–";
const DATE_FORMAT = "dd mmm yyyy";
const BORDER = { borderStyle: "thin", borderColor: "#BFBFBF" };
const HEADER = { ...BORDER, fontWeight: "bold", backgroundColor: "#E7E6E6" };

// The cell on the summary that says when the report was made
const MADE_AT_ROW = 5;

const date = (getDate) => (issue) => ({
    value: toIndianDate(getDate(issue)),
    format: DATE_FORMAT
});

const COLUMNS = {
    number: {
        title: "No.", width: 6, align: "center", get: (issue, row) => row - 1
    },
    reportedOn: {
        title: "Reported on", width: 14, get: date(issue => issue.createdAt)
    },
    resolvedOn: {
        title: "Resolved on",
        width: 14,
        get: date(issue => issue.statusChangedAt)
    },
    daysTaken: {
        title: "Days taken",
        width: 12,
        align: "center",
        get: (issue, row) => ({
            formula: `C${row}-B${row}`,
            value: getDaysBetween(issue.createdAt, issue.statusChangedAt),
            format: "0.0"
        })
    },
    daysOpen: {
        title: "Days open",
        width: 12,
        align: "center",
        get: (issue, row, report) => ({
            formula: `${SUMMARY}!$B$${MADE_AT_ROW}-B${row}`,
            value: getDaysBetween(issue.createdAt, report.generatedAt),
            format: "0.0"
        })
    },
    issue: { title: "Issue", width: 52, get: issue => issue.description },
    location: {
        title: "Location", width: 34, get: issue => getPlace(issue.location)
    },
    spot: {
        title: "Exact spot", width: 24, get: issue => getSpot(issue.location)
    },
    department: {
        title: "Department",
        width: 19,
        get: issue => getDepartment(issue.category)
    },
    category: { title: "Category", width: 16, get: issue => issue.category },
    severity: { title: "Severity", width: 11, get: issue => issue.severity },
    emergency: {
        title: "Emergency",
        width: 13,
        get: issue => issue.isEmergency ? "Yes" : "No"
    },
    students: {
        title: "Students affected",
        width: 12,
        align: "center",
        get: issue => issue.reportCount
    },
    status: { title: "Status", width: 20, get: issue => issue.status }
};

const LISTS = {
    [REPORTED]: [
        "number", "reportedOn", "issue", "location", "spot", "department",
        "category", "severity", "emergency", "students", "status"
    ],
    [RESOLVED]: [
        "number", "reportedOn", "resolvedOn", "daysTaken", "issue", "location",
        "department", "category", "severity"
    ],
    [PENDING]: [
        "number", "reportedOn", "daysOpen", "issue", "location", "spot",
        "department", "severity", "emergency", "students", "status"
    ]
};

const createList = (name, issues, report) => {
    const columns = LISTS[name].map(key => COLUMNS[key]);

    const toCell = (content, { align = "left" }) => ({
        ...(content?.value === undefined ? { value: content } : content),
        ...BORDER,
        align,
        alignVertical: "top",
        wrap: true
    });

    return {
        sheet: name,
        data: [
            columns.map(({ title, align = "left" }) => ({
                value: title,
                ...HEADER,
                align,
                alignVertical: "center",
                wrap: true
            })),
            ...issues.map((issue, index) =>
                columns.map(column =>
                    toCell(column.get(issue, index + 2, report), column)
                )
            )
        ],
        columns: columns.map(({ width }) => ({ width })),
        stickyRowsCount: 1,
        autoFilter: {
            from: { row: 1, column: 1 },
            to: { row: issues.length + 1, column: columns.length }
        },
        orientation: "landscape"
    };
};

const createSummary = (report) => {
    const { month, reported, resolved, pending } = report;
    const issues = {
        [REPORTED]: reported, [RESOLVED]: resolved, [PENDING]: pending
    };

    // One column of a list, such as 'Reported issues'!$F$2:$F$40
    const range = (list, key) => {
        const letter = String.fromCharCode(65 + LISTS[list].indexOf(key));
        const lastRow = Math.max(2, issues[list].length + 1);

        return `'${list}'!$${letter}$2:$${letter}$${lastRow}`;
    };

    const count = (list) => `COUNT(${range(list, "number")})`;
    const isPending = `${range(REPORTED, "status")},"<>Resolved"`;
    const isEmergency = `${range(REPORTED, "emergency")},"Yes"`;

    const cell = (value, formula, style) => ({
        value: value ?? NONE,
        ...(formula && { formula }),
        ...BORDER,
        ...style
    });
    const number = (value, formula, style) =>
        cell(value, formula, { align: "right", ...style });
    const days = (value, formula, style) =>
        number(value, `IFERROR(${formula},"${NONE}")`, {
            // The dash shown when nothing was resolved is text
            ...(value !== null && { format: "0.0" }),
            ...style
        });

    const rows = [];

    const addTable = (title, headings, body) => {
        rows.push(
            [],
            [{ value: title, fontWeight: "bold", fontSize: 11 }],
            headings.map((value, index) => ({
                value,
                ...HEADER,
                align: index > 0 ? "right" : "left",
                alignVertical: "center",
                wrap: true
            })),
            ...body
        );
    };

    const lastDay = toIndianDate(month.end - 1);
    const madeAt = toIndianDate(report.generatedAt);

    rows.push(
        [{
            value: "B.M.S. College of Engineering",
            fontWeight: "bold",
            fontSize: 14
        }],
        [{
            value: `Monthly report of campus issues, ${month.name}`,
            fontSize: 12
        }],
        [],
        [
            { value: "Period", fontWeight: "bold" },
            {
                value: `1 to ${lastDay.getUTCDate()} ${month.name}`,
                columnSpan: 4
            }
        ],
        [
            { value: "Status as on", fontWeight: "bold" },
            {
                value: madeAt,
                format: `${DATE_FORMAT}, h:mm AM/PM`,
                align: "left",
                columnSpan: 4
            }
        ]
    );

    if (!month.isFinished) {
        rows.push([
            { value: "Note", fontWeight: "bold" },
            {
                value: "The month is not over yet, so these figures may change.",
                columnSpan: 4
            }
        ]);
    }

    const monthStart = toIndianDate(month.start);
    const firstDay = `DATE(${monthStart.getUTCFullYear()},${
        monthStart.getUTCMonth() + 1
    },1)`;

    addTable("Overview", ["Particulars", "Figure"], [
        [
            cell("Issues reported in the month"),
            number(reported.length, count(REPORTED))
        ],
        [
            cell("Of these, still pending"),
            number(report.openCount, `COUNTIFS(${isPending})`)
        ],
        [
            cell("Issues resolved in the month"),
            number(resolved.length, count(RESOLVED))
        ],
        [
            cell("Average days to resolve"),
            days(report.averageDays, `AVERAGE(${range(RESOLVED, "daysTaken")})`)
        ],
        [
            cell("Emergencies reported"),
            number(report.emergencyCount, `COUNTIFS(${isEmergency})`)
        ],
        [
            cell("Emergencies still pending"),
            number(
                report.openEmergencyCount,
                `COUNTIFS(${isEmergency},${isPending})`
            )
        ],
        [
            cell("Pending from earlier months"),
            number(
                report.olderPendingCount,
                `COUNTIFS(${range(PENDING, "reportedOn")},"<"&${firstDay})`
            )
        ]
    ]);

    // The first row of the next table's body
    const firstRow = rows.length + 4;
    const lastRow = firstRow + report.departments.length - 1;
    const total = { fontWeight: "bold" };
    const sum = (letter) => `SUM(${letter}${firstRow}:${letter}${lastRow})`;

    addTable(
        "Department-wise",
        ["Department", "Reported", "Pending", "Resolved", "Average days to resolve"],
        [
            ...report.departments.map((item, index) => {
                const name = `$A${firstRow + index}`;
                const own = `${range(REPORTED, "department")},${name}`;
                const ownResolved = `${range(RESOLVED, "department")},${name}`;

                return [
                    cell(item.name),
                    number(item.reported, `COUNTIFS(${own})`),
                    number(item.pending, `COUNTIFS(${own},${isPending})`),
                    number(item.resolved, `COUNTIFS(${ownResolved})`),
                    days(
                        item.averageDays,
                        `AVERAGEIFS(${range(RESOLVED, "daysTaken")},${ownResolved})`
                    )
                ];
            }),
            [
                cell("Total", null, total),
                number(reported.length, sum("B"), total),
                number(report.openCount, sum("C"), total),
                number(resolved.length, sum("D"), total),
                days(
                    report.averageDays,
                    `AVERAGE(${range(RESOLVED, "daysTaken")})`,
                    total
                )
            ]
        ]
    );
    rows.push([{
        value: "Reported and Pending count the issues reported in this month. " +
            "Resolved also includes issues reported earlier.",
        fontSize: 9,
        textColor: "#595959"
    }]);

    addTable(
        "Severity-wise",
        ["Severity", "Reported", "Pending"],
        report.severities.map((item) => {
            const own = `${range(REPORTED, "severity")},"${item.name}"`;

            return [
                cell(item.name),
                number(item.reported, `COUNTIFS(${own})`),
                number(item.pending, `COUNTIFS(${own},${isPending})`)
            ];
        })
    );

    addTable(
        "Status of the issues reported",
        ["Status", "Issues"],
        report.statuses.map(({ name, count: issueCount }) => [
            cell(name),
            number(
                issueCount,
                `COUNTIFS(${range(REPORTED, "status")},"${name}")`
            )
        ])
    );

    if (report.places.length > 0) {
        const start = rows.length + 4;

        addTable(
            "Locations with the most issues",
            ["Location", "Issues"],
            report.places.map(({ name, count: issueCount }, index) => [
                cell(name, null, { wrap: true, alignVertical: "top" }),
                number(
                    issueCount,
                    `SUMPRODUCT(--(${range(REPORTED, "location")}=$A${start + index}))`,
                    { alignVertical: "top" }
                )
            ])
        );
    }

    return {
        sheet: SUMMARY,
        data: rows,
        columns: [40, 13, 13, 13, 17].map(width => ({ width })),
        showGridLines: false,
        orientation: "portrait"
    };
};

// Printing: every sheet is one page wide, the summary is a single page, and
// the lists repeat their headings
const printSettings = {
    files: {
        transform: {
            "xl/worksheets/sheet{id}.xml": {
                transform: (xml, { sheet }) => xml
                    .replace(
                        "<dimension",
                        "<sheetPr><pageSetUpPr fitToPage=\"1\"/></sheetPr><dimension"
                    )
                    .replace(
                        "<pageSetup ",
                        "<pageSetup fitToWidth=\"1\" " +
                        `fitToHeight="${sheet === SUMMARY ? 1 : 0}" `
                    )
            },
            "xl/workbook.xml": {
                transform: (xml) => xml.replace(
                    "</definedNames>",
                    Object.keys(LISTS).map((name, index) =>
                        "<definedName name=\"_xlnm.Print_Titles\" " +
                        `localSheetId="${index + 1}">'${name}'!$1:$1</definedName>`
                    ).join("") + "</definedNames>"
                )
            }
        }
    }
};

const createWorkbook = (report) => {
    const printedPageFooter = {
        left: `Campus issues, ${report.month.name}`,
        right: "Page &P of &N"
    };

    return writeExcelFile(
        [
            createSummary(report),
            createList(REPORTED, report.reported, report),
            createList(RESOLVED, report.resolved, report),
            createList(PENDING, report.pending, report)
        ].map(sheet => ({ ...sheet, printedPageFooter })),
        {
            fontFamily: "Calibri",
            fontSize: 11,
            features: [printedPageHeaderFooter, printSettings]
        }
    ).toBuffer();
};

module.exports = { createWorkbook };
