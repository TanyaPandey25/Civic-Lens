import Reveal from "../Reveal";
import Carousel from "../Carousel";
import IssueStoryCard from "./IssueStoryCard";

// Heading plus a carousel of issue cards. Used by the Live Data Snapshot
// and Daily News sections, which differ only in order and card variant.
function IssueFeedSection({
    id,
    className = "",
    eyebrow,
    title,
    titleAccent,
    description,
    emptyMessage,
    issues,
    status,
    variant
}) {
    const renderContent = () => {
        if (status === "loading") {
            return (
                <div className="story-skeletons" role="status">
                    <span className="visually-hidden">Loading issues</span>

                    {[0, 1, 2, 3].map(item => (
                        <div className="story-skeleton" key={item} />
                    ))}
                </div>
            );
        }

        if (status === "error") {
            return (
                <p className="home-section-message" role="status">
                    We couldn't load the issues. We'll keep trying, and they
                    will appear here once the server responds.
                </p>
            );
        }

        if (issues.length === 0) {
            return <p className="home-section-message">{emptyMessage}</p>;
        }

        return (
            <Carousel
                items={issues}
                getKey={issue => issue.id}
                label={eyebrow}
                renderItem={(issue, index, isDuplicate) => (
                    <IssueStoryCard
                        issue={issue}
                        index={index}
                        variant={variant}
                        isDuplicate={isDuplicate}
                    />
                )}
            />
        );
    };

    return (
        <section
            id={id}
            className={`home-section ${className}`}
            aria-labelledby={`${id}-title`}
        >
            <Reveal className="pulse-heading">
                <p className="eyebrow">{eyebrow}</p>

                <h2 id={`${id}-title`}>
                    {title}
                    <span> {titleAccent}</span>
                </h2>

                <p>{description}</p>
            </Reveal>

            <Reveal delay={120}>{renderContent()}</Reveal>
        </section>
    );
}

export default IssueFeedSection;
