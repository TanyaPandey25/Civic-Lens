import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Siren } from "lucide-react";

// Fills the screen with every emergency nobody has acted on yet
function EmergencyAlert({ issues, onStartWork, onDismiss, onViewIssue }) {
    const dialogRef = useRef(null);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const dialog = dialogRef.current;
        dialog.showModal();
        dialog.focus();

        return () => dialog.close();
    }, []);

    const handleStartWork = async (id) => {
        try {
            setBusyId(id);
            setError("");
            await onStartWork(id);
        } catch {
            setError("The status could not be changed. Please try again.");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            className="emergency-alert"
            tabIndex={-1}
            aria-labelledby="emergency-title"
            onCancel={event => {
                event.preventDefault();
                onDismiss();
            }}
        >
            <header>
                <span className="emergency-icon">
                    <Siren size={30} />
                </span>

                <div>
                    <h2 id="emergency-title">
                        {issues.length === 1
                            ? "Emergency on campus"
                            : `${issues.length} emergencies on campus`}
                    </h2>
                    <p>
                        Shown at every login until someone changes the status.
                    </p>
                </div>
            </header>

            <ul className="emergency-list">
                {issues.map(issue => (
                    <li key={issue.id}>
                        <strong>{issue.severityReason}</strong>
                        <p>{issue.description}</p>

                        <p className="emergency-place">
                            <MapPin size={15} />
                            {issue.location}
                            {" · "}
                            {issue.reportCount}
                            {issue.reportCount === 1 ? " report" : " reports"}
                        </p>

                        <div className="emergency-actions">
                            <button
                                type="button"
                                onClick={() => handleStartWork(issue.id)}
                                disabled={busyId !== null}
                            >
                                {busyId === issue.id
                                    ? "Saving..."
                                    : "Start investigating"}
                            </button>

                            <Link
                                to={`/issues/${issue.id}`}
                                onClick={onViewIssue}
                            >
                                View details
                            </Link>
                        </div>
                    </li>
                ))}
            </ul>

            {error && <p role="alert">{error}</p>}

            <button
                type="button"
                className="emergency-dismiss"
                onClick={onDismiss}
            >
                Close for now
            </button>
        </dialog>
    );
}

export default EmergencyAlert;
