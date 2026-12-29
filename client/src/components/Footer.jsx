
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowUpRight,
    ChevronDown,
    Mail,
    MapPin,
    Phone,
    X
} from "lucide-react";

import Logo from "./Logo";
import { InstagramIcon, LinkedInIcon } from "./SocialIcons";
import { useAuth } from "../context/AuthContext";
import { HOME_SECTIONS } from "../data/homeSections";
import { CONTACT } from "../data/contact";

const faqs = [
    {
        question: "What is CivicLens?",
        answer:
            "CivicLens is a campus issue reporting platform that helps students report problems around campus and follow their progress towards resolution."
    },
    {
        question: "How do I report a campus issue?",
        answer:
            "Log in using your BMSCE student account, open the Report Issue page, describe the problem, choose its location, add at least one photo, and submit your report."
    },
    {
        question: "Why was my photo questioned?",
        answer:
            "CivicLens checks whether a photo is blank, old, already used in another report, or shows something unrelated. The check can be wrong, so you can still submit the photo. Management will see that it needs checking."
    },
    {
        question: "Which languages can I write in?",
        answer:
            "English, or Hindi and Kannada typed in English letters, such as \"pankha kharab hai\" or \"fan kelsa madtilla\". You can mix them too."
    },
    {
        question: "What am I not allowed to post?",
        answer:
            "Swear words, insults, hate, threats, and nude, sexual or gory photos. Such reports have to be changed before they are posted. The Community Guidelines page at the bottom of the site has the full list."
    },
    {
        question: "Can I browse issues without logging in?",
        answer:
            "Yes. You can explore reported campus issues and view their details without logging in. You need a student account to submit a report."
    },
    {
        question: "How can I track my reported issues?",
        answer:
            "Open My Reports to see everything you have reported and how far it has got. The bell at the top tells you when the status of one of your reports changes."
    },
    {
        question: "What do the different issue statuses mean?",
        answer:
            "Reported means the issue has been submitted. Under Investigation means it is being reviewed. Action Taken means steps have been taken to address it. Resolved means the issue has been marked as resolved."
    },
    {
        question: "Why was my report added to another issue?",
        answer:
            "When several students report the same problem in the same place, CivicLens keeps them together as one issue and counts how many students reported it. The more students report a problem, the more severe it becomes."
    },
    {
        question: "What if someone has already reported my problem?",
        answer:
            "Search for it in Explore Issues, open it and press \"I have this problem too\". You are counted without writing a new report, and you will be told when its status changes."
    },
    {
        question: "What if something is dangerous?",
        answer:
            "Move to a safe place and tell campus staff or security in person first. Then report it and tick \"Someone could get hurt right now\", so administrators are alerted straight away."
    },
    {
        question: "Who can update an issue's status?",
        answer:
            "Administrators manage issue status updates to keep students informed about the progress of reported campus issues."
    }
];

function Footer() {
    const [isHelpOpen, setIsHelpOpen] = useState(false);
    const [activeFAQ, setActiveFAQ] = useState(null);

    const { isAuthenticated, isAdmin, isStudent } = useAuth();

    const closeHelp = () => {
        setIsHelpOpen(false);
        setActiveFAQ(null);
    };

    useEffect(() => {
        if (!isHelpOpen) return;

        const closeOnEscape = (event) => {
            if (event.key === "Escape") closeHelp();
        };

        document.addEventListener("keydown", closeOnEscape);

        return () =>
            document.removeEventListener("keydown", closeOnEscape);
    }, [isHelpOpen]);

    return (
        <>
            <footer className="footer">
                <div className="footer-columns">
                    <div className="footer-brand">
                        <Link to="/" className="footer-logo">
                            <Logo />
                        </Link>

                        <p>
                            A better campus starts with being heard.
                            Report a problem, see who else has noticed
                            it, and follow it until it is fixed.
                        </p>

                        <button
                            type="button"
                            className="footer-help-link"
                            onClick={() => setIsHelpOpen(true)}
                        >
                            Get Help
                            <ArrowUpRight size={15} />
                        </button>
                    </div>

                    <nav aria-label="Home page sections">
                        <h2>Discover</h2>

                        <ul>
                            {HOME_SECTIONS.map(({ id, label }) => (
                                <li key={id}>
                                    <Link to={`/#${id}`}>{label}</Link>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <nav aria-label="Reports and account">
                        <h2>Take part</h2>

                        <ul>
                            <li>
                                <Link to="/issues">Explore Issues</Link>
                            </li>

                            {!isAdmin && (
                                <li>
                                    <Link to="/report">Report an Issue</Link>
                                </li>
                            )}

                            {isStudent && (
                                <li>
                                    <Link to="/my-reports">My Reports</Link>
                                </li>
                            )}

                            <li>
                                <Link to="/guidelines">
                                    Community Guidelines
                                </Link>
                            </li>

                            {!isAuthenticated && (
                                <>
                                    <li>
                                        <Link to="/login">Login</Link>
                                    </li>
                                    <li>
                                        <Link to="/register">Register</Link>
                                    </li>
                                </>
                            )}
                        </ul>
                    </nav>

                    <address className="footer-contact">
                        <h2>Contact</h2>

                        <ul>
                            <li>
                                <MapPin size={17} />
                                <a
                                    href={CONTACT.mapUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    {CONTACT.college}
                                    <br />
                                    {CONTACT.address}
                                </a>
                            </li>
                            <li>
                                <Phone size={17} />
                                {CONTACT.phone}
                            </li>
                            <li>
                                <Mail size={17} />
                                {CONTACT.email}
                            </li>
                        </ul>

                        <div className="footer-social">
                            <a
                                href={CONTACT.linkedin}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="BMSCE on LinkedIn"
                                title="BMSCE on LinkedIn"
                            >
                                <LinkedInIcon />
                            </a>

                            <a
                                href={CONTACT.instagram}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="BMSCE on Instagram"
                                title="BMSCE on Instagram"
                            >
                                <InstagramIcon />
                            </a>
                        </div>
                    </address>
                </div>

                <div className="footer-bottom">
                    <p>
                        © {new Date().getFullYear()} CivicLens
                    </p>

                    <p>
                        In an emergency, tell campus staff or security in
                        person first.
                    </p>
                </div>
            </footer>

            {isHelpOpen && (
                <div
                    className="help-modal-overlay"
                    onClick={closeHelp}
                >
                    <section
                        className="help-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="help-modal-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="help-modal-header">
                            <div>
                                <span className="help-modal-eyebrow">
                                    CIVICLENS SUPPORT
                                </span>

                                <h2 id="help-modal-title">
                                    How can we help?
                                </h2>

                                <p>
                                    Find answers to common questions about
                                    using CivicLens.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="help-modal-close"
                                onClick={closeHelp}
                                aria-label="Close help"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="help-faq-list">
                            {faqs.map((faq, index) => (
                                <div
                                    className={`help-faq-item ${
                                        activeFAQ === index ? "active" : ""
                                    }`}
                                    key={index}
                                >
                                    <button
                                        type="button"
                                        className="help-faq-question"
                                        onClick={() =>
                                            setActiveFAQ(
                                                activeFAQ === index
                                                    ? null
                                                    : index
                                            )
                                        }
                                        aria-expanded={activeFAQ === index}
                                    >
                                        <span>{faq.question}</span>

                                        <ChevronDown
                                            size={18}
                                            className="help-faq-chevron"
                                        />
                                    </button>

                                    {activeFAQ === index && (
                                        <div className="help-faq-answer">
                                            <p>{faq.answer}</p>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            )}
        </>
    );
}

export default Footer;
