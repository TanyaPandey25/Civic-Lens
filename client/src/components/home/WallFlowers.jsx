import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, MathUtils, Object3D } from "three";

import { moveBrick, pushTowards, settle } from "./brickLayout";
import { getFlowerColours, plantFlowers } from "./flowerLayout";

// Small block flowers growing out of the joints between the bricks. They
// arrive, ripple, lean out and slip away together with their brick.
function WallFlowers({ bricks, width, theme, isStill, pointer }) {
    const mesh = useRef();
    const elapsed = useRef(0);

    const block = width <= 650 ? 4 : 5;

    const { flowers, pushes, total } = useMemo(() => {
        const planted = plantFlowers(bricks, width);

        return {
            flowers: planted,
            pushes: new Float32Array(planted.length),
            total: planted.reduce((sum, { blocks }) => sum + blocks.length, 0)
        };
    }, [bricks, width]);

    const tools = useMemo(() => {
        const colours = getFlowerColours(theme);

        return {
            dummy: new Object3D(),
            colour: new Color(),
            motion: {},
            petals: colours.petals.map(shade => new Color(shade)),
            heart: new Color(colours.heart),
            leaf: new Color(colours.leaf),
            white: new Color("#FFFFFF")
        };
    }, [theme]);

    useFrame((_, delta) => {
        if (!mesh.current) return;

        elapsed.current += Math.min(delta, 0.1);

        const time = isStill ? 60 : elapsed.current;
        const { dummy, colour, motion, petals, heart, leaf, white } = tools;
        let instance = 0;

        flowers.forEach((flower, index) => {
            const { brick, blocks } = flower;

            pushes[index] = pushTowards(
                brick,
                pointer.current,
                pushes[index],
                isStill,
                delta
            );

            const { rise, out, scale } = moveBrick(
                brick,
                time,
                pushes[index],
                isStill,
                motion
            );

            // Opens once its brick is in place, and a little more near the cursor
            const bloom = settle(
                MathUtils.clamp((time - brick.delay - 0.5) / 0.7, 0, 1)
            );
            const size = Math.max(
                0.0001,
                block * bloom * scale * (1 + pushes[index] * 0.25)
            );

            const sway = isStill
                ? 0
                : Math.sin(time * 1.1 + brick.phase) * 0.11;
            const cos = Math.cos(sway);
            const sin = Math.sin(sway);

            blocks.forEach(({ x, y, z, part }) => {
                dummy.position.set(
                    brick.x + flower.x * scale + (x * cos - y * sin) * size,
                    brick.y + rise + flower.y * scale +
                        (x * sin + y * cos) * size,
                    out + flower.z + (z + 0.5) * size
                );
                dummy.rotation.z = sway;
                dummy.scale.setScalar(size);
                dummy.updateMatrix();
                mesh.current.setMatrixAt(instance, dummy.matrix);

                if (part === "petal") {
                    colour.copy(petals[flower.shade % petals.length]);
                } else {
                    colour.copy(part === "heart" ? heart : leaf);
                }

                // Lights up on its way out, the way the bricks do
                colour.lerp(white, Math.min(0.1, out * 0.005));
                mesh.current.setColorAt(instance, colour);

                instance += 1;
            });
        });

        mesh.current.instanceMatrix.needsUpdate = true;
        mesh.current.instanceColor.needsUpdate = true;
    });

    if (total === 0) return null;

    return (
        <instancedMesh
            // A new layout needs a mesh of the right size
            key={total}
            ref={mesh}
            args={[null, null, total]}
            frustumCulled={false}
        >
            <boxGeometry args={[1, 1, 1]} />
            <meshLambertMaterial />
        </instancedMesh>
    );
}

export default WallFlowers;
