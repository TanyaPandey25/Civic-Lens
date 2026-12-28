import { Check } from "lucide-react";

const STAGES = [
    "Reported",
    "Under Investigation",
    "Action Taken",
    "Resolved"
];

// Shows how far an issue has come. The line fills up to the current stage.
function StatusTimeline({ status }) {
    const current = STAGES.indexOf(status);

    return (
        <ol
            className="status-timeline"
            style={{ "--progress": current / (STAGES.length - 1) }}
            aria-label="Progress of this issue"
        >
            {STAGES.map((stage, index) => (
                <li
                    key={stage}
                    className={
                        index < current || status === "Resolved"
                            ? "is-done"
                            : index === current
                                ? "is-current"
                                : ""
                    }
                    style={{ "--order": index }}
                    aria-current={index === current ? "step" : undefined}
                >
                    <span className="timeline-dot">
                        {(index < current || status === "Resolved") && (
                            <Check size={16} strokeWidth={3} />
                        )}
                    </span>
                    {stage}
                </li>
            ))}
        </ol>
    );
}

export default StatusTimeline;
