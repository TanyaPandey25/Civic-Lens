// Bar chart shown inside the analytics popups. Bars grow when it mounts.
function StatisticsChart({ title, items }) {
    const maximum = Math.max(...items.map(item => item.value), 1);

    if (items.length === 0) {
        return <p className="statistics-empty">No data available yet.</p>;
    }

    return (
        <div className="statistics-chart">
            <h4>{title}</h4>

            <div className="statistics-chart-scroll">
                <div className="statistics-bars">
                    {items.map((item, index) => (
                        <div className="statistics-bar-item" key={item.label}>
                            <span className="statistics-bar-value">
                                {item.value}
                            </span>

                            <div className="statistics-bar-track">
                                <div
                                    className="statistics-bar-fill"
                                    style={{
                                        height: `${(item.value / maximum) * 100}%`,
                                        animationDelay: `${index * 65}ms`
                                    }}
                                />
                            </div>

                            <span className="statistics-bar-label">
                                {item.label}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default StatisticsChart;
