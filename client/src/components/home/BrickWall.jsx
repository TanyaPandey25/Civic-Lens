import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Color, MathUtils, Object3D } from "three";

import { useOnScreen, useReducedMotion } from "../../hooks/useMotion";
import {
    PITCH,
    SPACE_ABOVE,
    brickSize,
    getPalette,
    layBricks,
    paintBrickTextures,
    settle
} from "./brickLayout";

const CAMERA_DISTANCE = 600;
const TEXTURES = [0, 1, 2];
const MOSSY = 2;
const MOSS_FROM_ABOVE = 3;

// The order in which a box lists its sides: right, left, top, bottom, front, back
const BOX_SIDES = [0, 1, 2, 3, 4, 5];
const TOP_SIDE = 2;
const SPARKS = Array.from({ length: 9 }, (_, index) => index);

const watchTheme = (onChange) => {
    const observer = new MutationObserver(onChange);

    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"]
    });

    return () => observer.disconnect();
};

const readTheme = () =>
    document.documentElement.getAttribute("data-theme") || "light";

function Bricks({ seat, theme, isStill, pointer }) {
    const width = useThree(state => state.size.width);
    const height = useThree(state => state.size.height);
    const meshes = useRef([]);
    const elapsed = useRef(0);

    const palette = getPalette(theme);
    const size = useMemo(() => brickSize(width), [width]);

    const groups = useMemo(() => {
        const bricks = layBricks(width, height, seat);

        return TEXTURES.map(texture => ({
            bricks: bricks.filter(brick => brick.texture === texture),
            pushes: new Float32Array(bricks.length)
        }));
    }, [width, height, seat]);

    const textures = useMemo(
        () => paintBrickTextures(size, palette),
        [size, palette]
    );

    useEffect(
        () => () => textures.forEach(texture => texture.dispose()),
        [textures]
    );

    const tools = useMemo(() => ({
        dummy: new Object3D(),
        colour: new Color(),
        shades: palette.bricks.map(shade => new Color(shade)),
        lit: new Color(palette.lit),
        glow: new Color(palette.glow),
        white: new Color("#FFFFFF")
    }), [palette]);

    useFrame((_, delta) => {
        // After a pause the wall carries on from where it was
        elapsed.current += Math.min(delta, 0.1);

        const time = isStill ? 60 : elapsed.current;
        const { dummy, colour, shades, lit, glow, white } = tools;

        groups.forEach(({ bricks, pushes }, texture) => {
            const mesh = meshes.current[texture];
            if (!mesh) return;

            bricks.forEach((brick, index) => {
                const laid = MathUtils.clamp((time - brick.delay) / 0.55, 0, 1);

                // A slow ripple travels along the wall
                const ripple = isStill
                    ? 0
                    : Math.max(
                        0,
                        Math.sin(brick.x * 0.0065 + brick.row * 0.55 - time * 0.8)
                    ) ** 4;

                // Bricks near the cursor lean out to meet it
                const distance = Math.hypot(
                    brick.x - pointer.current.x,
                    brick.y - pointer.current.y
                );
                const target = isStill ? 0 : Math.exp(-((distance / 95) ** 2));
                pushes[index] = MathUtils.damp(pushes[index], target, 5, delta);

                const out =
                    (ripple * 9 + pushes[index] * 20) * brick.freedom;

                const loose = brick.isLoose
                    ? MathUtils.smoothstep(
                        Math.sin(time * 0.45 + brick.phase),
                        -0.75,
                        -0.2
                    )
                    : 1;

                const scale = Math.max(0.0001, settle(laid) * loose);

                dummy.position.set(
                    brick.x,
                    brick.y + (1 - laid) * 46,
                    out - size.depth / 2
                );
                dummy.scale.set(scale, scale, scale);
                dummy.updateMatrix();
                mesh.setMatrixAt(index, dummy.matrix);

                if (brick.isGlowing) {
                    colour.copy(shades[brick.shade]).lerp(
                        glow,
                        0.45 + Math.sin(time * 1.1 + brick.phase) * 0.25
                    );
                } else {
                    // Mossy stones already have their colour painted on
                    colour.copy(texture === MOSSY ? white : shades[brick.shade]);

                    if (texture !== MOSSY) {
                        colour.lerp(lit, Math.min(0.5, out * 0.026));
                    }
                }

                mesh.setColorAt(index, colour);
            });

            mesh.instanceMatrix.needsUpdate = true;
            if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        });
    });

    // The front edge of the ledge sits SPACE_ABOVE pixels from the top
    const top = (height / 2 - SPACE_ABOVE) / Math.cos(PITCH);

    return (
        <group position={[-width / 2, top, 0]}>
            {groups.map(({ bricks }, texture) => (
                <instancedMesh
                    // A new layout needs a mesh of the right size
                    key={`${texture}-${bricks.length}-${theme}`}
                    ref={(mesh) => {
                        meshes.current[texture] = mesh;
                    }}
                    args={[null, null, bricks.length]}
                    frustumCulled={false}
                >
                    <boxGeometry
                        args={[size.width, size.height, size.depth]}
                    />
                    {BOX_SIDES.map(side => (
                        <meshLambertMaterial
                            key={side}
                            attach={`material-${side}`}
                            map={textures[
                                texture === MOSSY && side === TOP_SIDE
                                    ? MOSS_FROM_ABOVE
                                    : texture
                            ]}
                        />
                    ))}
                </instancedMesh>
            ))}

            {width > 650 && !isStill && (
                <Sparks width={width} colour={palette.glow} />
            )}
        </group>
    );
}

