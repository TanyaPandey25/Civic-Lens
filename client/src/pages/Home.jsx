
import { useEffect, useRef, useState, Suspense } from "react";
import {
    ArrowLeft,
    ArrowRight,
    ClipboardList,
    MapPin,
    Layers3,
    Search,
    Wrench,
    CircleCheck,
    X,
    BarChart3
} from "lucide-react";

import { Canvas } from "@react-three/fiber";
import { Model } from "../components/companions/PlumberModel";

const API = "https://civiclens-backend-oru7.onrender.com/api";

const STATUSES = [
    "Reported",
    "Under Investigation",
    "Action Taken",
    "Resolved"
];

const SEVERITIES = ["Low", "Medium", "High"];

const HERO_WORDS = [
    "seen",
    "heard",
    "fixed",
    "count",
    "matter",
    "solved"
];

const JOURNEY_CARDS = [
    {
        number: "01",
        label: "THE FIRST SIGNAL",
        title: "Notice it. Report it.",
        description:
            "Every improvement begins when someone speaks up. Give campus concerns a place to be heard.",
        icon: ClipboardList
    },
    {
        number: "02",
        label: "PINPOINT THE PROBLEM",
        title: "Know where it happens.",
        description:
            "Identify the exact locations where campus issues need attention.",
        icon: MapPin
    },
    {
        number: "03",
        label: "SEE THE BIGGER PICTURE",
        title: "Understand the pattern.",
        description:
            "Explore reported concerns and recognize recurring campus problems.",
        icon: Layers3
    },
    {
        number: "04",
        label: "MOVE TOWARDS CHANGE",
        title: "Prioritize what matters.",
        description:
            "Bring attention to reported concerns that need investigation and action.",
        icon: Search
    },
    {
        number: "05",
        label: "FOLLOW THE RESPONSE",
        title: "Track every update.",
        description:
            "Keep track of concerns as they move through the resolution process.",
        icon: Wrench
    },
    {
        number: "06",
        label: "A BETTER CAMPUS",
        title: "Make progress visible.",
        description:
            "Every resolved issue is a step towards a safer, better-maintained campus.",
        icon: CircleCheck
    }
];

// STATISTICS BAR CHART

