
import { Link } from "react-router-dom";
import { MapPin, ArrowUpRight, Users } from "lucide-react";
import StatusBadge from "./StatusBadge";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const SERVER_URL = API.replace(/\/api\/?$/, "");

function IssueCard({ issue }) {
    const images = issue.imageUrls?.length
        ? issue.imageUrls
        : issue.imageUrl
            ? [issue.imageUrl]
            : [];

    return (
        <Link
            to={`/issues/${issue.id}`}
            className="issue-card"
            aria-label={`View details for ${issue.title}`}
        >
            <div className="issue-card-top">
                <span className="category">
                    {issue.category}
                </span>

                <StatusBadge status={issue.status} />
            </div>

            <h3>{issue.title}</h3>

            <p className="location">
                <MapPin size={13} />
                {issue.location}
            </p>

            <p>
                Severity: <strong>{issue.severity}</strong>
            </p>

            {images.length > 0 && (
                <div
                    className="issue-card-images"
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                        gap: "8px",
                        marginTop: "14px",
                        marginBottom: "14px"
                    }}
                >
                    {images.map((image, index) => (
                        <img
                            key={`${image}-${index}`}
                            src={`${SERVER_URL}${image}`}
                            alt={`Issue photograph ${index + 1}`}
                            loading="lazy"
                            style={{
                                display: "block",
                                width: "100%",
                                height: "125px",
                                objectFit: "cover",
                                borderRadius: "6px"
                            }}
                        />
                    ))}
                </div>
            )}

            <div className="issue-card-bottom">
                <span className="view-details-btn">
                    <Users size={13} />
                    {issue.reportCount || 1} student report(s)
                </span>

                <ArrowUpRight
                    size={17}
                    color="var(--teal)"
                />
            </div>
        </Link>
    );
}

export default IssueCard;
