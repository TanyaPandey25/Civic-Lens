import { Link } from "react-router-dom";
import { ArrowRight, ClipboardList, RefreshCw } from "lucide-react";

import IssueCard from "../components/IssueCard";
import { usePolledData } from "../hooks/usePolledData";

// Cards for a group of issues, with what the student wrote when their report
// was merged into somebody else's
function IssueGroup({ title, issues }) {
    if (issues.length === 0) return null;

    return (
        <section className="my-reports-group">
            <h2>
                {title}
                <span>{issues.length}</span>
            </h2>

            <div className="issues-grid">
                {issues.map((issue, index) => {
                    const ownWords = issue.ownDescriptions.find(
                        text => text !== issue.description
                    );

                    return (
                        <div className="my-report" key={issue.id}>
                            <IssueCard issue={issue} order={index} />

                            {ownWords && (
                                <p>
                                    You wrote: <q>{ownWords}</q>
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

function MyReports() {
    const { data, hasFailed } = usePolledData("/my-reports");

    const issues = data?.reports || [];
    const open = issues.filter(issue => issue.status !== "Resolved");
    const reported = open.filter(issue => issue.ownDescriptions.length > 0);
    const supported = open.filter(issue => issue.ownDescriptions.length === 0);
    const resolved = issues.filter(issue => issue.status === "Resolved");

    const renderContent = () => {
        if (!data) {
            return hasFailed ? (
                <div className="directory-empty">
                    <ClipboardList size={28} />
                    <h2>Couldn't load your reports.</h2>
                    <p>
                        We'll keep trying. If this doesn't go away, log out
                        and log in again.
                    </p>
                </div>
            ) : (
                <div className="loading-message">
                    <RefreshCw size={19} className="loading-icon" />
                    <p>Loading your reports...</p>
                </div>
            );
        }

        if (issues.length === 0) {
            return (
                <div className="directory-empty">
                    <ClipboardList size={32} />
                    <h2>You haven't reported anything yet.</h2>
                    <p>
                        Your reports, and the problems you said you have too,
                        will be listed here.
                    </p>
                    <Link to="/report" className="primary-button">
                        Report an issue
                        <ArrowRight size={15} />
                    </Link>
                </div>
            );
        }

        return (
            <>
                <IssueGroup title="Still open" issues={reported} />
                <IssueGroup title="You have this problem too" issues={supported} />
                <IssueGroup title="Resolved" issues={resolved} />
            </>
        );
    };

    return (
        <main className="issues-page">
            <div className="page-heading">
                <p className="eyebrow">MY REPORTS</p>
                <h1>What happened to your reports?</h1>
                <p>
                    Everything you have reported and how far it has got. This
                    page updates by itself.
                </p>
            </div>

            {renderContent()}
        </main>
    );
}

export default MyReports;
