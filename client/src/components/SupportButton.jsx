import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Hand } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { announceIssueChange, usePolledData } from "../hooks/usePolledData";

// "I have this problem too": counts a student without a whole new report
function SupportButton({ issue, onChange }) {
    const { isAuthenticated, isStudent } = useAuth();
    const { data, request } = usePolledData(isStudent ? "/my-reports" : null);

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    if (issue.status === "Resolved") return null;

    if (!isAuthenticated) {
        return (
            <p className="support-box">
                Do you have this problem too?
                <Link to="/login">Log in to add yourself</Link>
            </p>
        );
    }

    // Wait until we know whether this student is already counted
    if (!isStudent || !data) return null;

    const ownEntry = data.reports.find(report => report.id === issue.id);

    if (ownEntry?.ownDescriptions.length > 0) {
        return (
            <p className="support-box is-counted">
                <Check size={18} />
                You reported this. You will be told when its status changes.
            </p>
        );
    }

    const isSupporting = Boolean(ownEntry);

    const toggle = async () => {
        try {
            setSaving(true);
            setError("");

            const response = await request(
                isSupporting ? "delete" : "post",
                `/issues/${issue.id}/support`
            );

            onChange(response.data.issue);
            announceIssueChange();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Your answer could not be saved. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className={`support-box ${isSupporting ? "is-counted" : ""}`}>
            {isSupporting ? (
                <>
                    <Check size={18} />
                    <span>
                        You are counted. You will be told when the status
                        changes.
                    </span>
                    <button
                        type="button"
                        className="support-undo"
                        onClick={toggle}
                        disabled={saving}
                    >
                        Undo
                    </button>
                </>
            ) : (
                <>
                    <span>
                        No need to write a new report. The more students are
                        affected, the more serious it becomes.
                    </span>
                    <button
                        type="button"
                        className="primary-button"
                        onClick={toggle}
                        disabled={saving}
                    >
                        <Hand size={17} />
                        {saving ? "Saving..." : "I have this problem too"}
                    </button>
                </>
            )}

            {error && <p role="alert">{error}</p>}
        </div>
    );
}

export default SupportButton;
