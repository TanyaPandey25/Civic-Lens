import { Link } from "react-router-dom";
import {
    UserRoundPlus,
    LogIn,
    Camera,
    Activity,
    ArrowRight
} from "lucide-react";

import Reveal from "../Reveal";
import { useAuth } from "../../context/AuthContext";

const STEPS = [
    {
        icon: UserRoundPlus,
        title: "Create your account",
        description:
            "Register with your name, your @bmsce.ac.in email and a password of at least 8 characters."
    },
    {
        icon: LogIn,
        title: "Log in",
        description:
            "Registering signs you in straight away. Next time, log in with the same email and password."
    },
    {
        icon: Camera,
        title: "Report the issue",
        description:
            "Open Report, describe the problem, say where it is, and add 1 to 4 photos."
    },
    {
        icon: Activity,
        title: "Follow its progress",
        description:
            "Open My Reports to see how far it has got. The bell tells you when the status changes."
    }
];

function HowItWorksSection() {
    const { isAuthenticated, isAdmin } = useAuth();

    return (
        <section
            id="how-it-works"
            className="home-section home-section-raised"
            aria-labelledby="how-title"
        >
            <Reveal className="pulse-heading">
                <p className="eyebrow">HOW IT WORKS</p>

                <h2 id="how-title">
                    From sign-up to solved,
                    <span> in four steps.</span>
                </h2>
            </Reveal>

            <Reveal className="how-steps-wrap">
                <ol className="how-steps">
                    {STEPS.map(({ icon: Icon, title, description }, index) => (
                        <li
                            className="how-step"
                            style={{ "--step": index }}
                            key={title}
                        >
                            <div className="how-step-marker">
                                <Icon size={24} strokeWidth={1.7} />
                                <span>{index + 1}</span>
                            </div>

                            <h3>{title}</h3>
                            <p>{description}</p>
                        </li>
                    ))}
                </ol>
            </Reveal>

            <Reveal className="how-actions" delay={150}>
                {!isAuthenticated && (
                    <>
                        <Link to="/register" className="primary-button">
                            Create an account
                            <ArrowRight size={15} />
                        </Link>

                        <Link to="/login" className="secondary-button">
                            Log in
                        </Link>
                    </>
                )}

                {isAuthenticated && !isAdmin && (
                    <Link to="/report" className="primary-button">
                        Report an issue
                        <ArrowRight size={15} />
                    </Link>
                )}

                <Link
                    to="/issues"
                    className={isAdmin ? "primary-button" : "how-browse-link"}
                >
                    {isAuthenticated
                        ? "Explore issues"
                        : "Browse issues without an account"
                    }
                </Link>
            </Reveal>
        </section>
    );
}

export default HowItWorksSection;
