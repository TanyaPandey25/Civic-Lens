// "CR-203", "cr 203" and "cr203" should all find the same room
const simplify = (text) =>
    text.toLowerCase().replace(/[’‘']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ");

const withoutSpaces = (text) => text.replace(/ /g, "");

// Whether an issue contains every word that was typed. Also looks through the
// reports merged into it, so students find it by their own wording.
export const matchesSearch = (issue, search) => {
    const words = simplify(search).trim();

    if (!words) return true;

    const text = simplify([
        issue.description || issue.title,
        ...(issue.mergedDescriptions || []),
        issue.location,
        issue.category,
        ...(issue.otherCategories || [])
    ].join(" "));

    return (
        words.split(" ").every(word => text.includes(word)) ||
        (/\d/.test(words) &&
            withoutSpaces(text).includes(withoutSpaces(words)))
    );
};
