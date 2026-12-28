import { Link } from "react-router-dom";
import { MapPin, ArrowUpRight, Siren, Users } from "lucide-react";

import CategoryTag from "./CategoryTag";
import StatusBadge from "./StatusBadge";
import { resolveImageUrl } from "../config/api";

const MAX_PHOTOS = 4;

function IssueCard({ issue, order = 0 }) {
    const images = issue.imageUrls?.length
        ? issue.imageUrls
        : issue.imageUrl
            ? [issue.imageUrl]
            : [];

    const cardHeading = issue.description || issue.title;
    const reportCount = issue.reportCount || 1;

    return (
        <Link
            to={`/issues/${issue.id}`}
            className="issue-card"
            aria-label={`View details for ${cardHeading}`}
            style={{ "--order": Math.min(order, 11) }}
        >
            <div className="issue-card-top">
                <span className="category-tags">
                    {[issue.category, ...(issue.otherCategories || [])].map(
                        category => (
                            <CategoryTag key={category} category={category} />
                        )
                    )}
                </span>

                <StatusBadge status={issue.status} />
            </div>

            <h3>{cardHeading}</h3>

            <p className="location">
                <MapPin size={16} />
                {issue.location}
            </p>

            <p className="issue-card-severity">
                {issue.isEmergency && issue.status !== "Resolved" ? (
                    <span className="issue-card-emergency">
                        <Siren size={15} />
                        Emergency
                    </span>
                ) : (
                    <>Severity: <strong>{issue.severity}</strong></>
                )}
            </p>

            {images.length > 0 && (
                <div className="issue-card-images">
                    {images.slice(0, MAX_PHOTOS).map((image, index) => (
                        <img
                            key={image}
                            src={resolveImageUrl(image)}
                            alt={`Issue photograph ${index + 1}`}
                            loading="lazy"
                            onError={event => {
                                event.currentTarget.hidden = true;
                            }}
                        />
                    ))}
                </div>
            )}

            <div className="issue-card-bottom">
                <span className="view-details-btn">
                    <Users size={16} />
                    {reportCount} {reportCount === 1 ? "student has" : "students have"} this problem
                </span>

                <ArrowUpRight size={20} color="var(--teal)" />
            </div>
        </Link>
    );
}

export default IssueCard;
