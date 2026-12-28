const User = require("../models/User");
const { getAllIssues, getStudentIssues } = require("./issueService");
const { findDepartment } = require("../config/departments");

const SEVERITY_ORDER = ["High", "Medium", "Low"];

const byUrgency = (a, b) =>
    Number(b.isEmergency) - Number(a.isEmergency) ||
    SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) ||
    new Date(b.lastReportedAt) - new Date(a.lastReportedAt);

// Issues nobody has acted on yet, split into the ones this admin's
// department looks after and the rest. A main admin looks after all of them.
const getNotifications = async (user) => {
    const department = findDepartment(user.department);
    const seenAt = user.notificationsSeenAt || new Date(0);

    const waiting = (await getAllIssues())
        .filter(issue => issue.status === "Reported")
        .map(issue => ({
            id: issue.id,
            description: issue.description,
            location: issue.location,
            category: issue.category,
            otherCategories: issue.otherCategories,
            severity: issue.severity,
            severityReason: issue.severityReason,
            isEmergency: issue.isEmergency,
            reportCount: issue.reportCount,
            hasPhotoWarning: issue.photoWarnings.length > 0,
            lastReportedAt: issue.lastReportedAt,
            isNew: new Date(issue.lastReportedAt) > seenAt
        }))
        .sort(byUrgency);

    const isOwn = (issue) =>
        !department ||
        [issue.category, ...issue.otherCategories].some(category =>
            department.categories.includes(category)
        );

    return {
        department,
        // Everyone in management sees emergencies, whatever the department
        emergencies: waiting.filter(issue => issue.isEmergency),
        own: waiting.filter(isOwn),
        others: waiting.filter(issue => !isOwn(issue))
    };
};

const MAX_UPDATES = 20;

// Status changes on the issues a student is involved in, newest first
const getStudentUpdates = async (user) => {
    const seenAt = user.notificationsSeenAt || new Date(0);

    return (await getStudentIssues(user.id))
        .filter(issue =>
            issue.statusChangedAt && issue.statusChangedAt > issue.joinedAt
        )
        .sort((a, b) => b.statusChangedAt - a.statusChangedAt)
        .slice(0, MAX_UPDATES)
        .map(issue => ({
            id: issue.id,
            description: issue.ownDescriptions[0] || issue.description,
            location: issue.location,
            status: issue.status,
            changedAt: issue.statusChangedAt,
            isNew: issue.statusChangedAt > seenAt
        }));
};

const markNotificationsSeen = (userId) =>
    User.updateOne({ _id: userId }, { $set: { notificationsSeenAt: new Date() } });

module.exports = {
    getNotifications,
    getStudentUpdates,
    markNotificationsSeen
};
