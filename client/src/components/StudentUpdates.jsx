import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, X } from "lucide-react";

import StatusBadge from "./StatusBadge";
import { useDismiss } from "../hooks/useDismiss";
import { usePolledData } from "../hooks/usePolledData";
import { formatRelativeDay } from "../utils/formatRelativeDay";

const formatTime = (value) => {
    const date = new Date(value);

    return `${formatRelativeDay(date)}, ${date.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit"
    })}`;
};

// Bell in the header that tells students when their issues change status
function StudentUpdates() {
    const { data, markSeen } = usePolledData("/my-updates");

    const [isOpen, setIsOpen] = useState(false);
    // Updates that arrived up to this moment have been read
    const [readUntil, setReadUntil] = useState(0);
    const containerRef = useRef(null);

    const updates = data?.updates || [];
    const isUnread = (update) =>
        update.isNew && new Date(update.changedAt).getTime() > readUntil;
    const unreadCount = updates.filter(isUnread).length;

    const newest = updates[0] ? new Date(updates[0].changedAt).getTime() : 0;

    const close = useCallback(() => {
        setIsOpen(false);
        setReadUntil(newest);
        markSeen();
    }, [markSeen, newest]);

    useDismiss(isOpen, containerRef, close);

    return (
        <div className="notification-center" ref={containerRef}>
            <button
                type="button"
                className={`theme-toggle notification-bell ${
                    unreadCount > 0 ? "has-new" : ""
                }`}
                onClick={() => (isOpen ? close() : setIsOpen(true))}
                aria-expanded={isOpen}
                aria-label={`Updates on your reports, ${unreadCount} new`}
            >
                <Bell size={18} />

                {unreadCount > 0 && (
                    <span className="notification-badge">{unreadCount}</span>
                )}
            </button>

            {isOpen && (
                <div
                    className="notification-panel"
                    role="region"
                    aria-label="Updates on your reports"
                >
                    <header>
                        <h2>Updates on your reports</h2>

                        <button
                            type="button"
                            onClick={close}
                            aria-label="Close updates"
                        >
                            <X size={18} />
                        </button>
                    </header>

                    <section>
                        {updates.length === 0 && (
                            <p className="notification-empty">
                                Nothing yet. You will hear here when the
                                status of your reports changes.
                            </p>
                        )}

                        <ul>
                            {updates.map((update, index) => (
                                <li
                                    key={update.id}
                                    style={{ "--order": Math.min(index, 10) }}
                                >
                                    <Link
                                        to={`/issues/${update.id}`}
                                        onClick={close}
                                        className={
                                            isUnread(update) ? "is-new" : ""
                                        }
                                    >
                                        <StatusBadge status={update.status} />
                                        <strong>{update.description}</strong>
                                        <span className="notification-meta">
                                            {update.location}
                                            {" · "}
                                            {formatTime(update.changedAt)}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <Link
                        to="/my-reports"
                        className="notification-footer"
                        onClick={close}
                    >
                        See all my reports
                    </Link>
                </div>
            )}
        </div>
    );
}

export default StudentUpdates;
