
import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
    ArrowLeft,
    MapPin,
    Trash2,
    RefreshCw,
    Siren,
    Split,
    TriangleAlert,
    Users,
    Image as ImageIcon
} from "lucide-react";

import CategoryTag from "../components/CategoryTag";
import StatusBadge from "../components/StatusBadge";
import StatusTimeline from "../components/StatusTimeline";
import SupportButton from "../components/SupportButton";
import { useAuth } from "../context/AuthContext";
import { API, resolveImageUrl } from "../config/api";
import { announceIssueChange } from "../hooks/usePolledData";

const CATEGORIES = [
    "Electrical",
    "IT & Equipment",
    "Furniture",
    "Water",
    "Sanitation",
    "Infrastructure",
    "Safety"
];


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
                heading.scrollHeight > heading.clientHeight * 1.25
            );
        };

        checkOverflow();

        window.addEventListener("resize", checkOverflow);

        return () => {
            window.removeEventListener("resize", checkOverflow);
        };
    }, [issue, isDescriptionExpanded]);

    const updateIssue = async (changes, successMessage) => {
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
                changes,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setIssue(response.data.issue);
            setMessage(successMessage);
            setMessageType("success");
            announceIssueChange();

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

    // Undo a merge that joined two different problems
    const separateReport = async (reportId) => {
        try {
            await axios.post(
                `${API}/issues/${reportId}/separate`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            await fetchIssue();
            setMessage("That report is now a separate issue.");
            setMessageType("success");

        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                "Failed to separate the report."
            );
            setMessageType("error");
        }
    };

    const deleteIssue = async () => {
        const relatedCount = issue.relatedReports?.length || 0;

        const confirmed = window.confirm(
            relatedCount > 0
                ? `Delete this issue and the ${relatedCount} report(s) merged into it?`
                : "Are you sure you want to delete this issue?"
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
    const categories = [issue.category, ...(issue.otherCategories || [])];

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

                        {categories.map(category => (
                            <CategoryTag key={category} category={category} />
                        ))}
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
                            className="read-more-button"
                            onClick={() =>
                                setIsDescriptionExpanded(
                                    !isDescriptionExpanded
                                )
                            }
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

                    <p className="details-location">
                        <Users size={15} />
                        {issue.reportCount === 1
                            ? "1 student has this problem"
                            : `${issue.reportCount} students have this problem`}
                    </p>
                </div>

                {issue.isEmergency && issue.status !== "Resolved" && (
                    <p className="emergency-banner" role="alert">
                        <Siren size={20} />
                        <span>
                            <strong>Emergency.</strong> {issue.severityReason}.
                            Keep away from the area until staff have
                            dealt with it.
                        </span>
                    </p>
                )}

                <StatusTimeline status={issue.status} />

                <SupportButton issue={issue} onChange={setIssue} />

                <div className="details-grid">
                    <div>
                        <span>Category</span>
                        <strong>{categories.join(", ")}</strong>
                    </div>

                    <div>
                        <span>Severity</span>
                        <strong>{issue.severity}</strong>
                        {issue.severityReason && (
                            <small className="severity-reason">
                                {issue.severityReason}
                            </small>
                        )}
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

                {issue.imageUrls?.length > 0 && (
                    <section className="issue-image-section">
                        <h2>
                            <ImageIcon size={17} />
                            {issue.imageUrls.length === 1
                                ? "Attached photograph"
                                : `Attached photographs (${issue.imageUrls.length})`}
                        </h2>

                        <div className="issue-detail-images">
                            {issue.imageUrls.map((image, index) => (
                                <img
                                    key={image}
                                    src={resolveImageUrl(image)}
                                    alt={`Photograph ${index + 1} of the reported campus issue`}
                                    className="issue-detail-image"
                                />
                            ))}
                        </div>

                        {isAdmin && issue.photoWarnings?.length > 0 && (
                            <div className="photo-check">
                                <TriangleAlert size={20} />

                                <div>
                                    <strong>Check these photos</strong>

                                    {issue.photoWarnings.map(
                                        ({ imageUrl, message: warning }) => (
                                            <p key={imageUrl}>
                                                Photo{" "}
                                                {issue.imageUrls.indexOf(imageUrl) + 1}:
                                                {" "}{warning}
                                            </p>
                                        )
                                    )}
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {issue.relatedReports?.length > 0 && (
                    <section className="related-reports">
                        <h2>
                            <Users size={18} />
                            Also reported as
                        </h2>

                        <p>
                            These reports describe the same problem, so they
                            are counted together.
                        </p>

                        <ul>
                            {issue.relatedReports.map(report => (
                                <li key={report.id}>
                                    <div>
                                        <q>{report.description}</q>
                                        <time dateTime={report.createdAt}>
                                            {new Date(report.createdAt)
                                                .toLocaleDateString("en-IN")}
                                        </time>
                                    </div>

                                    {isAdmin && (
                                        <button
                                            type="button"
                                            className="separate-button"
                                            onClick={() =>
                                                separateReport(report.id)
                                            }
                                        >
                                            <Split size={14} />
                                            Not the same issue
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {isAdmin && (
                    <section className="status-update-section">
                        <div>
                            <p className="eyebrow">
                                MANAGEMENT
                            </p>

                            <h2>Update this issue</h2>

                            <p>
                                Record the latest progress, or change the
                                category to send it to another department.
                            </p>
                        </div>

                        <label htmlFor="issue-status">
                            Current status
                        </label>

                        <select
                            id="issue-status"
                            value={issue.status}
                            onChange={event =>
                                updateIssue(
                                    { status: event.target.value },
                                    "The issue status has been updated."
                                )
                            }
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

                        <label htmlFor="issue-category">
                            Category
                        </label>

                        <select
                            id="issue-category"
                            value={issue.category}
                            onChange={event =>
                                updateIssue(
                                    { category: event.target.value },
                                    "The issue has been moved to the right category."
                                )
                            }
                            disabled={updating}
                        >
                            {!CATEGORIES.includes(issue.category) && (
                                <option value={issue.category}>
                                    {issue.category}
                                </option>
                            )}

                            {CATEGORIES.map(category => (
                                <option key={category} value={category}>
                                    {category}
                                </option>
                            ))}
                        </select>

                        {updating && (
                            <p className="form-hint">
                                Saving...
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
