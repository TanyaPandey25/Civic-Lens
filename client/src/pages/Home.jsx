import {
    Suspense,
    lazy,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";
import { ClipboardList } from "lucide-react";

import AboutSection from "../components/home/AboutSection";
import HowItWorksSection from "../components/home/HowItWorksSection";
import IssueFeedSection from "../components/home/IssueFeedSection";
import AnalyticsSection from "../components/home/AnalyticsSection";
import { useIssues } from "../hooks/useIssues";

// The 3D scenes need a lot of code, so only this page loads it, after the
// text is on screen. They are decoration: if they fail to load, the page
// simply goes without them.
const loadScene = (load) =>
    lazy(() => load().catch(() => ({ default: () => null })));

const HeroLedge = loadScene(() => import("../components/home/HeroLedge"));
const HeroTrees = loadScene(() => import("../components/home/HeroTrees"));

const STATUSES = [
    "Reported",
    "Under Investigation",
    "Action Taken",
    "Resolved"
];

const SEVERITIES = ["Low", "Medium", "High"];

// Number of issues shown in each home page carousel
const FEED_SIZE = 12;

const HERO_WORDS = [
    "known",
    "brief",
    "rare",
    "fade",
    "vanish",
    "history"
];

const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);

// Emergencies first, then most severe, most reported and newest
const byUrgency = (a, b) =>
    Number(Boolean(b.isEmergency)) - Number(Boolean(a.isEmergency)) ||
    SEVERITIES.indexOf(b.severity) - SEVERITIES.indexOf(a.severity) ||
    (b.reportCount || 1) - (a.reportCount || 1) ||
    byNewest(a, b);

function Home() {
    const { issues, status } = useIssues();
    const isReady = status === "ready";
    // Every student report counts, including the ones merged into one issue
    const count = isReady
        ? issues.reduce((sum, issue) => sum + (issue.reportCount || 1), 0)
        : null;

    const [displayCount, setDisplayCount] = useState(0);

    // Hero typewriter state
    const [heroWord, setHeroWord] = useState("");
    const [heroWordIndex, setHeroWordIndex] = useState(0);
    const [isDeletingHeroWord, setIsDeletingHeroWord] = useState(false);

    const displayedCountRef = useRef(0);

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

    // Everything the sections need, derived from the live issues
    const { stats, charts, urgentIssues, latestIssues } = useMemo(() => {
        const countBy = (field, value) =>
            issues.filter(issue => issue[field] === value).length;

        const distinct = (field) =>
            new Set(issues.map(issue => issue[field]).filter(Boolean)).size;

        const statusData = STATUSES.map(label => ({
            label,
            value: countBy("status", label)
        }));

        const [reported, investigating, actionTaken, resolved] =
            statusData.map(item => item.value);

        const categoryCounts = issues.reduce((result, issue) => {
            const category = issue.category?.trim() || "Uncategorized";
            result[category] = (result[category] || 0) + 1;
            return result;
        }, {});

        return {
            stats: {
                total: issues.length,
                locations: distinct("location"),
                categories: distinct("category"),
                needingAttention: reported + investigating,
                inProgress: investigating + actionTaken,
                resolved
            },
            charts: {
                status: statusData,
                categories: Object.entries(categoryCounts)
                    .map(([label, value]) => ({ label, value }))
                    .sort((a, b) => b.value - a.value),
                severity: SEVERITIES.map(label => ({
                    label,
                    value: countBy("severity", label)
                }))
            },
            urgentIssues: issues
                .filter(issue => issue.status !== "Resolved")
                .sort(byUrgency)
                .slice(0, FEED_SIZE),
            latestIssues: [...issues].sort(byNewest).slice(0, FEED_SIZE)
        };
    }, [issues]);

    return (
        <main className="home-page">
            {/* HERO */}

            <section className="hero">
                <Suspense fallback={null}>
                    <HeroTrees />
                </Suspense>

                <div className="hero-content">
                    <h1>
                        Make campus
                        {" "}
                        <br className="hero-line-break" />
                        problems
                        {" "}
                        <br className="hero-word-break" />
                        <span className="hero-rotating-word">
                            {heroWord}
                        </span>
                        <span className="hero-heading-period">.</span>
                    </h1>

                    <p className="hero-text">
                        Every campus has a tap that has dripped since
                        last semester and a fan nobody dares sit under.
                        Put yours on CivicLens, then follow it all the
                        way from the first photo to the final fix.
                    </p>

                    {/* LIVE REPORT COUNTER */}

                    <div className="report-counter">
                        <div className="counter-icon">
                            <ClipboardList
                                size={52}
                                strokeWidth={2}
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
                    </div>
                </div>
            </section>

            <Suspense fallback={null}>
                <HeroLedge />
            </Suspense>

            <AboutSection stats={stats} />

            <HowItWorksSection />

            <IssueFeedSection
                id="live-snapshot"
                eyebrow="LIVE DATA SNAPSHOT"
                title="What needs attention"
                titleAccent="right now."
                description="Open issues across campus."
                emptyMessage="No open issues right now."
                issues={urgentIssues}
                status={status}
                variant="snapshot"
            />

            <IssueFeedSection
                id="daily-news"
                className="home-section-raised"
                eyebrow="DAILY NEWS"
                title="The latest"
                titleAccent="from campus."
                description="Today's reports, on their way to becoming tomorrow's repairs."
                emptyMessage="Nothing has been reported yet."
                issues={latestIssues}
                status={status}
                variant="news"
            />

            <AnalyticsSection
                stats={stats}
                charts={charts}
                isReady={isReady}
            />
        </main>
    );
}

export default Home;
