// The mark is a magnifying glass with a campus building inside it.
export function LogoMark() {
    return (
        <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
            <path className="brand-handle" d="M27.5 27.5L35.5 35.5" />
            <circle className="brand-ring" cx="17" cy="17" r="13.5" />

            <path
                className="brand-building"
                d="M8.5 23.5V16.5H12.5V12.5L17 8.5L21.5 12.5V16.5H25.5V23.5Z"
            />

            <path className="brand-window" d="M15.2 13.5h3.6v3.2h-3.6z" />
            <path
                className="brand-door"
                d="M15.2 23.5v-3.8h3.6v3.8zM10 18.6h1.6v1.8H10zM22.4 18.6H24v1.8h-1.6z"
            />
        </svg>
    );
}

const LETTERS = [
    ...[..."Civic"].map(letter => ({ letter, part: "civic" })),
    ...[..."Lens"].map(letter => ({ letter, part: "lens" }))
];

// On hover a lens glides over the name and enlarges each letter it passes
function Logo() {
    return (
        <span className="brand" role="img" aria-label="CivicLens">
            <LogoMark />

            <span className="brand-name" aria-hidden="true">
                {LETTERS.map(({ letter, part }, index) => (
                    <span
                        key={index}
                        className={`brand-letter brand-${part}`}
                        style={{ "--letter": index }}
                    >
                        {letter}
                    </span>
                ))}

                <span className="brand-glass" />
            </span>
        </span>
    );
}

export default Logo;
