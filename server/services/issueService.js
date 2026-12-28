const Issue = require("../models/Issue");
const {
    ANALYSIS_VERSION,
    SEVERITY_RANK,
    analyzeIssue,
    analyzeWords
} = require("../nlp/analyzeIssue");
const { findDuplicate } = require("../nlp/duplicates");

const STATUS_ORDER = [
    "Reported",
    "Under Investigation",
    "Action Taken",
    "Resolved"
];

// Categories given before the text analysis existed. They say little, so
// the analysed category is shown in their place.
const VAGUE_CATEGORIES = ["General", "Maintenance", "Other", ""];

// Severity suggested by how many students are affected
const severityFromCount = (count) => {
    if (count >= 6) return "High";
    if (count >= 3) return "Medium";
    return "Low";
};

const getImages = (issue) =>
    issue.imageUrls?.length
        ? issue.imageUrls
        : (issue.imageUrl ? [issue.imageUrl] : []);

// Reports from one student count once. Old reports with no owner recorded
// each count as a different student. Students who only pressed "I have this
// problem too" count as well.
const countStudents = (reports) =>
    new Set([
        ...reports.map(report => String(report.createdBy || report._id)),
        ...reports.flatMap(report =>
            (report.supporters || []).map(({ user }) => String(user))
        )
    ]).size;

// The saved analysis, with the student's own warning taken into account
const getAnalysis = (report) => {
    const analysis = report.analysis?.severity
        ? report.analysis
        : analyzeWords(report.description);

    if (!report.markedDangerous || analysis.isEmergency) return analysis;

    return {
        category: analysis.category,
        severity: "High",
        severityReason: "Marked as dangerous by a student",
        isEmergency: true
    };
};

// Every category the reports mention, apart from the main one. A report can
// describe two problems, and both departments need to see it.
const getOtherCategories = (analyses, mainCategory) => [
    ...new Set(
        analyses.flatMap(({ category, otherCategories = [] }) =>
            otherCategories.length > 0 ? [category, ...otherCategories] : []
        )
    )
].filter(category => category !== mainCategory);

// Combine a main issue with the reports linked to it
const formatIssue = (issue, linkedReports = []) => {
    const reports = [issue, ...linkedReports];
    const reportCount = countStudents(reports);
    const analyses = reports.map(getAnalysis);

    // Use the most serious description among all the reports
    const worst = analyses.reduce((current, next) =>
        SEVERITY_RANK[next.severity] > SEVERITY_RANK[current.severity] ||
        (next.isEmergency && !current.isEmergency)
            ? next
            : current
    );

    const countSeverity = severityFromCount(reportCount);
    const countIsHigher =
        SEVERITY_RANK[countSeverity] > SEVERITY_RANK[worst.severity];

    const imageUrls = reports.flatMap(getImages);

    const category = VAGUE_CATEGORIES.includes(issue.category || "")
        ? analyses[0].category
        : issue.category;

    return {
        id: issue._id.toString(),
        title: issue.title,
        description: issue.description,
        location: issue.location,
        category,
        otherCategories: getOtherCategories(analyses, category),
        severity: countIsHigher ? countSeverity : worst.severity,
        severityReason: countIsHigher
            ? `Reported by ${reportCount} students`
            : worst.severityReason,
        isEmergency: worst.isEmergency,
        reportCount,
        status: issue.status,
        imageUrl: imageUrls[0] || "",
        imageUrls,
        mergedDescriptions: linkedReports.map(report => report.description),
        photoWarnings: reports.flatMap(report => report.photoWarnings || []),
        statusChangedAt: issue.statusChangedAt || null,
        createdAt: issue.createdAt,
        lastReportedAt: new Date(
            Math.max(...reports.map(report => report.createdAt))
        ),
        updatedAt: issue.updatedAt
    };
};

const groupByMainIssue = (reports) => {
    const ids = new Set(reports.map(report => report._id.toString()));
    const linked = new Map();
    const mainIssues = [];

    for (const report of reports) {
        const mainId = report.duplicateOf?.toString();

        if (mainId && ids.has(mainId)) {
            if (!linked.has(mainId)) linked.set(mainId, []);
            linked.get(mainId).push(report);
        } else {
            mainIssues.push(report);
        }
    }

    return { mainIssues, linked };
};

// Every issue, newest first, with duplicate reports merged into it
const getAllIssues = async () => {
    const reports = await Issue.find().sort({ createdAt: -1 }).lean();
    const { mainIssues, linked } = groupByMainIssue(reports);

    return mainIssues.map(issue =>
        formatIssue(issue, linked.get(issue._id.toString()))
    );
};

// The issues a student reported or supports, newest first. Each one says how
// the student is involved:
// ownDescriptions - what they wrote themselves, empty if they only support it
// joinedAt        - when they first reported or supported it
const getStudentIssues = async (userId) => {
    const isUser = (id) => String(id) === String(userId);

    const reports = await Issue.find({
        $or: [{ createdBy: userId }, { "supporters.user": userId }]
    }).select("description createdBy createdAt duplicateOf supporters").lean();

    const involvement = new Map();

    for (const report of reports) {
        const id = String(report.duplicateOf || report._id);
        const entry = involvement.get(id) || { ownDescriptions: [], dates: [] };

        if (isUser(report.createdBy)) {
            entry.ownDescriptions.push(report.description);
            entry.dates.push(report.createdAt);
        }

        for (const { user, at } of report.supporters || []) {
            if (isUser(user)) entry.dates.push(at);
        }

        involvement.set(id, entry);
    }

    return (await getAllIssues())
        .filter(issue => involvement.has(issue.id))
        .map(issue => {
            const { ownDescriptions, dates } = involvement.get(issue.id);

            return {
                ...issue,
                ownDescriptions,
                joinedAt: new Date(Math.min(...dates))
            };
        });
};

