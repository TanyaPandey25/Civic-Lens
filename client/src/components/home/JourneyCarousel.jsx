import Carousel from "../Carousel";

const JOURNEY_CARDS = [
    {
        number: "01",
        image: "/images/journey-campus.jpg",
        label: "The first signal",
        title: "Notice it. Report it.",
        description:
            "Every improvement begins when someone speaks up. Give campus concerns a place to be heard.",
        metric: "total",
        metricLabel: "Total issues"
    },
    {
        number: "02",
        image: "/images/journey-students.jpg",
        label: "Pinpoint the problem",
        title: "Know where it happens.",
        description:
            "Identify the exact locations where campus issues need attention.",
        metric: "locations",
        metricLabel: "Campus locations"
    },
    {
        number: "03",
        image: "/images/journey-classroom.jpg",
        label: "See the bigger picture",
        title: "Understand the pattern.",
        description:
            "Explore reported concerns and recognize recurring campus problems.",
        metric: "categories",
        metricLabel: "Issue categories"
    },
    {
        number: "04",
        image: "/images/journey-library.jpg",
        label: "Move towards change",
        title: "Prioritize what matters.",
        description:
            "Bring attention to reported concerns that need investigation and action.",
        metric: "needingAttention",
        metricLabel: "Needing attention"
    },
    {
        number: "05",
        image: "/images/journey-sports.jpg",
        label: "Follow the response",
        title: "Track every update.",
        description:
            "Keep track of concerns as they move through the resolution process.",
        metric: "inProgress",
        metricLabel: "In progress"
    },
    {
        number: "06",
        image: "/images/journey-maintenance.jpg",
        label: "A better campus",
        title: "Make progress visible.",
        description:
            "Every resolved issue is a step towards a safer, better-maintained campus.",
        metric: "resolved",
        metricLabel: "Issues resolved"
    }
];

// Shares its card design with the issue carousels (see IssueStoryCard)
function JourneyCarousel({ stats }) {
    return (
        <Carousel
            items={JOURNEY_CARDS}
            getKey={card => card.number}
            label="CivicLens campus journey cards"
            renderItem={card => (
                <article className="story-card">
                    <img
                        className="story-card-image"
                        src={card.image}
                        alt=""
                        loading="lazy"
                        draggable="false"
                    />

                    <div className="story-card-top">
                        <p className="story-card-tile">
                            <strong>
                                {String(stats[card.metric]).padStart(2, "0")}
                            </strong>
                            {card.metricLabel}
                        </p>

                        <span className="story-card-note">
                            {card.number} / 06
                        </span>
                    </div>

                    <div className="story-card-body">
                        <span className="story-card-kicker">
                            {card.label}
                        </span>

                        <h3>{card.title}</h3>

                        <p className="story-card-text">{card.description}</p>
                    </div>
                </article>
            )}
        />
    );
}

export default JourneyCarousel;
