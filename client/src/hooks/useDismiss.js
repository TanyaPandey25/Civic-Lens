import { useEffect } from "react";

// Closes an open panel with Escape or a click elsewhere
export function useDismiss(isOpen, containerRef, close) {
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event) => {
            // Escape closes the emergency alert first when it is showing
            const isAlertOpen = document.querySelector("dialog[open]");

            if (event.key === "Escape" && !isAlertOpen) close();
        };

        const handlePointerDown = (event) => {
            if (
                !containerRef.current.contains(event.target) &&
                !event.target.closest("dialog")
            ) {
                close();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("pointerdown", handlePointerDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("pointerdown", handlePointerDown);
        };
    }, [isOpen, containerRef, close]);
}
