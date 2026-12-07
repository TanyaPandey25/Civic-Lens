
import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
    ArrowLeft,
    MapPin,
    Trash2,
    RefreshCw,
    Image as ImageIcon
} from "lucide-react";

import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const SERVER_URL = API.replace(/\/api\/?$/, "");

function IssueDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAdmin, token } = useAuth();

    const [issue, setIssue] = useState(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("success");
    const [updating, setUpdating] = useState(false);
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
    const [hasOverflow, setHasOverflow] = useState(false);

    const headingRef = useRef(null);

    const fetchIssue = async () => {
        try {
            setLoading(true);
            setMessage("");

            const response = await axios.get(`${API}/issues/${id}`);

            setIssue(response.data.issue);
            setIsDescriptionExpanded(false);
            setHasOverflow(false);

        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                "Unable to load this issue."
            );
            setMessageType("error");

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchIssue();
    }, [id]);

    // Detect whether the description exceeds two lines
    useEffect(() => {
        const checkOverflow = () => {
            const heading = headingRef.current;

            if (!heading || isDescriptionExpanded) return;

            setHasOverflow(
                heading.scrollHeight > heading.clientHeight + 1
            );
        };

        checkOverflow();

        window.addEventListener("resize", checkOverflow);

        return () => {
            window.removeEventListener("resize", checkOverflow);
        };
    }, [issue, isDescriptionExpanded]);

    const updateStatus = async (event) => {
        const status = event.target.value;

        if (!token) {
            setMessageType("error");
            setMessage("Your session has expired. Please log in again.");
            return;
        }

        try {
            setUpdating(true);
            setMessage("");

            const response = await axios.patch(
                `${API}/issues/${id}`,
                { status },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setIssue(response.data.issue);
            setMessage("The issue status has been updated.");
            setMessageType("success");

        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                "Failed to update issue."
            );
            setMessageType("error");

        } finally {
            setUpdating(false);
        }
    };

    const deleteIssue = async () => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this issue?"
        );

        if (!confirmed) return;

        try {
            await axios.delete(`${API}/issues/${id}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            navigate("/issues");

        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                "Failed to delete issue."
            );
            setMessageType("error");
        }
    };

    if (loading) {
        return (
            <main className="details-page">
                <div className="loading-message">
                    <RefreshCw size={20} />
                    <p>Loading issue details...</p>
                </div>
            </main>
        );
    }

    if (!issue) {
        return (
            <main className="details-page">
                <div className="directory-empty">
                    <h2>Issue not found.</h2>

                    <p>
                        This report may have been removed
                        or is no longer available.
                    </p>

                    <button
                        className="primary-button"
                        onClick={() => navigate("/issues")}
                    >
                        <ArrowLeft size={15} />
                        Back to issues
                    </button>
                </div>
            </main>
        );
    }

    const fullDescription = issue.description || issue.title || "";

    return (
        <main className="details-page">
            <div className="details-container">

                <button
                    className="back-link"
                    onClick={() => navigate("/issues")}
                >
                    <ArrowLeft size={15} />
                    All campus issues
                </button>

                <div className="details-intro">
                    <p className="eyebrow">
                        CAMPUS ISSUE RECORD
                    </p>

                    <div className="details-status">
                        <StatusBadge status={issue.status} />

                        <span className="category">
                            {issue.category}
                        </span>
                    </div>

                    <h1
                        ref={headingRef}
                        style={{
                            display: isDescriptionExpanded
                                ? "block"
                                : "-webkit-box",
                            WebkitBoxOrient: "vertical",
                            WebkitLineClamp: isDescriptionExpanded
                                ? "unset"
                                : 2,
                            overflow: isDescriptionExpanded
                                ? "visible"
                                : "hidden"
                        }}
                    >
                        {fullDescription}
                    </h1>

                    {hasOverflow && (
                        <button
                            type="button"
                            onClick={() =>
                                setIsDescriptionExpanded(
                                    !isDescriptionExpanded
                                )
                            }
                            style={{
                                background: "transparent",
                                border: "none",
                                padding: "8px 0",
                                color: "#FFFFFF",
                                font: "inherit",
                                fontWeight: 600,
                                cursor: "pointer",
                                textDecoration: "underline"
                            }}
                        >
                            {isDescriptionExpanded
                                ? "Read less"
                                : "Read more"}
                        </button>
                    )}

                    <p className="details-location">
                        <MapPin size={15} />
                        {issue.location}
                    </p>
                </div>

                <div className="details-grid">
                    <div>
                        <span>Category</span>
                        <strong>{issue.category}</strong>
                    </div>

                    <div>
                        <span>Severity</span>
                        <strong>{issue.severity}</strong>
                    </div>

                    <div>
                        <span>Status</span>
                        <strong>{issue.status}</strong>
                    </div>

                    <div>
                        <span>Reported on</span>
                        <strong>
                            {issue.createdAt
                                ? new Date(issue.createdAt)
                                    .toLocaleDateString("en-IN")
                                : "N/A"}
                        </strong>
                    </div>
                </div>

                {issue.imageUrl && (
                    <section className="issue-image-section">
                        <h2>
                            <ImageIcon size={17} />
                            Attached photograph
                        </h2>

                        <img
                            src={`${SERVER_URL}${issue.imageUrl}`}
                            alt="Photograph of the reported campus issue"
                            className="issue-detail-image"
                        />
                    </section>
                )}

                {isAdmin && (
                    <section className="status-update-section">
                        <div>
                            <p className="eyebrow">
                                MANAGEMENT
                            </p>

                            <h2>Update issue status</h2>

                            <p>
                                Record the latest progress
                                on this campus concern.
                            </p>
                        </div>

                        <label htmlFor="issue-status">
                            Current status
                        </label>

                        <select
                            id="issue-status"
                            value={issue.status}
                            onChange={updateStatus}
                            disabled={updating}
                        >
                            <option value="Reported">
                                Reported
                            </option>

                            <option value="Under Investigation">
                                Under Investigation
                            </option>

                            <option value="Action Taken">
                                Action Taken
                            </option>

                            <option value="Resolved">
                                Resolved
                            </option>
                        </select>

                        {updating && (
                            <p className="form-hint">
                                Updating status...
                            </p>
                        )}
                    </section>
                )}

                {message && (
                    <p
                        className={
                            messageType === "error"
                                ? "error-message"
                                : "success-message"
                        }
                        role="status"
                    >
                        {message}
                    </p>
                )}

                {isAdmin && (
                    <div className="issue-actions">
                        <button
                            className="secondary-button"
                            onClick={() => navigate("/issues")}
                        >
                            <ArrowLeft size={14} />
                            Back to issues
                        </button>

                        <button
                            className="delete-button"
                            onClick={deleteIssue}
                        >
                            <Trash2 size={14} />
                            Delete issue
                        </button>
                    </div>
                )}

            </div>
        </main>
    );
}

export default IssueDetails;
