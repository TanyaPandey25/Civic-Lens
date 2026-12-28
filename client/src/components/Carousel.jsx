import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

const SPEED = 0.025; // pixels per millisecond
const MIN_ITEMS_TO_LOOP = 4;
const RESUME_DELAY = 1500;

// Continuously moving carousel with left / right arrows.
// The items are repeated enough times to fill the screen, which lets the
// position wrap around without a visible jump. With only a few items it stays
// still instead of showing the same card several times side by side.
//
// renderItem(item, index, isDuplicate) must return a single card element.
function Carousel({ items, getKey, renderItem, label }) {
    const viewportRef = useRef(null);
    const groupRef = useRef(null);
    const isPaused = useRef(false);
    const resumeAt = useRef(0);
    const pendingScroll = useRef(0);
    const groupWidth = useRef(0);

    const [copies, setCopies] = useState(2);

    const loops = items.length >= MIN_ITEMS_TO_LOOP;

    // Work out how many repeats are needed for the current screen width
    useEffect(() => {
        const viewport = viewportRef.current;
        const group = groupRef.current;

        const measure = () => {
            const width = group.getBoundingClientRect().width;
            groupWidth.current = width;

            if (width > 0) {
                setCopies(Math.ceil(viewport.clientWidth / width) + 1);
            }
        };

        const observer = new ResizeObserver(measure);
        observer.observe(viewport);
        observer.observe(group);

        return () => observer.disconnect();
    }, []);

    // Move the carousel, but only while it is on screen
    useEffect(() => {
        const viewport = viewportRef.current;

        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        );

        let animationFrame;
        let previousTime = 0;
        let position = viewport.scrollLeft;
        let lastWritten = position;

        const move = (time) => {
            const delta = previousTime
                ? Math.min(time - previousTime, 40)
                : 0;

            previousTime = time;

            // The user swiped, or tabbed to a card that was out of view
            if (Math.abs(viewport.scrollLeft - lastWritten) > 1) {
                position = viewport.scrollLeft;
                lastWritten = position;
                pendingScroll.current = 0;
                resumeAt.current = time + RESUME_DELAY;
            }

            let next = position;

            if (pendingScroll.current !== 0) {
                const remaining = pendingScroll.current;

                const step =
                    reducedMotion.matches || Math.abs(remaining) < 0.5
                        ? remaining
                        : remaining * (1 - Math.exp(-delta / 110));

                pendingScroll.current = remaining - step;
                next += step;
            } else if (
                loops &&
                !reducedMotion.matches &&
                !isPaused.current &&
                time > resumeAt.current
            ) {
                next += delta * SPEED;
            }

            if (next !== position) {
                const width = groupWidth.current;

                if (loops && width > 0) {
                    next = ((next % width) + width) % width;
                } else {
                    const end = viewport.scrollWidth - viewport.clientWidth;
                    next = Math.min(Math.max(next, 0), end);
                }

                position = next;
                viewport.scrollLeft = next;
                lastWritten = viewport.scrollLeft;
            }

            animationFrame = requestAnimationFrame(move);
        };

        const observer = new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(animationFrame);

            if (entry.isIntersecting) {
                previousTime = 0;
                animationFrame = requestAnimationFrame(move);
            }
        });

        observer.observe(viewport);

        return () => {
            observer.disconnect();
            cancelAnimationFrame(animationFrame);
        };
    }, [loops]);

    // Move by exactly one card
    const scrollByCard = (direction) => {
        if (items.length === 0) return;

        pendingScroll.current +=
            direction * (groupWidth.current / items.length);

        resumeAt.current = performance.now() + RESUME_DELAY;
    };

    const pause = () => {
        isPaused.current = true;
    };

    const resume = () => {
        isPaused.current = false;
    };

    const resumeAfterTouch = () => {
        isPaused.current = false;
        resumeAt.current = performance.now() + RESUME_DELAY;
    };

    return (
        <div className="pulse-carousel-shell">
            <button
                type="button"
                className="pulse-arrow pulse-arrow-left"
                onClick={() => scrollByCard(-1)}
                aria-label="Previous cards"
            >
                <ArrowLeft size={20} />
            </button>

            <div
                className="pulse-carousel"
                ref={viewportRef}
                role="region"
                aria-label={label}
                onPointerEnter={event => {
                    if (event.pointerType === "mouse") pause();
                }}
                onPointerLeave={event => {
                    if (event.pointerType === "mouse") resume();
                }}
                onTouchStart={pause}
                onTouchEnd={resumeAfterTouch}
                onTouchCancel={resumeAfterTouch}
                onFocus={event => {
                    if (event.target.matches(":focus-visible")) pause();
                }}
                onBlur={resume}
            >
                <div className="pulse-marquee-track">
                    {Array.from({ length: loops ? copies : 1 }, (_, copy) => (
                        <div
                            className="pulse-marquee-group"
                            key={copy}
                            ref={copy === 0 ? groupRef : undefined}
                            aria-hidden={copy > 0 ? "true" : undefined}
                        >
                            {items.map((item, index) => (
                                <Fragment key={getKey(item)}>
                                    {renderItem(item, index, copy > 0)}
                                </Fragment>
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            <button
                type="button"
                className="pulse-arrow pulse-arrow-right"
                onClick={() => scrollByCard(1)}
                aria-label="Next cards"
            >
                <ArrowRight size={20} />
            </button>
        </div>
    );
}

export default Carousel;
