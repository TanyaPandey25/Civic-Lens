import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";

import { Model } from "../companions/PlumberModel";
import {
    useOnScreen,
    useReducedMotion,
    useScrolledPast
} from "../../hooks/useMotion";
import BrickWall from "./BrickWall";
import PeekingHelper from "./PeekingHelper";

// Where the wall's front edge and top are inside the helper's own scene
const WALL_FRONT = 0.1;
const WALL_TOP = -0.47;

// Once his seat is this close to the top of the screen, the header and the
// empty space below his boots mean he can no longer be seen
const OUT_OF_VIEW = 190;

// Invisible surfaces that only show the helper's shadow on the bricks
function ShadowOnWall() {
    return (
        <>
            <mesh position={[0, WALL_TOP - 1, WALL_FRONT]} receiveShadow>
                <planeGeometry args={[4, 2]} />
                <shadowMaterial opacity={0.3} />
            </mesh>

            <mesh
                position={[0, WALL_TOP, WALL_FRONT - 0.25]}
                rotation={[-Math.PI / 2, 0, 0]}
                receiveShadow
            >
                <planeGeometry args={[4, 0.5]} />
                <shadowMaterial opacity={0.3} />
            </mesh>
        </>
    );
}

// The brick wall between the hero and About, with the helper sitting on it
function HeroLedge() {
    const helper = useRef(null);
    const [seat, setSeat] = useState(null);

    const isStill = useReducedMotion();
    const isOnScreen = useOnScreen(helper);
    const hasLeftWall = useScrolledPast(helper, OUT_OF_VIEW);

    // The wall is built around the spot where the helper sits
    useEffect(() => {
        const element = helper.current;

        const measure = () =>
            setSeat(
                (element.offsetLeft + element.offsetWidth / 2) /
                element.offsetParent.offsetWidth
            );

        const observer = new ResizeObserver(measure);
        observer.observe(element);

        return () => observer.disconnect();
    }, []);

    return (
        <div className="hero-ledge">
            {seat !== null && <BrickWall seat={seat} />}

            <div className="hero-companion" ref={helper}>
                <div className="companion-model">
                    <Canvas
                        shadows="percentage"
                        frameloop={isOnScreen ? "always" : "never"}
                        camera={{
                            position: [0, 1.1, 4.5],
                            fov: 35
                        }}
                        gl={{
                            alpha: true,
                            antialias: true
                        }}
                    >
                        <ambientLight intensity={1.5} />

                        <directionalLight
                            position={[3, 5, 4]}
                            intensity={2}
                            castShadow
                            shadow-mapSize={[1024, 1024]}
                            shadow-camera-left={-1.6}
                            shadow-camera-right={1.6}
                            shadow-camera-top={1.6}
                            shadow-camera-bottom={-1.6}
                            shadow-radius={5}
                        />

                        <Suspense fallback={null}>
                            <Model
                                isStill={isStill}
                                position={[0, -0.85, 0]}
                                scale={1}
                            />

                            <ShadowOnWall />
                        </Suspense>
                    </Canvas>
                </div>

                <div className="companion-thought">
                    <span className="thought-label">
                        YOUR CAMPUS HELPER
                    </span>

                    <p>
                        Got a campus issue?
                        <br />
                        Let's get it fixed!
                    </p>
                </div>
            </div>

            <PeekingHelper isOut={hasLeftWall} isStill={isStill} />
        </div>
    );
}

export default HeroLedge;
