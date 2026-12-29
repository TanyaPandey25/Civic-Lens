import { brickSize } from "./brickLayout";

const PETALS = {
    dark: ["#FF5CB3", "#B56BFF", "#FF86CC", "#9A5CF5"],
    light: ["#F2479F", "#A04FE8", "#F56BB8", "#8646DB"]
};

const LEAVES = { dark: "#7ED48B", light: "#4C9C58" };
const HEART = "#FFD45E";

// x: place along the wall, 0 to 1 · row: brick row, or "top" for the ledge
const WIDE_SPOTS = [
    { x: 0.37, row: "top" },
    { x: 0.545, row: "top" },
    { x: 0.605, row: 2 },
    { x: 0.665, row: 4 },
    { x: 0.885, row: 3 },
    { x: 0.915, row: "top" },
    { x: 0.975, row: 1 }
];

const PHONE_SPOTS = [
    { x: 0.06, row: "top" },
    { x: 0.19, row: 1 },
    { x: 0.9, row: 1 }
];

// Every block of a flower: its place, counted in blocks, and what it is
const BLOSSOM = [
    { x: 0, y: 0, z: 1, part: "heart" },
    { x: 0, y: 1, z: 0.6, part: "petal" },
    { x: 0, y: -1, z: 0.6, part: "petal" },
    { x: 1, y: 0, z: 0.6, part: "petal" },
    { x: -1, y: 0, z: 0.6, part: "petal" }
];

// Creeps out of a joint in the face of the wall
const CREEPING = [
    ...BLOSSOM,
    { x: 1, y: -1, z: 0, part: "leaf" },
    { x: -2, y: 0, z: 0, part: "leaf" },
    { x: -1, y: 1, z: 0, part: "leaf" }
];

// Stands on the ledge
const STANDING = [
    ...BLOSSOM.map(block => ({ ...block, y: block.y + 3.5 })),
    { x: 0, y: 0.5, z: 0, part: "leaf" },
    { x: 0, y: 1.5, z: 0, part: "leaf" },
    { x: 1, y: 0.5, z: 0, part: "leaf" }
];

export const getFlowerColours = (theme) => ({
    petals: PETALS[theme] || PETALS.light,
    heart: HEART,
    leaf: LEAVES[theme] || LEAVES.light
});

// Plants a few flowers in the joints. Each one belongs to a brick and
// follows whatever that brick does.
export function plantFlowers(bricks, width) {
    const size = brickSize(width);
    const spots = width <= 650 ? PHONE_SPOTS : WIDE_SPOTS;
    const flowers = [];

    const nearest = (row, x) =>
        bricks
            .filter(brick => brick.row === row)
            .reduce(
                (best, brick) =>
                    !best || Math.abs(brick.x - x) < Math.abs(best.x - x)
                        ? brick
                        : best,
                null
            );

    spots.forEach((spot, index) => {
        const x = spot.x * width;
        const isStanding = spot.row === "top";

        const row = isStanding
            ? Math.min(
                ...bricks
                    .filter(brick => Math.abs(brick.x - x) <= size.width / 2)
                    .map(brick => brick.row)
            )
            : spot.row;

        const brick = nearest(row, x);

        // None under the helper, and none crowded together on narrow screens
        if (!brick || brick.freedom < 1) return;
        if (flowers.some(other =>
            Math.hypot(other.brick.x - brick.x, other.brick.y - brick.y) <
            size.width * 1.4
        )) return;

        const hasNeighbour = bricks.some(other =>
            other.row === row &&
            Math.abs(other.x - brick.x + size.width) < 1
        );

        flowers.push({
            brick,
            blocks: isStanding ? STANDING : CREEPING,
            shade: index,
            // From the middle of the brick to the joint it grows out of
            x: hasNeighbour ? -size.width / 2 : 0,
            y: size.height / 2,
            z: isStanding ? -size.depth * 0.3 : 0
        });
    });

    return flowers;
}
