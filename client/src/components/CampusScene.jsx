// A small campus at night. Red windows are problems; one by one they are
// fixed and turn gold like the others.
const BUILDINGS = [
    { x: 10, y: 74, width: 92, height: 126, columns: 4, rows: 5 },
    { x: 116, y: 34, width: 116, height: 166, columns: 5, rows: 7 },
    { x: 246, y: 92, width: 84, height: 108, columns: 3, rows: 4 },
    { x: 344, y: 56, width: 104, height: 144, columns: 4, rows: 6 }
];

// building-row-column of each window that starts as a problem
const PROBLEMS = ["0-1-2", "1-4-1", "2-2-1", "3-1-3", "1-1-3", "3-4-0"];

const isLit = (building, row, column) =>
    (building * 5 + row * 3 + column * 7) % 4 !== 0;

function CampusScene() {
    return (
        <svg
            className="campus-scene"
            viewBox="0 0 458 214"
            aria-hidden="true"
        >
            {BUILDINGS.map(({ x, y, width, height, columns, rows }, building) => {
                const stepX = width / columns;
                const stepY = (height - 20) / rows;

                return (
                    <g
                        className="scene-building"
                        style={{ "--order": building }}
                        key={x}
                    >
                        <rect x={x} y={y} width={width} height={height} rx="5" />

                        {Array.from({ length: rows * columns }, (_, index) => {
                            const row = Math.floor(index / columns);
                            const column = index % columns;

                            const problem = PROBLEMS.indexOf(
                                `${building}-${row}-${column}`
                            );

                            const type = problem >= 0
                                ? "is-problem"
                                : isLit(building, row, column)
                                    ? "is-lit"
                                    : "";

                            return (
                                <rect
                                    key={index}
                                    className={`scene-window ${type}`}
                                    style={{ "--order": problem }}
                                    x={x + stepX * column + stepX / 2 - 5}
                                    y={y + 12 + stepY * row}
                                    width="10"
                                    height="12"
                                    rx="1.5"
                                />
                            );
                        })}
                    </g>
                );
            })}

            <line x1="0" y1="201" x2="458" y2="201" />
        </svg>
    );
}

export default CampusScene;
