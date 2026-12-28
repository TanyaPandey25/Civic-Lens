// Trains the severity and category classifiers on nlp/trainingData.js and
// saves them to nlp/classifierWeights.json. Run with: npm run train
const fs = require("fs");
const path = require("path");

const trainingData = require("../nlp/trainingData");
const { embed } = require("../nlp/embeddings");

const ITERATIONS = 400;
const LEARNING_RATE = 4;
const REGULARIZATION = 0.0005;

const softmax = (scores) => {
    const highest = Math.max(...scores);
    const exponentials = scores.map(score => Math.exp(score - highest));
    const total = exponentials.reduce((sum, value) => sum + value, 0);

    return exponentials.map(value => value / total);
};

const train = (vectors, targets) => {
    const labels = [...new Set(targets)];
    const inputs = vectors.map(vector => [...vector, 1]);
    const size = inputs[0].length;
    const rows = labels.map(() => new Array(size).fill(0));

    // Labels with fewer examples count for more
    const importance = targets.map(target =>
        targets.length /
        (labels.length * targets.filter(item => item === target).length)
    );

    for (let iteration = 0; iteration < ITERATIONS; iteration++) {
        const gradients = labels.map(() => new Array(size).fill(0));

        inputs.forEach((input, example) => {
            const probabilities = softmax(
                rows.map(row =>
                    row.reduce((sum, weight, i) => sum + weight * input[i], 0)
                )
            );

            labels.forEach((label, k) => {
                const expected = targets[example] === label ? 1 : 0;
                const error =
                    (probabilities[k] - expected) * importance[example];

                for (let i = 0; i < size; i++) {
                    gradients[k][i] += error * input[i];
                }
            });
        });

        rows.forEach((row, k) => {
            for (let i = 0; i < size; i++) {
                const penalty = i < size - 1 ? REGULARIZATION * row[i] : 0;

                row[i] -= LEARNING_RATE *
                    (gradients[k][i] / inputs.length + penalty);
            }
        });
    }

    return {
        labels,
        rows: rows.map(row => row.map(value => Number(value.toFixed(4))))
    };
};

async function main() {
    const examples = Object.entries(trainingData).flatMap(([level, groups]) =>
        Object.entries(groups).flatMap(([category, texts]) =>
            texts.map(text => ({ text, level, category }))
        )
    );

    const vectors = [];

    for (const { text } of examples) {
        const vector = await embed(text);

        if (!vector) throw new Error("The language model could not be loaded.");

        vectors.push(vector);
    }

    const weights = {
        level: train(vectors, examples.map(example => example.level)),
        category: train(vectors, examples.map(example => example.category))
    };

    fs.writeFileSync(
        path.join(__dirname, "..", "nlp", "classifierWeights.json"),
        JSON.stringify(weights)
    );

    console.log(`Trained on ${examples.length} example reports.`);
}

main().catch(error => {
    console.error("Training failed:", error.message);
    process.exitCode = 1;
});