// Add or remove a student who has the same problem. Returns the updated
// issue, or null when it is missing or already resolved.
const setSupport = async (id, userId, isSupporting) => {
    const issue = await findMainIssue(id);

    if (!issue || issue.status === "Resolved") return null;

    // One step in the database, so two quick clicks never count twice
    if (isSupporting) {
        await Issue.updateOne(
            { _id: issue._id, "supporters.user": { $ne: userId } },
            { $push: { supporters: { user: userId, at: new Date() } } }
        );
    } else {
        await Issue.updateOne(
            { _id: issue._id },
            { $pull: { supporters: { user: userId } } }
        );
    }

    return getIssueDetails(issue._id);
};

// The main issue for an id. The id of a merged report leads to the issue it
// was merged into.
const findMainIssue = async (id) => {
    const report = await Issue.findById(id);

    if (!report?.duplicateOf) return report;

    return (await Issue.findById(report.duplicateOf)) || report;
};

const getLinkedReports = (issueId) =>
    Issue.find({ duplicateOf: issueId }).sort({ createdAt: 1 });

// One issue with the text of each report merged into it
const getIssueDetails = async (id) => {
    const issue = await findMainIssue(id);

    if (!issue) return null;

    const linkedReports = await getLinkedReports(issue._id);

    return {
        ...formatIssue(issue, linkedReports),
        relatedReports: linkedReports.map(report => ({
            id: report._id.toString(),
            description: report.description,
            createdAt: report.createdAt
        }))
    };
};

// Whether a report may be merged into an issue. An emergency only joins
// another emergency that nobody has acted on yet. Otherwise "fire near the
// projector" could end up inside an old "projector not working" issue and
// nobody would be alerted.
const canJoin = (report, issue) =>
    issue.status !== "Resolved" &&
    (!getAnalysis(report).isEmergency ||
        (issue.status === "Reported" && getAnalysis(issue).isEmergency));

// Save a report, merging it into an open issue about the same problem
const createReport = async ({
    description,
    location,
    imageUrls,
    photoWarnings,
    markedDangerous,
    createdBy
}) => {
    const analysis = await analyzeIssue(description);
    const draft = { description, location, analysis, markedDangerous };

    const openIssues = await Issue.find({
        duplicateOf: null,
        status: { $ne: "Resolved" }
    }).sort({ createdAt: -1 });

    const match = await findDuplicate(
        draft,
        openIssues.filter(issue => canJoin(draft, issue))
    );

    const report = await Issue.create({
        title: description.slice(0, 60),
        description,
        location,
        category: analysis.category,
        severity: getAnalysis(draft).severity,
        markedDangerous,
        analysis,
        imageUrl: imageUrls[0] || "",
        imageUrls,
        photoWarnings,
        createdBy,
        duplicateOf: match ? match._id : null
    });

    return {
        issue: await getIssueDetails(report._id),
        isMerged: Boolean(match)
    };
};

// Turn a wrongly merged report back into its own issue
const separateReport = async (id) => {
    const report = await Issue.findById(id);

    if (!report?.duplicateOf) return null;

    report.duplicateOf = null;
    await report.save();

    return report;
};

// Analyse reports saved before the current version of the text analysis
const analyzeSavedReports = async () => {
    const outdated = await Issue.find({
        "analysis.version": { $ne: ANALYSIS_VERSION }
    }).select("description");

    for (const report of outdated) {
        await Issue.updateOne(
            { _id: report._id },
            { $set: { analysis: await analyzeIssue(report.description) } },
            { timestamps: false }
        );
    }
};

// Link reports saved before duplicate detection existed. Reports saved since
// then always have the duplicateOf field, so each one is checked only once.
const linkExistingDuplicates = async () => {
    const unchecked = await Issue.find({
        duplicateOf: { $exists: false }
    }).sort({ createdAt: 1 });

    if (unchecked.length === 0) return 0;

    // The report that has progressed furthest becomes the main issue, so
    // merging never hides work that has already been done
    const byProgress = [...unchecked].sort(
        (a, b) => STATUS_ORDER.indexOf(b.status) - STATUS_ORDER.indexOf(a.status)
    );

    const mainIssues = await Issue.find({
        duplicateOf: null,
        _id: { $nin: unchecked.map(report => report._id) },
        status: { $ne: "Resolved" }
    });

    const updates = [];
    let linkedCount = 0;

    for (const report of byProgress) {
        const match = report.status === "Resolved"
            ? null
            : await findDuplicate(
                report,
                mainIssues.filter(issue => canJoin(report, issue))
            );

        if (match) {
            linkedCount++;
        } else if (report.status !== "Resolved") {
            mainIssues.push(report);
        }

        updates.push({
            updateOne: {
                filter: { _id: report._id },
                update: { $set: { duplicateOf: match ? match._id : null } },
                timestamps: false
            }
        });
    }

    await Issue.bulkWrite(updates);

    return linkedCount;
};

module.exports = {
    analyzeSavedReports,
    createReport,
    findMainIssue,
    getAllIssues,
    getImages,
    getIssueDetails,
    getLinkedReports,
    getStudentIssues,
    linkExistingDuplicates,
    separateReport,
    setSupport
};
