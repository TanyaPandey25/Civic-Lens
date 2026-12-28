// "Today", "Yesterday", "5 days ago", then the full date
export const formatRelativeDay = (date) => {
    const startOfDay = value =>
        new Date(value.getFullYear(), value.getMonth(), value.getDate());

    const days = Math.round(
        (startOfDay(new Date()) - startOfDay(date)) / 86400000
    );

    if (days <= 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 30) return `${days} days ago`;

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
};
