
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

    const cardHeading = issue.description || issue.title;

    return (
        <Link
            to={`/issues/${issue.id}`}
            className="issue-card"
            aria-label={`View details for ${cardHeading}`}
            style={{
                display: "flex",
                flexDirection: "column",
                height: "100%"
            }}
        >
            <div className="issue-card-top">
                <span className="category">
                    {issue.category}
                </span>

                <StatusBadge status={issue.status} />
            </div>

            <h3
                style={{
                    display: "-webkit-box",
                    WebkitBoxOrient: "vertical",
                    WebkitLineClamp: 2,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    lineHeight: "1.4",
                    minHeight: "2.8em",
                    maxHeight: "2.8em",
                    overflowWrap: "normal"
                }}
            >
                {cardHeading}
            </h3>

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
                        gridTemplateColumns: images.length === 1
                            ? "110px"
                            : `repeat(${Math.min(images.length, 4)}, minmax(0, 1fr))`,
                        gap: "8px",
                        marginTop: "12px",
                        marginBottom: "12px",
                        height: "72px",
                        overflow: "hidden"
                    }}
                >
                    {images.slice(0, 4).map((image, index) => (
                        <img
                            key={`${image}-${index}`}
                            src={`${SERVER_URL}${image}`}
                            alt={`Issue photograph ${index + 1}`}
                            loading="lazy"
                            style={{
                                display: "block",
                                width: "100%",
                                height: "72px",
                                objectFit: "cover",
                                borderRadius: "6px"
                            }}
                        />
                    ))}
                </div>
            )}

            <div
                className="issue-card-bottom"
                style={{
                    marginTop: "auto",
                    paddingTop: "14px"
                }}
            >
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
