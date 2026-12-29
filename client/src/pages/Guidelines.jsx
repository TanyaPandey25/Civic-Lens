import { Link } from "react-router-dom";
import { ArrowRight, Check, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { GUIDELINES } from "../data/guidelines";

function Guidelines() {
    const { isAdmin } = useAuth();

    return (
        <main className="details-page guidelines-page">
            <div className="page-heading">
                <p className="eyebrow">COMMUNITY GUIDELINES</p>
                <h1>Keep it kind, keep it useful.</h1>
                <p>
                    Everyone on campus can read what is posted here.
                </p>
            </div>

            <div className="guidelines-lists">
                {GUIDELINES.map(({ title, isAllowed, items }) => (
                    <section
                        key={title}
                        className={isAllowed ? "is-allowed" : ""}
                    >
                        <h2>{title}</h2>

                        <ul>
                            {items.map(item => (
                                <li key={item}>
                                    {isAllowed
                                        ? <Check size={18} />
                                        : <X size={18} />}
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>

            <section className="guidelines-more">
                <h2>What happens if a report breaks them</h2>
                <p>
                    CivicLens checks words and photos before a report is
                    posted. If something is not allowed, you are asked to
                    change it first. In an emergency the report still goes
                    through at once, with the offensive words hidden and the
                    photo left out. Administrators can delete anything that
                    slips past.
                </p>

                <h2>Reporting harassment or ragging</h2>
                <p>
                    You can always report it here. Say what
                    happened and where. You don't need to repeat the abusive
                    words, just say that they were used. If you are in danger,
                    go to campus staff or security first.
                </p>
            </section>

            {!isAdmin && (
                <Link to="/report" className="primary-button">
                    Report an issue
                    <ArrowRight size={15} />
                </Link>
            )}
        </main>
    );
}

export default Guidelines;
