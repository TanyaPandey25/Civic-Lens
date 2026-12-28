import { useEffect, useState, useSyncExternalStore } from "react";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// True when the visitor has asked their device for less movement
export function useReducedMotion() {
    return useSyncExternalStore(
        (onChange) => {
            reducedMotion.addEventListener("change", onChange);
            return () => reducedMotion.removeEventListener("change", onChange);
        },
        () => reducedMotion.matches
    );
}

// True once the element has gone out of view above the given line, which is
// measured in pixels from the top of the screen
export function useScrolledPast(ref, line) {
    const [isPast, setIsPast] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => setIsPast(
                !entry.isIntersecting && entry.boundingClientRect.top < line
            ),
            { rootMargin: `-${line}px 0px 0px` }
        );

        observer.observe(ref.current);

        return () => observer.disconnect();
    }, [ref, line]);

    return isPast;
}

// True while the element is on screen, so 3D scenes can rest when it is not
export function useOnScreen(ref) {
    const [isOnScreen, setIsOnScreen] = useState(true);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) =>
            setIsOnScreen(entry.isIntersecting)
        );

        observer.observe(ref.current);

        return () => observer.disconnect();
    }, [ref]);

    return isOnScreen;
}
