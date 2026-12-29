import {
    CanvasTexture,
    Color,
    MathUtils,
    NearestFilter,
    SRGBColorSpace
} from "three";

// Heights in pixels. The wall is drawn at one unit per pixel.
export const SPACE_ABOVE = 96;
export const PITCH = 0.3;

const PIXEL = 4;

const PALETTES = {
    dark: {
        bricks: ["#24534A", "#1D463E", "#2C6156", "#193C36", "#34685A"],
        glow: "#D9A93A",
        lit: "#6FA58F",
        moss: ["#4C7D58", "#416D4F", "#5C8E60"]
    },
    light: {
        bricks: ["#A9C2AF", "#9AB7A3", "#B9CEBB", "#8FAE9B", "#C4D5C3"],
        glow: "#E3B64C",
        lit: "#E4EDDD",
        moss: ["#7DA878", "#6E996C", "#8FB887"]
    }
};

export const getPalette = (theme) => PALETTES[theme] || PALETTES.light;

export const brickSize = (width) =>
    width <= 650
        ? { width: 40, height: 20, depth: 34 }
        : { width: 56, height: 28, depth: 50 };

// The same "random" number every time for the same brick
export const noise = (a, b, seed = 0) => {
    const value = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453;
    return value - Math.floor(value);
};

// Rises past its target, then settles
export const settle = (progress) => {
    const p = progress - 1;
    return 1 + 2.2 * p * p * p + 1.2 * p * p;
};

// How far a brick is laid, how far it leans out and how big it is right now.
// push: how close the cursor is, from 0 to 1
export function moveBrick(brick, time, push, isStill, motion) {
    const laid = MathUtils.clamp((time - brick.delay) / 0.55, 0, 1);

    // A slow ripple travels along the wall
    const ripple = isStill
        ? 0
        : Math.max(
            0,
            Math.sin(brick.x * 0.0065 + brick.row * 0.55 - time * 0.8)
        ) ** 4;

    const loose = brick.isLoose
        ? MathUtils.smoothstep(
            Math.sin(time * 0.45 + brick.phase),
            -0.75,
            -0.2
        )
        : 1;

    motion.rise = (1 - laid) * 46;
    motion.out = (ripple * 9 + push * 20) * brick.freedom;
    motion.scale = Math.max(0.0001, settle(laid) * loose);

    return motion;
}

// Bricks near the cursor lean out to meet it
export const pushTowards = (brick, pointer, push, isStill, delta) => {
    const distance = Math.hypot(brick.x - pointer.x, brick.y - pointer.y);
    const target = isStill ? 0 : Math.exp(-((distance / 95) ** 2));

    return MathUtils.damp(push, target, 5, delta);
};

// How many rows rise above the ledge, leaving the seat and the text clear
const rowsAbove = (position, seat, isPhone) => {
    if (Math.abs(position - seat) < (isPhone ? 0.26 : 0.1)) return 0;
    if (isPhone) return position > 0.9 ? 1 : 0;
    if (position > 0.955) return 2;
    if (position > 0.9) return 1;
    if (position > 0.5 && position < 0.6) return 1;
    return 0;
};

// Every brick in the wall, in running bond, for a given width
export function layBricks(width, height, seat) {
    const size = brickSize(width);
    const isPhone = width <= 650;
    const seatX = width * seat;
    const lastRow = Math.floor((height - SPACE_ABOVE) / size.height);
    const columns = Math.ceil(width / size.width) + 1;
    const bricks = [];

    for (let row = -2; row <= lastRow; row += 1) {
        const shift = row % 2 === 0 ? 0 : size.width / 2;

        for (let column = 0; column <= columns; column += 1) {
            const x = column * size.width - shift;
            const chance = noise(column, row);

            if (row < 0 && -row > rowsAbove(x / width, seat, isPhone)) {
                continue;
            }

            // Solid at the top, breaking up towards the bottom
            const depthDown = Math.max(0, (row - 2) / (lastRow - 2));
            if (chance < depthDown * 0.6) continue;

            const isTop =
                -row === rowsAbove(x / width, seat, isPhone);

            bricks.push({
                x,
                y: -(row + 0.5) * size.height,
                row,
                shade: Math.floor(noise(column, row, 1) * 5),
                texture: isTop && noise(column, row, 2) > 0.45
                    ? 2
                    : Math.floor(noise(column, row, 3) * 2),
                isGlowing:
                    row > 0 &&
                    Math.abs(x - seatX) > size.width * 1.6 &&
                    noise(column, row, 4) > 0.96,
                // Loose bricks near the bottom slip out and back in
                isLoose: row > 2 && noise(column, row, 5) > 0.62,
                phase: noise(column, row, 6) * Math.PI * 2,
                // The wall is laid outwards from the seat
                delay: Math.abs(x - seatX) / width * 1.1 + row * 0.05 + 0.15,
                // Bricks under the seat stay still
                freedom: Math.min(
                    1,
                    Math.max(0, Math.abs(x - seatX) / size.width - 1.5)
                )
            });
        }
    }

    return bricks;
}

// Pixel textures: two plain stones, tinted later, one that is already coloured
// because moss grows over its edge, and the moss seen from above
export function paintBrickTextures(size, palette) {
    const stone = new Color(palette.bricks[2]);

    const columns = size.width / PIXEL;
    const rows = size.height / PIXEL;

    return [0, 1, 2, 3].map(variant => {
        const canvas = document.createElement("canvas");
        canvas.width = columns;
        canvas.height = rows;

        const context = canvas.getContext("2d");

        for (let y = 0; y < rows; y += 1) {
            for (let x = 0; x < columns; x += 1) {
                let light = 0.84 + Math.floor(noise(x, y, variant + 10) * 4) * 0.035;

                if (y === 0 || x === 0) light += 0.06;
                if (y === rows - 1 || x === columns - 1) light -= 0.13;

                const colour = variant === 2
                    ? stone.clone().multiplyScalar(light * light)
                    : new Color().setScalar(light * light);

                const mossDepth = 1 + Math.floor(noise(x, 0, 20) * 3);

                if (variant === 3 || (variant === 2 && y < mossDepth)) {
                    colour.set(
                        palette.moss[
                            Math.floor(noise(x, y, 21) * palette.moss.length)
                        ]
                    );
                }

                context.fillStyle = colour.getStyle();
                context.fillRect(x, y, 1, 1);
            }
        }

        const texture = new CanvasTexture(canvas);
        texture.colorSpace = SRGBColorSpace;
        texture.magFilter = NearestFilter;

        return texture;
    });
}
