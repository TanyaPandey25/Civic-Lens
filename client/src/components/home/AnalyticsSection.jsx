import { useEffect, useRef, useState } from "react";
import { ClipboardList, Layers3, BarChart3 } from "lucide-react";

import Reveal from "../Reveal";
import StatisticsChart from "./StatisticsChart";

const NAVBAR_HEIGHT = 76;

const BOXES = [
    {
        id: "status",
        icon: ClipboardList,
        title: "Issue Status",
        description: "How many reports are at each stage",
        chartTitle: "Reports by status"
    },
    {
        id: "categories",
        icon: Layers3,
        title: "Issue Categories",
        description: "Which kinds of problems get reported",
        chartTitle: "Reports by category"
    },
    {
        id: "severity",
        icon: BarChart3,
        title: "Issue Severity",
        description: "Low, medium and high severity reports",
        chartTitle: "Reports by severity"
    }
];

function AnalyticsSection({ stats, charts, isReady }) {
    const [activeBox, setActiveBox] = useState(null);
    const [opensBelow, setOpensBelow] = useState(false);
    const gridRef = useRef(null);
    const popupRef = useRef(null);
    const shouldReveal = useRef(false);

    // Open on whichever side of the box has more room
    const openChart = (id, box) => {
        const rect = box.getBoundingClientRect();
        const spaceAbove = rect.top - NAVBAR_HEIGHT;
        const spaceBelow = window.innerHeight - rect.bottom;

        setOpensBelow(spaceBelow > spaceAbove);
        setActiveBox(id);
    };

    // On a small screen neither side may have enough room, so bring the whole
    // chart into view. Not for a mouse, which would lose the box by scrolling.
    useEffect(() => {
        if (activeBox && shouldReveal.current) {
            popupRef.current?.scrollIntoView({ block: "nearest" });
        }
    }, [activeBox]);

    // Close with Escape, or by tapping elsewhere on a touch screen
    useEffect(() => {
        if (!activeBox) return;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") setActiveBox(null);
        };

        const handlePointerDown = (event) => {
            if (!gridRef.current.contains(event.target)) setActiveBox(null);
        };

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("pointerdown", handlePointerDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("pointerdown", handlePointerDown);
        };
    }, [activeBox]);

    const summary = [
        { label: "TOTAL ISSUES", value: stats.total },
        { label: "RESOLVED", value: stats.resolved },
        { label: "NEEDING ATTENTION", value: stats.needingAttention }
    ];

    return (
        <section
            id="report-analytics"
            className="home-section"
            aria-labelledby="analytics-title"
        >
            <Reveal className="pulse-heading">
                <p className="eyebrow">REPORT ANALYTICS</p>

                <h2 id="analytics-title">
                    Campus
                    <span> at a glance.</span>
                </h2>

                <p>
                    What gets reported, how serious it is, and how much of it
                    has been resolved.
                </p>
            </Reveal>

            <Reveal className="analytics-summary" delay={80}>
                {summary.map(item => (
                    <div key={item.label}>
                        <span>{item.label}</span>
                        <strong>{isReady ? item.value : "—"}</strong>
                    </div>
                ))}
            </Reveal>

            <Reveal delay={160}>
                <div className="analytics-boxes" ref={gridRef}>
                    {BOXES.map(({ id, icon: Icon, title, description, chartTitle }) => {
                        const isOpen = activeBox === id;

                        return (
                            <div
                                className="analytics-box-wrap"
                                key={id}
                                onPointerEnter={event => {
                                    if (event.pointerType === "mouse") {
                                        shouldReveal.current = false;
                                        openChart(id, event.currentTarget);
                                    }
                                }}
                                onPointerLeave={event => {
                                    if (event.pointerType === "mouse") {
                                        setActiveBox(null);
                                    }
                                }}
                            >
                                <button
                                    type="button"
                                    className={`analytics-box ${isOpen ? "is-open" : ""}`}
                                    aria-expanded={isOpen}
                                    aria-controls={`analytics-popup-${id}`}
                                    onClick={event => {
                                        // A mouse has already opened it by hovering
                                        const isMouse =
                                            event.nativeEvent.pointerType === "mouse";

                                        shouldReveal.current = !isMouse;

                                        if (isOpen && !isMouse) {
                                            setActiveBox(null);
                                        } else {
                                            openChart(id, event.currentTarget);
                                        }
                                    }}
                                >
                                    <Icon size={26} strokeWidth={1.7} />

                                    <span className="analytics-box-title">
                                        {title}
                                    </span>

                                    <span className="analytics-box-description">
                                        {description}
                                    </span>
                                </button>

                                {isOpen && (
                                    <div
                                        id={`analytics-popup-${id}`}
                                        ref={popupRef}
                                        className={`analytics-popup ${opensBelow ? "opens-below" : ""}`}
                                        role="region"
                                        aria-label={chartTitle}
                                    >
                                        <div className="analytics-popup-panel">
                                            {isReady ? (
                                                <StatisticsChart
                                                    title={chartTitle}
                                                    items={charts[id]}
                                                />
                                            ) : (
                                                <p className="statistics-empty">
                                                    Waiting for live data...
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </Reveal>
        </section>
    );
}

export default AnalyticsSection;
