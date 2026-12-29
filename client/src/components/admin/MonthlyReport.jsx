import { useState } from "react";
import axios from "axios";
import { FileSpreadsheet } from "lucide-react";

import { API } from "../../config/api";
import { useAuth } from "../../context/AuthContext";

// The month on campus, such as "2026-12"
const getMonth = (date) =>
    new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit"
    }).format(new Date(date)).slice(0, 7);

const getMonthName = (month) =>
    new Date(`${month}-15`).toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric"
    });

// Every month from the first report until now, newest first
const listMonths = (issues) => {
    const first = issues
        .map(issue => getMonth(issue.createdAt))
        .reduce(
            (earliest, month) => month < earliest ? month : earliest,
            getMonth(Date.now())
        );

    const months = [];
    let [year, number] = getMonth(Date.now()).split("-").map(Number);

    for (;;) {
        const month = `${year}-${String(number).padStart(2, "0")}`;
        months.push(month);

        if (month <= first) return months;

        number -= 1;
        if (number === 0) {
            number = 12;
            year -= 1;
        }
    }
};

// Downloads the Excel report of one month. The server makes it from the issues
// that exist at that moment, so it is never out of date.
function MonthlyReport({ issues }) {
    const { token } = useAuth();

    const months = listMonths(issues);
    const [chosenMonth, setChosenMonth] = useState(months[0]);
    const month = months.includes(chosenMonth) ? chosenMonth : months[0];

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const download = async () => {
        setIsLoading(true);
        setError("");

        try {
            const response = await axios.get(`${API}/monthly-report`, {
                params: { month },
                headers: { Authorization: `Bearer ${token}` },
                responseType: "blob"
            });

            const url = URL.createObjectURL(response.data);
            const link = document.createElement("a");

            link.href = url;
            link.download = `Campus issues ${getMonthName(month)}.xlsx`;
            link.click();

            // Some browsers start the download a moment later
            setTimeout(() => URL.revokeObjectURL(url), 10000);
        } catch (requestError) {
            setError(
                requestError.response?.status === 401
                    ? "Please log in again to download the report."
                    : "The report could not be downloaded. Please try again."
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="monthly-report">
            <label htmlFor="report-month">Monthly report</label>

            <select
                id="report-month"
                value={month}
                onChange={event => setChosenMonth(event.target.value)}
            >
                {months.map(item => (
                    <option key={item} value={item}>
                        {getMonthName(item)}
                    </option>
                ))}
            </select>

            <button
                type="button"
                className="refresh-button"
                onClick={download}
                disabled={isLoading}
            >
                <FileSpreadsheet size={16} />
                {isLoading ? "Preparing..." : "Download Excel"}
            </button>

            {error && <p role="alert">{error}</p>}
        </div>
    );
}

export default MonthlyReport;
