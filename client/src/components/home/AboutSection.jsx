import { Megaphone, Eye, Route } from "lucide-react";

import Reveal from "../Reveal";
import JourneyCarousel from "./JourneyCarousel";

const FEATURES = [
    {
        icon: Megaphone,
        title: "One place to report",
        description:
            "A broken chair, a water leak, a sparking socket. Describe it once and CivicLens files it under the right category for you."
    },
    {
        icon: Eye,
        title: "Open for everyone to see",
        description:
            "Every report is visible to the whole campus, so you can check whether a problem is already known before raising it."
    },
    {
        icon: Route,
        title: "Followed until it is fixed",
        description:
            "Administrators update each issue as they work on it, from Reported through to Resolved."
    }
];

function AboutSection({ stats }) {
    return (
        <section
            id="about"
            className="home-section campus-pulse"
            aria-labelledby="about-title"
        >
            <Reveal className="pulse-heading about-heading">
                <p className="eyebrow">ABOUT CIVICLENS</p>

                <h2 id="about-title">
                    Campus problems,
                    <span> out in the open.</span>
                </h2>

                <p>
                    CivicLens is the issue reporting platform for BMSCE.
                    Students report what is broken, administrators act on
                    it, and everyone can see what happens next.
                </p>
            </Reveal>

            <div className="about-features">
                {FEATURES.map(({ icon: Icon, title, description }, index) => (
                    <Reveal
                        className="about-feature"
                        delay={index * 110}
                        key={title}
                    >
                        <Icon size={24} strokeWidth={1.6} />
                        <h3>{title}</h3>
                        <p>{description}</p>
                    </Reveal>
                ))}
            </div>

            <Reveal className="about-journey">
                <h3 className="about-journey-title">
                    Every report moves
                    <span> campus forward.</span>
                </h3>

                <JourneyCarousel stats={stats} />
            </Reveal>
        </section>
    );
}

export default AboutSection;
