import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";

import { resolveImageUrl } from "../../config/api";
import { formatRelativeDay } from "../../utils/formatRelativeDay";

const CATEGORY_IMAGES = {
    "Electrical": "/images/journey-maintenance.jpg",
    "Maintenance": "/images/journey-maintenance.jpg",
    "Water": "/images/journey-maintenance.jpg",
    "IT & Equipment": "/images/journey-library.jpg",
    "Furniture": "/images/journey-classroom.jpg",
    "Infrastructure": "/images/journey-campus.jpg"
};

const GENERAL_IMAGES = [
    "/images/journey-classroom.jpg",
    "/images/journey-campus.jpg",
    "/images/journey-library.jpg",
    "/images/journey-students.jpg"
];

// Picture card linking to an issue.
// variant "snapshot" leads with severity, "news" leads with the report date.
function IssueStoryCard({ issue, index, variant, isDuplicate }) {
    const [photoFailed, setPhotoFailed] = useState(false);

    const photo = issue.imageUrls?.[0] || issue.imageUrl;
    const hasPhoto = Boolean(photo) && !photoFailed;

    const image = hasPhoto
        ? resolveImageUrl(photo)
        : CATEGORY_IMAGES[issue.category] ||
            GENERAL_IMAGES[index % GENERAL_IMAGES.length];

    const reportedOn = new Date(issue.createdAt);
    const reportCount = issue.reportCount || 1;

    return (
        <Link
            to={`/issues/${issue.id}`}
            className="story-card"
            tabIndex={isDuplicate ? -1 : undefined}
        >
            <img
                className="story-card-image"
                src={image}
                alt=""
                loading="lazy"
                draggable="false"
                onError={() => setPhotoFailed(true)}
            />

            <div className="story-card-top">
                {variant === "news" ? (
                    <time
                        className="story-card-tile"
                        dateTime={issue.createdAt}
                    >
                        <strong>{reportedOn.getDate()}</strong>
                        {reportedOn.toLocaleDateString("en-IN", {
                            month: "short"
                        })}
                    </time>
                ) : (
                    <span
                        className={`story-card-severity severity-${issue.severity.toLowerCase()}`}
                    >
                        {issue.isEmergency
                            ? "Emergency"
                            : `${issue.severity} severity`}
                    </span>
                )}

                {!hasPhoto && (
                    <span className="story-card-note">Stock photo</span>
                )}
            </div>

            <div className="story-card-body">
                <span className="story-card-kicker">
                    {variant === "news"
                        ? `${formatRelativeDay(reportedOn)} · ${issue.category}`
                        : `${issue.category} · ${issue.status}`
                    }
                </span>

                <h3>{issue.description || issue.title}</h3>

                <p className="story-card-location">
                    <MapPin size={14} />
                    <span>{issue.location}</span>
                </p>

                {variant === "snapshot" && (
                    <p className="story-card-count">
                        {reportCount} {reportCount === 1 ? "report" : "reports"}
                    </p>
                )}

                <div className="story-card-more">
                    <span>
                        Read more
                        <ArrowRight size={16} />
                    </span>
                </div>
            </div>
        </Link>
    );
}

export default IssueStoryCard;
