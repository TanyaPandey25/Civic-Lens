// Shown on the Community Guidelines page. The rules themselves are checked by
// the server, in server/moderation and server/vision.
export const GUIDELINES = [
    {
        title: "Please do",
        isAllowed: true,
        items: [
            "Describe the problem, not the person you think caused it.",
            "Use polite words, even when a problem is frustrating.",
            "Add clear, recent photos that show the problem itself.",
            "Keep faces, ID cards and phone numbers out of your photos.",
            "Report only what you have seen or know to be true."
        ]
    },
    {
        title: "Not allowed",
        isAllowed: false,
        items: [
            "Swear words, slurs or insults in any language.",
            "Hate or jokes about someone's caste, religion, gender, language, disability or background.",
            "Threats, bullying or false claims about a person.",
            "Nude, sexual or gory photos, and rude gestures.",
            "Fake reports, memes, adverts and spam."
        ]
    }
];