// A few tiny gold cubes drift up from the empty side of the wall
function Sparks({ width, colour }) {
    const mesh = useRef();
    const elapsed = useRef(0);
    const dummy = useMemo(() => new Object3D(), []);

    useFrame((_, delta) => {
        elapsed.current += Math.min(delta, 0.1);

        SPARKS.forEach(index => {
            const life = (elapsed.current * 0.09 + index * 0.37) % 1;
            const place = 0.52 + ((index * 0.618) % 1) * 0.46;

            dummy.position.set(
                width * place + Math.sin(life * 7 + index) * 9,
                life * (SPACE_ABOVE - 10),
                10
            );
            dummy.rotation.set(life * 3, life * 4 + index, 0);
            dummy.scale.setScalar(Math.max(0.0001, Math.sin(life * Math.PI)));
            dummy.updateMatrix();
            mesh.current.setMatrixAt(index, dummy.matrix);
        });

        mesh.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh
            ref={mesh}
            args={[null, null, SPARKS.length]}
            frustumCulled={false}
        >
            <boxGeometry args={[4, 4, 4]} />
            <meshBasicMaterial color={colour} />
        </instancedMesh>
    );
}

// The wall between the hero and the About section. It lies behind the text
// and never takes up space, so nothing on the page moves to make room for it.
// seat: how far along the wall the helper sits, from 0 to 1
function BrickWall({ seat }) {
    const frame = useRef(null);
    const pointer = useRef({ x: -9999, y: -9999 });

    const theme = useSyncExternalStore(watchTheme, readTheme);
    const isStill = useReducedMotion();
    const isOnScreen = useOnScreen(frame);

    useEffect(() => {
        const follow = (event) => {
            const box = frame.current.getBoundingClientRect();

            pointer.current = {
                x: event.clientX - box.left,
                y: box.top + SPACE_ABOVE - event.clientY
            };
        };

        window.addEventListener("pointermove", follow, { passive: true });

        return () => window.removeEventListener("pointermove", follow);
    }, []);

    return (
        <div className="brick-wall" ref={frame} aria-hidden="true">
            <Canvas
                orthographic
                flat
                dpr={[1, 1.5]}
                frameloop={isStill ? "demand" : isOnScreen ? "always" : "never"}
                camera={{
                    position: [
                        0,
                        Math.sin(PITCH) * CAMERA_DISTANCE,
                        Math.cos(PITCH) * CAMERA_DISTANCE
                    ],
                    near: 1,
                    far: 2000,
                    zoom: 1
                }}
                gl={{ alpha: true, antialias: true }}
            >
                <ambientLight intensity={1.9} />
                <directionalLight position={[260, 520, 420]} intensity={1.9} />

                <Bricks
                    seat={seat}
                    theme={theme}
                    isStill={isStill}
                    pointer={pointer}
                />
            </Canvas>
        </div>
    );
}

export default BrickWall;
