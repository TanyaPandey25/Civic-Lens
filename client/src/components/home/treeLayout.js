import { CanvasTexture, Color, NearestFilter, SRGBColorSpace } from "three";

import { noise } from "./brickLayout";

const TEXELS = 8;

// Distant trees blend towards this, the colour of the hero behind them
const HAZE = "#17403A";
const LEAF_SHADES = ["#4B8A66", "#3F7A5A", "#5A9A70", "#36694F"];
const TRUNK_SHADES = ["#6B5843", "#5C4B3A"];

export const FALLING_SHADES = [
    "#6FAE7E",
    "#D9B45A",
    "#589468",
    "#E5C77A",
    "#86BD8D"
];

// x: place along the hero, 0 to 1 · height: share of the space available
// haze: how far away the tree looks · turn: angle it is seen from
const WIDE_TREES = [
    { x: 0.79, height: 0.82, block: 23, haze: 0.68, turn: 0.35 },
    { x: 0.985, height: 0.62, block: 25, haze: 0.62, turn: 0.9 },
    { x: 0.655, height: 0.66, block: 28, haze: 0.32, turn: 0.62 },
    { x: 0.9, height: 0.97, block: 34, haze: 0.2, turn: 0.5 }
];

const PHONE_TREES = [
    { x: 0.7, height: 0.86, block: 15, haze: 0.6, turn: 0.4 },
    { x: 0.12, height: 0.8, block: 19, haze: 0.32, turn: 0.6 },
    { x: 0.92, height: 0.98, block: 21, haze: 0.2, turn: 0.5 }
];

// Leaves by layer from the top down: how far each one reaches
const CANOPY = [1, 1, 2, 2, 2];

function canopyBlocks(seed) {
    const blocks = new Map();

    CANOPY.forEach((limit, layer) => {
        for (let x = -limit; x <= limit; x += 1) {
            for (let z = -limit; z <= limit; z += 1) {
                const isCorner =
                    Math.abs(x) === limit && Math.abs(z) === limit;

                // The top is a cross; lower corners are left ragged
                if (isCorner && layer === 0) continue;
                if (isCorner && noise(x + layer * 7, z, seed) > 0.4) continue;
                // A few gaps along the bottom layer
                if (
                    layer === CANOPY.length - 1 &&
                    noise(x, z, seed + 3) > 0.72
                ) continue;

                blocks.set(`${x},${layer},${z}`, { x, layer, z });
            }
        }
    });

    // Blocks shut in on every side are never seen
    return [...blocks.values()].filter(({ x, layer, z }) =>
        [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
            .some(([a, b, c]) =>
                !blocks.has(`${x + a},${layer + b},${z + c}`)
            )
    );
}

// Every block of every tree, placed in pixels from the bottom left
export function plantTrees(width, height) {
    const isPhone = width <= 650;
    const trees = isPhone ? PHONE_TREES : WIDE_TREES;
    const fit = isPhone ? 1 : Math.min(1.1, Math.max(0.62, width / 1500));
    const haze = new Color(HAZE);

    const leaves = [];
    const trunk = [];

    const planted = trees.map((tree, seed) => {
        const block = tree.block * fit;
        const x = tree.x * width;
        const tall = tree.height * (height - 26);
        // Later trees stand nearer
        const depth = (seed - trees.length) * 180;
        const cos = Math.cos(tree.turn);
        const sin = Math.sin(tree.turn);

        const place = (blockX, y, blockZ, shades, list, index) => list.push({
            x: x + (blockX * cos + blockZ * sin) * block,
            y,
            z: depth + (blockZ * cos - blockX * sin) * block,
            size: block,
            turn: tree.turn,
            rise: y / tall,
            seed,
            phase: noise(blockX, blockZ, index) * Math.PI * 2,
            delay: 0.3 + seed * 0.12 + (y / tall) * 0.9 +
                noise(blockX, blockZ, 5) * 0.2,
            colour: new Color(
                shades[Math.floor(
                    noise(blockX + index, blockZ, seed + 8) * shades.length
                )]
            ).lerp(haze, tree.haze)
        });

        canopyBlocks(seed).forEach(({ x: bx, layer, z: bz }) =>
            place(
                bx, tall - (layer + 1) * block, bz, LEAF_SHADES, leaves, layer
            )
        );

        const trunkTop = tall - 3 * block;

        for (let y = trunkTop; y > -block; y -= block) {
            place(0, y, 0, TRUNK_SHADES, trunk, Math.round(y));
        }

        return { x, tall, block };
    });

    return { leaves, trunk, planted };
}

function paint(draw) {
    const canvas = document.createElement("canvas");
    canvas.width = TEXELS;
    canvas.height = TEXELS;

    const context = canvas.getContext("2d");

    for (let y = 0; y < TEXELS; y += 1) {
        for (let x = 0; x < TEXELS; x += 1) {
            const light = draw(x, y);
            if (light === 0) continue;

            const level = Math.round(light * 255);
            context.fillStyle = `rgb(${level}, ${level}, ${level})`;
            context.fillRect(x, y, 1, 1);
        }
    }

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.magFilter = NearestFilter;
    texture.minFilter = NearestFilter;
    texture.generateMipmaps = false;

    return texture;
}

// Pixel foliage with small gaps, bark, and one leaf
export const paintTreeTextures = () => ({
    foliage: paint((x, y) => {
        const grain = noise(x, y, 31);
        return grain > 0.9 ? 0 : 0.72 + Math.floor(grain * 5) * 0.065;
    }),
    bark: paint((x, y) => 0.7 + Math.floor(noise(x, y >> 2, 32) * 4) * 0.09),
    leaf: paint((x, y) => {
        // A stepped diamond with a lighter vein
        const distance = Math.abs(x - 3.5) + Math.abs(y - 3.5);
        if (distance > 4) return 0;
        return x === y ? 1 : 0.86;
    })
});
