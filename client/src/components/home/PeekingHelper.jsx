import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { MathUtils } from "three";

import { Model } from "../companions/PlumberModel";
import { useOnScreen } from "../../hooks/useMotion";

// How the helper leans in from the right edge of the screen
const LEAN = 0.6;
const TURN = -0.3;
const PLACE = [0.6, -0.88, 0];

// Scrolling makes him swing, as if he were hanging on to the edge
const SWING_LIMIT = 0.16;
const SWING_PULL = 70;
const SWING_DRAG = 7;

// Every so often he ducks back a little, then peeps out again
const DUCK_EVERY = 9;
const DUCK_LASTS = 1.5;
const DUCK_DEPTH = 0.3;

// On small screens he leaves once the visitor stops to read
const READING_DELAY = 1600;

function Hanging({ isStill }) {
    const helper = useRef(null);
    const swing = useRef({ angle: 0, speed: 0, scroll: window.scrollY });

    useFrame(({ clock }, delta) => {
        if (isStill) return;

        const time = clock.elapsedTime;
        const step = Math.min(delta, 1 / 30);
        const state = swing.current;

        const push = MathUtils.clamp(
            (window.scrollY - state.scroll) * 0.008,
            -SWING_LIMIT,
            SWING_LIMIT
        );
        state.scroll = window.scrollY;

        state.speed += ((push - state.angle) * SWING_PULL -
            state.speed * SWING_DRAG) * step;
        state.angle += state.speed * step;

        const duckTime = (time % DUCK_EVERY) - (DUCK_EVERY - DUCK_LASTS);
        const duck = duckTime > 0
            ? Math.sin((duckTime / DUCK_LASTS) * Math.PI) ** 2
            : 0;

        helper.current.rotation.z =
            LEAN + state.angle + Math.sin(time * 1.1) * 0.035 - duck * 0.12;
        helper.current.position.x = PLACE[0] + duck * DUCK_DEPTH;
    });

    return (
        <group ref={helper} position={PLACE} rotation={[0, TURN, LEAN]}>
            <Model pose="peeking" isStill={isStill} />
        </group>
    );
}

// The scene itself, resting whenever it is slid out of sight
function Stage({ isStill }) {
    const stage = useRef(null);
    const isOnScreen = useOnScreen(stage);

    return (
        <div className="peeking-stage" ref={stage}>
            <Canvas
                frameloop={isOnScreen ? "always" : "never"}
                dpr={[1, 2]}
                camera={{ position: [0, 0.2, 5], fov: 19.3 }}
                gl={{ alpha: true, antialias: true }}
            >
                <ambientLight intensity={1.5} />
                <directionalLight position={[3, 5, 4]} intensity={2} />

                <Suspense fallback={null}>
                    <Hanging isStill={isStill} />
                </Suspense>
            </Canvas>
        </div>
    );
}

// The helper peeping in from the right edge while the visitor scrolls.
// Decoration only: clicks pass straight through him.
function PeekingHelper({ isOut, isStill }) {
    const [hasScrolled, setHasScrolled] = useState(false);
    const [isReading, setIsReading] = useState(false);

    useEffect(() => {
        let timeout;

        const handleScroll = () => {
            clearTimeout(timeout);
            setHasScrolled(true);
            setIsReading(false);
            timeout = setTimeout(() => setIsReading(true), READING_DELAY);
        };

        window.addEventListener("scroll", handleScroll, { passive: true });

        return () => {
            clearTimeout(timeout);
            window.removeEventListener("scroll", handleScroll);
        };
    }, []);

    // Built on the first scroll, so the page opens no slower
    if (!hasScrolled && !isOut) return null;

    const className = [
        "peeking-helper",
        isOut && "is-out",
        isReading && "is-reading"
    ].filter(Boolean).join(" ");

    return (
        <div className={className} aria-hidden="true">
            <Stage isStill={isStill} />
        </div>
    );
}

export default PeekingHelper;
