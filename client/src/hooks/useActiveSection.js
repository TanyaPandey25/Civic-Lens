import { useEffect, useState } from "react";
import { HOME_SECTIONS } from "../data/homeSections";

// Returns the id of the home section crossing the middle of the screen,
// or null while the hero (or another page) is showing.
export function useActiveSection(pathname) {
    const [activeId, setActiveId] = useState(null);
    const isHome = pathname === "/";

    useEffect(() => {
        if (!isHome) return;

        const visible = new Set();

        const observer = new IntersectionObserver(
            entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        visible.add(entry.target.id);
                    } else {
                        visible.delete(entry.target.id);
                    }
                });

                const current = HOME_SECTIONS.find(({ id }) => visible.has(id));
                setActiveId(current?.id ?? null);
            },
            { rootMargin: "-45% 0px -54% 0px" }
        );

        HOME_SECTIONS.forEach(({ id }) => {
            const element = document.getElementById(id);
            if (element) observer.observe(element);
        });

        return () => observer.disconnect();
    }, [isHome]);

    return isHome ? activeId : null;
}
