// Predicts how serious a report is and which category it belongs to.
// The weights come from scripts/trainClassifier.js.
const { embed } = require("./embeddings");
const weights = require("./classifierWeights.json");

// Softmax regression: one weight per vector value plus a bias for each label
const predict = ({ labels, rows }, vector) => {
    const scores = rows.map(row =>
        vector.reduce(
            (sum, value, index) => sum + value * row[index],
            row[vector.length]
        )
    );

    const highest = Math.max(...scores);
    const exponentials = scores.map(score => Math.exp(score - highest));
    const total = exponentials.reduce((sum, value) => sum + value, 0);

    return Object.fromEntries(
        labels.map((label, index) => [label, exponentials[index] / total])
    );
};

// Returns { level, category } probabilities, or null without the model
const classify = async (text) => {
    const vector = await embed(text);

    if (!vector) return null;

    return {
        level: predict(weights.level, vector),
        category: predict(weights.category, vector)
    };
};

module.exports = { classify };
