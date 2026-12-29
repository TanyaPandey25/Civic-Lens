import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Color, DoubleSide, MathUtils, Object3D } from "three";

import { useOnScreen, useReducedMotion } from "../../hooks/useMotion";
import { PITCH, noise, settle } from "./brickLayout";
import { PETAL_SHADES, paintTreeTextures, plantTrees } from "./treeLayout";

const CAMERA_DISTANCE = 1500;

// The breeze blows towards the left and swells into slow gusts,
// which reach the trees on the right first
const gustAt = (x, time) =>
    0.55 +
    0.3 * Math.sin(time * 0.55 + x * 0.003) +
    0.15 * Math.sin(time * 1.35 + x * 0.007);

// Places every block for this moment. flutter: 1 for blossom, 0 for wood
function swayBlocks(mesh, blocks, dummy, time, isStill, flutter) {
    blocks.forEach((block, index) => {
        const grown = MathUtils.clamp((time - block.delay) / 0.6, 0, 1);

        // Trees bend more the higher up they are
        const wind = isStill ? 0 : gustAt(block.x, time);
        const bend = wind * block.rise ** 2 * block.size * 0.4;
        const shake = Math.sin(time * 2.1 + block.phase) * wind * flutter;

        dummy.position.set(
            block.x - bend + shake * block.size * 0.05,
            // Moves the tree back without lifting it up the screen
            block.y + shake * block.size * 0.055 +
                block.z * Math.tan(PITCH),
            block.z
        );
        dummy.rotation.set(0, block.turn, bend * 0.004 + shake * 0.03);
        dummy.scale.setScalar(Math.max(0.0001, settle(grown) * block.size));
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
}

function Trees({ isStill }) {
    const width = useThree(state => state.size.width);
    const height = useThree(state => state.size.height);
    const foliage = useRef();
    const trunks = useRef();
    const elapsed = useRef(0);

    const { leaves, trunk, planted } = useMemo(
        () => plantTrees(width, height),
        [width, height]
    );

    const textures = useMemo(() => paintTreeTextures(), []);
    const dummy = useMemo(() => new Object3D(), []);

    useEffect(
        () => () =>
            Object.values(textures).forEach(texture => texture.dispose()),
        [textures]
    );

    useLayoutEffect(() => {
        [[foliage, leaves], [trunks, trunk]].forEach(([mesh, blocks]) => {
            blocks.forEach((block, index) =>
                mesh.current.setColorAt(index, block.colour)
            );
            mesh.current.instanceColor.needsUpdate = true;
        });
    }, [leaves, trunk]);

    useFrame((_, delta) => {
        elapsed.current += Math.min(delta, 0.1);

        const time = isStill ? 60 : elapsed.current;

        swayBlocks(foliage.current, leaves, dummy, time, isStill, 1);
        swayBlocks(trunks.current, trunk, dummy, time, isStill, 0);
    });

    return (
        <group position={[-width / 2, -height / 2 / Math.cos(PITCH), 0]}>
            <instancedMesh
                key={`leaves-${leaves.length}`}
                ref={foliage}
                args={[null, null, leaves.length]}
                frustumCulled={false}
            >
                <boxGeometry />
                <meshLambertMaterial map={textures.foliage} alphaTest={0.5} />
            </instancedMesh>

            <instancedMesh
                key={`trunk-${trunk.length}`}
                ref={trunks}
                args={[null, null, trunk.length]}
                frustumCulled={false}
            >
                <boxGeometry args={[0.8, 1, 0.8]} />
                <meshLambertMaterial map={textures.bark} />
            </instancedMesh>

            {!isStill && (
                <FallingPetals
                    planted={planted}
                    isPhone={width <= 650}
                    texture={textures.petal}
                />
            )}
        </group>
    );
}

// Petals come loose from the trees, ride the breeze and drop behind the wall
function FallingPetals({ planted, isPhone, texture }) {
    const mesh = useRef();
    const elapsed = useRef(0);
    const dummy = useMemo(() => new Object3D(), []);
    const count = isPhone ? 16 : 54;

    const petals = useMemo(
        () => Array.from({ length: count }, (_, index) => {
            // Most fall from the nearer trees, which come last
            const pick = Math.floor(
                Math.sqrt(noise(index, 1, 40)) * planted.length
            );
            const tree = planted[pick];

            return {
                x: tree.x + (noise(index, 2, 40) - 0.5) * tree.block * 5,
                y: tree.tall - tree.block * (2 + noise(index, 3, 40) * 3),
                size: (isPhone ? 7 : 11) * (0.75 + noise(index, 4, 40) * 0.6),
                fall: (isPhone ? 24 : 38) * (0.75 + noise(index, 5, 40) * 0.6),
                drift: (isPhone ? 15 : 46) * (0.5 + noise(index, 6, 40)),
                start: noise(index, 7, 40),
                phase: noise(index, 8, 40) * Math.PI * 2,
                colour: new Color(
                    PETAL_SHADES[index % PETAL_SHADES.length]
                )
            };
        }),
        [planted, isPhone, count]
    );

    useLayoutEffect(() => {
        petals.forEach((petal, index) =>
            mesh.current.setColorAt(index, petal.colour)
        );
        mesh.current.instanceColor.needsUpdate = true;
    }, [petals]);

    useFrame((_, delta) => {
        elapsed.current += Math.min(delta, 0.1);

        const time = elapsed.current;

        petals.forEach((petal, index) => {
            const life = petal.y / petal.fall;
            // The first petals wait for the trees to grow
            const clock = time - 1.6 - petal.start * life;
            const age = clock < 0 ? 0 : clock % life;
            const wobble = Math.sin(age * 1.9 + petal.phase);

            // Appears softly on the tree and shrinks away before landing
            const size = petal.size *
                MathUtils.smoothstep(age, 0, 0.8) *
                (1 - MathUtils.smoothstep(age, life - 0.8, life));

            dummy.position.set(
                petal.x -
                    petal.drift * age * (0.6 + gustAt(petal.x, time) * 0.7) +
                    wobble * 15,
                petal.y - petal.fall * age + Math.abs(wobble) * 7,
                260
            );
            // Same distance in front of every tree, at the right height
            dummy.position.y += dummy.position.z * Math.tan(PITCH);
            dummy.rotation.set(
                // Tumbles without turning edge-on for long
                Math.sin(age * 1.3 + petal.phase) * 1.1,
                Math.sin(age * 0.9 + petal.phase * 2) * 0.9,
                wobble * 0.9 + petal.phase
            );
            dummy.scale.setScalar(Math.max(0.0001, size));
            dummy.updateMatrix();
            mesh.current.setMatrixAt(index, dummy.matrix);
        });

        mesh.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh
            key={count}
            ref={mesh}
            args={[null, null, count]}
            frustumCulled={false}
        >
            <planeGeometry />
            <meshBasicMaterial map={texture} alphaTest={0.5} side={DoubleSide} />
        </instancedMesh>
    );
}

// Cherry trees in the empty side of the hero. They stand behind the text, the helper
// and the wall, and fade out before they reach any writing.
function HeroTrees() {
    const frame = useRef(null);
    const isStill = useReducedMotion();
    const isOnScreen = useOnScreen(frame);

    return (
        <div className="hero-trees" ref={frame} aria-hidden="true">
            <Canvas
                orthographic
                flat
                dpr={[1, 1.25]}
                frameloop={isStill ? "demand" : isOnScreen ? "always" : "never"}
                camera={{
                    position: [
                        0,
                        Math.sin(PITCH) * CAMERA_DISTANCE,
                        Math.cos(PITCH) * CAMERA_DISTANCE
                    ],
                    near: 1,
                    far: 4000,
                    zoom: 1
                }}
                gl={{ alpha: true, antialias: true }}
            >
                <ambientLight intensity={1.8} />
                <directionalLight position={[420, 620, 480]} intensity={2} />

                <Trees isStill={isStill} />
            </Canvas>
        </div>
    );
}

export default HeroTrees;
