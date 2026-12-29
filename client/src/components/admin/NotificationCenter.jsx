import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, X } from "lucide-react";

import EmergencyAlert from "./EmergencyAlert";
import { useDismiss } from "../../hooks/useDismiss";
import { useNotifications } from "../../hooks/useNotifications";

const DISMISSED_KEY = "civiclens-dismissed-emergencies";
const ANNOUNCED_KEY = "civiclens-announced-login";

const readDismissed = () => {
    try {
        return JSON.parse(sessionStorage.getItem(DISMISSED_KEY)) || [];
    } catch {
        return [];
    }
};

function NotificationList({ title, issues, emptyMessage, onSelect }) {
    return (
        <section>
            <h3>
                {title}
                <span>{issues.length}</span>
            </h3>

            {issues.length === 0 && (
                <p className="notification-empty">{emptyMessage}</p>
            )}

            <ul>
                {issues.map((issue, index) => (
                    <li
                        key={issue.id}
                        style={{ "--order": Math.min(index, 10) }}
                    >
                        <Link
                            to={`/issues/${issue.id}`}
                            onClick={onSelect}
                            className={issue.isNew ? "is-new" : ""}
                        >
                            <span
                                className={`notification-level level-${
                                    issue.isEmergency
                                        ? "emergency"
                                        : issue.severity.toLowerCase()
                                }`}
                            >
                                {issue.isEmergency ? "Emergency" : issue.severity}
                            </span>

                            <strong>{issue.description}</strong>

                            <span className="notification-meta">
                                {issue.category} · {issue.location}
                                {issue.reportCount > 1 &&
                                    ` · ${issue.reportCount} students`}
                                {issue.hasPhotoWarning && " · Check the photo"}
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

// Bell in the header, its panel, and the emergency alert. Management only.
function NotificationCenter() {
    const { notifications, markSeen, startWork } = useNotifications();

    const [dismissed, setDismissed] = useState(readDismissed);
    const [isOpen, setIsOpen] = useState(false);
    const [hasBeenSeen, setHasBeenSeen] = useState(false);

    const containerRef = useRef(null);

    const isLoaded = notifications !== null;
    const own = notifications?.own || [];
    const others = notifications?.others || [];
    const department = notifications?.department;
    const newCount = [...own, ...others].filter(issue => issue.isNew).length;

    const emergencies = (notifications?.emergencies || []).filter(
        issue => !dismissed.includes(issue.id)
    );

    // Open the panel by itself once after every login
    useEffect(() => {
        if (!isLoaded) return;

        const token = localStorage.getItem("civiclens-token");

        if (sessionStorage.getItem(ANNOUNCED_KEY) === token) return;

        const timeout = setTimeout(() => {
            sessionStorage.setItem(ANNOUNCED_KEY, token);
            setIsOpen(true);
        }, 400);

        return () => clearTimeout(timeout);
    }, [isLoaded]);

    const close = useCallback(() => {
        setIsOpen(false);
        setHasBeenSeen(true);
        markSeen();
    }, [markSeen]);

    useDismiss(isOpen, containerRef, close);

    const dismissEmergencies = () => {
        const ids = [...dismissed, ...emergencies.map(issue => issue.id)];

        sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(ids));
        setDismissed(ids);
    };

    return (
        <div className="notification-center" ref={containerRef}>
            <button
                type="button"
                className={`theme-toggle notification-bell ${
                    newCount > 0 && !hasBeenSeen ? "has-new" : ""
                }`}
                onClick={() => (isOpen ? close() : setIsOpen(true))}
                aria-expanded={isOpen}
                aria-label={`Notifications, ${own.length + others.length} issues waiting`}
            >
                <Bell size={18} />

                {own.length > 0 && (
                    <span className="notification-badge">
                        {own.length > 99 ? "99+" : own.length}
                    </span>
                )}
            </button>

            {isOpen && (
                <div
                    className="notification-panel"
                    role="region"
                    aria-label="Notifications"
                >
                    <header>
                        <h2>Waiting for action</h2>

                        <button
                            type="button"
                            onClick={close}
                            aria-label="Close notifications"
                        >
                            <X size={18} />
                        </button>
                    </header>

                    <div className="notification-list">
                        <NotificationList
                            title={department ? department.name : "All departments"}
                            issues={own}
                            emptyMessage="Nothing is waiting for you."
                            onSelect={close}
                        />

                        {department && (
                            <NotificationList
                                title="Other departments"
                                issues={others}
                                emptyMessage="Nothing is waiting elsewhere."
                                onSelect={close}
                            />
                        )}
                    </div>
                </div>
            )}

            {emergencies.length > 0 && (
                <EmergencyAlert
                    issues={emergencies}
                    onStartWork={startWork}
                    onDismiss={dismissEmergencies}
                    onViewIssue={() => {
                        dismissEmergencies();
                        close();
                    }}
                />
            )}
        </div>
    );
}

export default NotificationCenter;