function StatisticsChart({ title, subtitle, items, animated, chartType }) {
    const maximum = Math.max(...items.map(item => item.value), 1);

    return (
        <section className="statistics-chart">
            <div className="statistics-chart-heading">
                <h3>{title}</h3>
                <p>{subtitle}</p>
            </div>

            {items.length === 0 ? (
                <p className="statistics-empty">
                    No data available yet.
                </p>
            ) : (
                <div className="statistics-chart-scroll">
                    <div className="statistics-bars">
                        {items.map((item, index) => {
                            const height = item.value > 0
                                ? (item.value / maximum) * 100
                                : 0;

                            return (
                                <div
                                    className="statistics-bar-item"
                                    key={`${item.label}-${index}`}
                                >
                                    <span className="statistics-bar-value">
                                        {item.value}
                                    </span>

                                    <div className="statistics-bar-track">
                                        <div
                                            className={`statistics-bar-fill statistics-bar-${chartType}`}
                                            style={{
                                                height: animated
                                                    ? `${height}%`
                                                    : "0%",
                                                transitionDelay: `${index * 65}ms`
                                            }}
                                        />
                                    </div>

                                    <span className="statistics-bar-label">
                                        {item.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </section>
    );
}

// 3D PLUMBER COMPANION

function PlumberCompanion() {
    return (
        <div className="hero-companion">
            <div className="companion-model">
                <Canvas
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
                    />

                    <Suspense fallback={null}>
                        <Model
                            animation="idle"
                            position={[0, -0.85, 0]}
                            scale={1}
                        />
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
    );
}

function Home() {
    const [issues, setIssues] = useState([]);
    const [count, setCount] = useState(null);
    const [displayCount, setDisplayCount] = useState(0);

    const [isStatisticsOpen, setIsStatisticsOpen] = useState(false);
    const [activeChart, setActiveChart] = useState(null);
    const [areBarsAnimated, setAreBarsAnimated] = useState(false);

    // Hero typewriter state
    const [heroWord, setHeroWord] = useState("");
    const [heroWordIndex, setHeroWordIndex] = useState(0);
    const [isDeletingHeroWord, setIsDeletingHeroWord] = useState(false);

    const displayedCountRef = useRef(0);
    const carouselRef = useRef(null);
    const isCarouselHovered = useRef(false);
    const manualPauseUntil = useRef(0);

    // Continuous typewriter animation for the hero headline
    useEffect(() => {
        const currentWord = HERO_WORDS[heroWordIndex];

        let timeout;

        if (!isDeletingHeroWord) {
            if (heroWord.length < currentWord.length) {
                timeout = setTimeout(() => {
                    setHeroWord(
                        currentWord.substring(0, heroWord.length + 1)
                    );
                }, 110);
            } else {
                timeout = setTimeout(() => {
                    setIsDeletingHeroWord(true);
                }, 1200);
            }
        } else {
            if (heroWord.length > 0) {
                timeout = setTimeout(() => {
                    setHeroWord(
                        currentWord.substring(0, heroWord.length - 1)
                    );
                }, 55);
            } else {
                timeout = setTimeout(() => {
                    setIsDeletingHeroWord(false);
                    setHeroWordIndex(
                        (previousIndex) =>
                            (previousIndex + 1) % HERO_WORDS.length
                    );
                }, 250);
            }
        }

        return () => clearTimeout(timeout);
    }, [heroWord, heroWordIndex, isDeletingHeroWord]);

    // Fetch live report data
    useEffect(() => {
        let isMounted = true;

        const fetchIssues = async () => {
            try {
                const response = await fetch(`${API}/issues`);

                if (!response.ok) {
                    throw new Error("Failed to fetch reports");
                }

                const data = await response.json();

                const reports = Array.isArray(data.issues)
                    ? data.issues
                    : [];

                if (isMounted) {
                    setIssues(reports);
                    setCount(reports.length);
                }

            } catch (error) {
                console.error("Report count error:", error);
            }
        };

        fetchIssues();

        const interval = setInterval(fetchIssues, 10000);

        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, []);

    // Animate the live report counter
    useEffect(() => {
        if (count === null) return;

        const start = displayedCountRef.current;
        const difference = count - start;
        const duration = 1200;
        const startTime = performance.now();

        let animationFrame;

        const animate = (currentTime) => {
            const progress = Math.min(
                (currentTime - startTime) / duration,
                1
            );

            const eased = 1 - Math.pow(1 - progress, 4);

            const currentNumber = Math.round(
                start + difference * eased
            );

            displayedCountRef.current = currentNumber;
            setDisplayCount(currentNumber);

            if (progress < 1) {
                animationFrame = requestAnimationFrame(animate);
            }
        };

        animationFrame = requestAnimationFrame(animate);

        return () => cancelAnimationFrame(animationFrame);
    }, [count]);

    // Restart the selected chart animation every time it opens
    useEffect(() => {
        if (!activeChart) {
            setAreBarsAnimated(false);
            return;
        }

        setAreBarsAnimated(false);

        let secondFrame;

        const firstFrame = requestAnimationFrame(() => {
            secondFrame = requestAnimationFrame(() => {
                setAreBarsAnimated(true);
            });
        });

        return () => {
            cancelAnimationFrame(firstFrame);

            if (secondFrame) {
                cancelAnimationFrame(secondFrame);
            }
        };
    }, [activeChart]);

    // Close the chart first, then the Statistics popup using Escape
    useEffect(() => {
        if (!isStatisticsOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                if (activeChart) {
                    setActiveChart(null);
                } else {
                    setIsStatisticsOpen(false);
                }
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isStatisticsOpen, activeChart]);

    // Automatically move the carousel continuously
    useEffect(() => {
        const carousel = carouselRef.current;

        if (!carousel) return;

        let animationFrame;
        let previousTime = 0;

        const moveCarousel = (currentTime) => {
            if (!previousTime) {
                previousTime = currentTime;
            }

            const delta = Math.min(
                currentTime - previousTime,
                40
            );

            previousTime = currentTime;

            const isManuallyPaused =
                currentTime < manualPauseUntil.current;

            if (
                !isCarouselHovered.current &&
                !isManuallyPaused
            ) {
                carousel.scrollLeft += delta * 0.025;
            }

            const loopWidth = carousel.scrollWidth / 2;

            if (loopWidth > 0) {
                if (carousel.scrollLeft >= loopWidth) {
                    carousel.scrollLeft -= loopWidth;
                }

                if (carousel.scrollLeft < 0) {
                    carousel.scrollLeft += loopWidth;
                }
            }

            animationFrame = requestAnimationFrame(moveCarousel);
        };

        animationFrame = requestAnimationFrame(moveCarousel);

        return () => {
            cancelAnimationFrame(animationFrame);
        };
    }, []);

    // Manually move the carousel by one card
    const scrollCarousel = (direction) => {
        const carousel = carouselRef.current;

        if (!carousel) return;

        const card = carousel.querySelector(".journey-card");

        if (!card) return;

        const gap = window.innerWidth <= 700 ? 15 : 20;
        const cardWidth = card.offsetWidth + gap;
        const loopWidth = carousel.scrollWidth / 2;

        if (loopWidth <= 0) return;

        manualPauseUntil.current = performance.now() + 450;

        if (
            direction < 0 &&
            carousel.scrollLeft <= 1
        ) {
            carousel.scrollLeft = loopWidth;
        }

        carousel.scrollLeft += direction * cardWidth;

        if (carousel.scrollLeft >= loopWidth) {
            carousel.scrollLeft -= loopWidth;
        }

        if (carousel.scrollLeft < 0) {
            carousel.scrollLeft += loopWidth;
        }
    };

    // Calculate issue statistics
    const statusCounts = STATUSES.reduce((result, status) => {
        result[status] = issues.filter(
            issue => issue.status === status
        ).length;

        return result;
    }, {});

    const totalIssues = issues.length;
    const resolvedCount = statusCounts["Resolved"];

    const uniqueLocations = new Set(
        issues
            .map(issue => issue.location)
            .filter(Boolean)
    ).size;

    const uniqueCategories = new Set(
        issues
            .map(issue => issue.category)
            .filter(Boolean)
    ).size;

    const activeCount =
        statusCounts["Reported"] +
        statusCounts["Under Investigation"];

    const inProgressCount =
        statusCounts["Under Investigation"] +
        statusCounts["Action Taken"];

    // Dynamic category statistics
    const categoryCounts = Object.entries(
        issues.reduce((result, issue) => {
            const category = issue.category?.trim() || "Uncategorized";

            result[category] = (result[category] || 0) + 1;

            return result;
        }, {})
    )
        .map(([label, value]) => ({ label, value }))
        .sort((a, b) => b.value - a.value);

    // Severity statistics
    const severityCounts = SEVERITIES.map(severity => ({
        label: severity,
        value: issues.filter(
            issue =>
                issue.severity?.toLowerCase() === severity.toLowerCase()
        ).length
    }));

    const statusChartData = STATUSES.map(status => ({
        label: status,
        value: statusCounts[status]
    }));

    // Statistics displayed on the six journey cards
    const cardMetrics = [
        {
            value: totalIssues.toString().padStart(2, "0"),
            label: "TOTAL REPORTS",
            isText: false
        },
        {
            value: uniqueLocations.toString().padStart(2, "0"),
            label: "CAMPUS LOCATIONS",
            isText: false
        },
        {
            value: uniqueCategories.toString().padStart(2, "0"),
            label: "ISSUE CATEGORIES",
            isText: false
        },
        {
            value: activeCount.toString().padStart(2, "0"),
            label: "NEEDING ATTENTION",
            isText: false
        },
        {
            value: inProgressCount.toString().padStart(2, "0"),
            label: "IN PROGRESS",
            isText: false
        },
        {
            value: resolvedCount.toString().padStart(2, "0"),
            label: "ISSUES RESOLVED",
            isText: false
        }
    ];

    // Render one complete set of journey cards
    const renderJourneyCards = (isDuplicate = false) => (
        <div
            className="pulse-marquee-group"
            aria-hidden={isDuplicate ? "true" : undefined}
        >
            {JOURNEY_CARDS.map((stage, index) => {
                const StageIcon = stage.icon;
                const metric = cardMetrics[index];

                return (
                    <article
                        className="journey-card"
                        key={`${isDuplicate ? "duplicate-" : ""}${stage.number}`}
                    >
                        <div className={`journey-card-visual journey-visual-${index + 1}`}>
                            <div className="journey-visual-top">
                                <span>
                                    CIVICLENS / {stage.number}
                                </span>

                                <StageIcon size={20} />
                            </div>

                            <div className="journey-visual-main">
                                <span className={`journey-visual-value ${
                                    metric.isText ? "is-text" : ""
                                }`}>
                                    {metric.value}
                                </span>

                                <span className="journey-visual-label">
                                    {metric.label}
                                </span>
                            </div>

                            <div className="journey-visual-lines">
                                <span></span>
                                <span></span>
                                <span></span>
                            </div>

                            <span className="journey-visual-number">
                                {stage.number}
                            </span>
                        </div>

                        <div className="journey-card-content">
                            <div className="journey-card-meta">
                                <span>{stage.label}</span>
                                <span>{stage.number} / 06</span>
                            </div>

                            <h3>{stage.title}</h3>

                            <p>{stage.description}</p>
                        </div>
                    </article>
                );
            })}
        </div>
    );

    return (
        <main>
            {/* HERO */}

            <section className="hero">
                <div className="hero-content">
                    <p className="eyebrow">
                        A BETTER CAMPUS STARTS HERE
                    </p>

                    <h1>
                        Make campus problems
                        {" "}
                        <span className="hero-rotating-word">
                            {heroWord}
                        </span>
                        <span className="hero-heading-period">.</span>
                    </h1>

                    <p className="hero-text">
                        The leaking ceiling. The broken lights.
                        The problems everyone notices but nobody
                        knows where to report.

                        CivicLens gives every campus concern
                        a place to be heard and tracked.
                    </p>

                    {/* CAMPUS IMPACT / STATISTICS ENTRY */}

                    <button
                        type="button"
                        className="report-counter report-counter-button"
                        onClick={() => setIsStatisticsOpen(true)}
                        aria-label="View campus issue statistics"
                    >
                        <div className="counter-icon">
                            <ClipboardList
                                size={27}
                                color="#9AB9A5"
                                strokeWidth={1.8}
                            />
                        </div>

                        <div className="counter-content">
                            <span className="counter-label">
                                CAMPUS IMPACT
                            </span>

                            <div className="counter-number">
                                {count === null ? "—" : displayCount}
                                <span className="counter-plus">+</span>
                            </div>

                            <p className="counter-description">
                                Reports submitted by students
                            </p>
                        </div>

                        <div className="counter-live">
                            <span className="live-dot"></span>
                            LIVE
                        </div>
                    </button>
                </div>

                <PlumberCompanion />
            </section>

            {/* STATISTICS OVERVIEW MODAL */}

            {isStatisticsOpen && (
                <div
                    className="statistics-modal-overlay"
                    onClick={() => {
                        setActiveChart(null);
                        setIsStatisticsOpen(false);
                    }}
                >
                    <section
                        className="statistics-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="statistics-modal-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="statistics-modal-header">
                            <div>
                                <span className="statistics-modal-eyebrow">
                                    CIVICLENS / CAMPUS DATA
                                </span>

                                <h2 id="statistics-modal-title">
                                    Campus at a glance.
                                </h2>

                                <p>
                                    A live overview of reported campus issues,
                                    their status and the attention they need.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="statistics-modal-close"
                                onClick={() => setIsStatisticsOpen(false)}
                                aria-label="Close statistics"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="statistics-modal-summary">
                            <div>
                                <span className="statistics-summary-label">
                                    TOTAL REPORTS
                                </span>

                                <strong>{totalIssues}</strong>
                            </div>

                            <div>
                                <span className="statistics-summary-label">
                                    RESOLVED
                                </span>

                                <strong>{resolvedCount}</strong>
                            </div>

                            <div>
                                <span className="statistics-summary-label">
                                    NEEDING ATTENTION
                                </span>

                                <strong>{activeCount}</strong>
                            </div>
                        </div>

                        <div className="statistics-selection">
                            <p className="statistics-selection-heading">
                                EXPLORE CAMPUS STATISTICS
                            </p>

                            <div className="statistics-selection-grid">
                                <button
                                    type="button"
                                    className="statistics-selection-card"
                                    disabled={count === null}
                                    onClick={() => setActiveChart("status")}
                                >
                                    <ClipboardList size={23} />

                                    <span className="statistics-selection-title">
                                        Issue Status
                                    </span>

                                    <span className="statistics-selection-description">
                                        View reports across all four status stages
                                    </span>

                                    <span className="statistics-selection-action">
                                        VIEW GRAPH →
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    className="statistics-selection-card"
                                    disabled={count === null}
                                    onClick={() => setActiveChart("categories")}
                                >
                                    <Layers3 size={23} />

                                    <span className="statistics-selection-title">
                                        Issue Categories
                                    </span>

                                    <span className="statistics-selection-description">
                                        Explore the distribution of reported issues
                                    </span>

                                    <span className="statistics-selection-action">
                                        VIEW GRAPH →
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    className="statistics-selection-card"
                                    disabled={count === null}
                                    onClick={() => setActiveChart("severity")}
                                >
                                    <BarChart3 size={23} />

                                    <span className="statistics-selection-title">
                                        Issue Severity
                                    </span>

                                    <span className="statistics-selection-description">
                                        Compare low, medium and high severity reports
                                    </span>

                                    <span className="statistics-selection-action">
                                        VIEW GRAPH →
                                    </span>
                                </button>
                            </div>

                            {count === null && (
                                <div className="statistics-loading">
                                    Loading live statistics...
                                </div>
                            )}
                        </div>

                        <div className="statistics-modal-footer">
                            <span>
                                <span className="statistics-live-dot"></span>
                                LIVE DATA
                            </span>

                            <span>
                                Updates automatically every 10 seconds
                            </span>
                        </div>
                    </section>
                </div>
            )}

            {/* INDIVIDUAL STATISTICS CHART MODAL */}

            {activeChart && isStatisticsOpen && (
                <div
                    className="statistics-chart-overlay"
                    onClick={() => setActiveChart(null)}
                >
                    <section
                        className="statistics-chart-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="statistics-chart-modal-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="statistics-chart-modal-header">
                            <div>
                                <span className="statistics-modal-eyebrow">
                                    CIVICLENS / CAMPUS DATA
                                </span>

                                <h2 id="statistics-chart-modal-title">
                                    {activeChart === "status" && "Issue status."}
                                    {activeChart === "categories" && "Issue categories."}
                                    {activeChart === "severity" && "Issue severity."}
                                </h2>

                                <p>
                                    {activeChart === "status" &&
                                        "A breakdown of where reported campus issues currently stand."}

                                    {activeChart === "categories" &&
                                        "A breakdown of reports across different campus issue categories."}

                                    {activeChart === "severity" &&
                                        "A comparison of reported issues by their severity."}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="statistics-modal-close"
                                onClick={() => setActiveChart(null)}
                                aria-label="Close chart"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="statistics-chart-modal-content">
                            {activeChart === "status" && (
                                <StatisticsChart
                                    title="Reports by status"
                                    subtitle="Live number of reports in each status"
                                    items={statusChartData}
                                    animated={areBarsAnimated}
                                    chartType="status"
                                />
                            )}

                            {activeChart === "categories" && (
                                <StatisticsChart
                                    title="Reports by category"
                                    subtitle="Live number of reports in each category"
                                    items={categoryCounts}
                                    animated={areBarsAnimated}
                                    chartType="categories"
                                />
                            )}

                            {activeChart === "severity" && (
                                <StatisticsChart
                                    title="Reports by severity"
                                    subtitle="Live number of reports at each severity level"
                                    items={severityCounts}
                                    animated={areBarsAnimated}
                                    chartType="severity"
                                />
                            )}
                        </div>

                        <div className="statistics-modal-footer">
                            <span>
                                <span className="statistics-live-dot"></span>
                                LIVE DATA
                            </span>

                            <span>
                                {totalIssues} total reports
                            </span>
                        </div>
                    </section>
                </div>
            )}

            {/* CAMPUS PULSE CAROUSEL */}

            <section
                className="campus-pulse"
                aria-labelledby="pulse-title"
            >
                <div className="pulse-heading">
                    <p className="eyebrow">
                        CAMPUS PULSE / THE JOURNEY
                    </p>

                    <h2 id="pulse-title">
                        Every report moves
                        <span> campus forward.</span>
                    </h2>

                    <p>
                        From the first observation to a visible
                        resolution. Small actions create meaningful
                        change across campus.
                    </p>
                </div>

                <div className="pulse-carousel-header">
                    <span className="pulse-carousel-caption">
                        EXPLORE THE JOURNEY
                    </span>
                </div>

                <div className="pulse-carousel-shell">
                    <button
                        type="button"
                        className="pulse-arrow pulse-arrow-left"
                        onClick={() => scrollCarousel(-1)}
                        aria-label="Previous cards"
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <div
                        className="pulse-carousel"
                        ref={carouselRef}
                        role="region"
                        aria-label="CivicLens campus journey cards"
                        onMouseEnter={() => {
                            isCarouselHovered.current = true;
                        }}
                        onMouseLeave={() => {
                            isCarouselHovered.current = false;
                        }}
                    >
                        <div className="pulse-marquee-track">
                            {renderJourneyCards()}
                            {renderJourneyCards(true)}
                        </div>
                    </div>

                    <button
                        type="button"
                        className="pulse-arrow pulse-arrow-right"
                        onClick={() => scrollCarousel(1)}
                        aria-label="Next cards"
                    >
                        <ArrowRight size={20} />
                    </button>
                </div>
            </section>
        </main>
    );
}

export default Home;
