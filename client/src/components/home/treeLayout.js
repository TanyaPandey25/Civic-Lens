import { CanvasTexture, Color, NearestFilter, SRGBColorSpace } from "three";

import { noise } from "./brickLayout";

const TEXELS = 8;

// Distant trees blend towards these: dusky blossom, and the hero behind them
const BLOSSOM_HAZE = "#8F5580";
const TRUNK_HAZE = "#17403A";

// From the sunlit top of the blossom down to its shaded underside
const BLOSSOM_SHADES = [
    "#FFD3E4",
    "#FFC2DA",
    "#FDB0CF",
    "#F89DC3",
    "#F08AB6",
    "#E87BAB"
];
const TRUNK_SHADES = ["#6A4646", "#583839"];

export const PETAL_SHADES = [
    "#FFC4DC",
    "#F795BF",
    "#FFE1EC",
    "#F0A3C8",
    "#FFB3D2"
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

// The blossom is a wide, rounded cloud. Its reach by layer, from the top down,
// counted in blocks
const CANOPY = [1.8, 3, 3.8, 3.9, 3.1];
const BLOSSOM_SIZE = 0.84;

// Two arms that fork off the trunk, up into the blossom
const BRANCHES = [
    { side: 1, from: 7.7, steps: 3 },
    { side: -1, from: 8.7, steps: 4 }
];

function canopyBlocks(seed) {
    const blocks = new Map();
    const add = (x, layer, z) =>
        blocks.set(`${x},${layer},${z}`, { x, layer, z });

    CANOPY.forEach((reach, layer) => {
        const limit = Math.ceil(reach);

        for (let x = -limit; x <= limit; x += 1) {
            for (let z = -limit; z <= limit; z += 1) {
                const distance = Math.hypot(x, z);

                // An uneven edge, so no two trees are alike
                if (
                    distance > reach + (noise(x + layer * 7, z, seed) - 0.5) * 0.8
                ) continue;

                add(x, layer, z);

                // Small sprays hang down from the rim
                if (
                    layer === CANOPY.length - 1 &&
                    distance > 1.6 &&
                    noise(x, z, seed + 3) > 0.6
                ) {
                    add(x, layer + 1, z);
                }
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
    const blossomHaze = new Color(BLOSSOM_HAZE);
    const trunkHaze = new Color(TRUNK_HAZE);

    const leaves = [];
    const trunk = [];

    const planted = trees.map((tree, seed) => {
        const block = tree.block * fit * BLOSSOM_SIZE;
        const x = tree.x * width;
        const tall = tree.height * (height - 26);
        // Later trees stand nearer
        const depth = (seed - trees.length) * 180;
        const cos = Math.cos(tree.turn);
        const sin = Math.sin(tree.turn);

        const place = (blockX, y, blockZ, shade, haze, list, index) => list.push({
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
            colour: new Color(shade).lerp(haze, tree.haze)
        });

        const barkAt = (index) =>
            TRUNK_SHADES[
                Math.floor(noise(index, 0, seed + 8) * TRUNK_SHADES.length)
            ];

        canopyBlocks(seed).forEach(({ x: bx, layer, z: bz }) =>
            place(
                bx,
                tall - (layer + 1) * block,
                bz,
                BLOSSOM_SHADES[Math.min(
                    BLOSSOM_SHADES.length - 1,
                    // Some blocks take the next shade, so no bands show
                    layer + Math.floor(noise(bx + layer, bz, seed + 8) * 1.6)
                )],
                blossomHaze,
                leaves,
                layer
            )
        );

        const trunkTop = tall - 3 * block;

        for (let y = trunkTop; y > -block; y -= block) {
            place(0, y, 0, barkAt(Math.round(y)), trunkHaze, trunk, Math.round(y));
        }

        BRANCHES.forEach(({ side, from, steps }) => {
            for (let step = 1; step <= steps; step += 1) {
                place(
                    side * step * 0.62,
                    tall - (from - step * 0.72) * block,
                    0,
                    barkAt(step),
                    trunkHaze,
                    trunk,
                    step
                );
            }
        });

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
            // warmth: how much of the green is taken out, for deeper pink
            const [light, warmth = 0] = draw(x, y);
            if (light === 0) continue;

            const level = Math.round(light * 255);
            const green = Math.round(light * (1 - warmth) * 255);
            context.fillStyle = `rgb(${level}, ${green}, ${level})`;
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

// Pixel blossom with small gaps, bark, and one petal
export const paintTreeTextures = () => ({
    foliage: paint((x, y) => {
        const grain = noise(x, y, 31);
        if (grain > 0.95) return [0];
        // Mostly soft petals, with a few deeper pink ones in between
        if (grain > 0.8) return [0.93, 0.24];
        if (grain > 0.6) return [0.95, 0.1];
        return [grain > 0.3 ? 0.97 : 1];
    }),
    bark: paint((x, y) => [0.7 + Math.floor(noise(x, y >> 2, 32) * 4) * 0.09]),
    petal: paint((x, y) => {
        // Round, with the small notch of a cherry petal, darker at its base
        const isNotch = y < 2 && (x === 3 || x === 4);
        const isOutside = Math.hypot(x - 3.5, (y - 3) * 0.85) > 3.7;
        if (isNotch || isOutside) return [0];
        return y > 4 ? [0.95, 0.14] : [1];
    })
});
