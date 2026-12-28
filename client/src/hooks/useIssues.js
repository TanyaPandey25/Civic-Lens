import { useEffect, useState } from "react";
import { API } from "../config/api";

const REFRESH_INTERVAL = 10000;

// Loads all issues and keeps them fresh.
// status: "loading" until the first response, then "ready" or "error".
export function useIssues() {
    const [issues, setIssues] = useState([]);
    const [status, setStatus] = useState("loading");

    useEffect(() => {
        let isMounted = true;

        const fetchIssues = async () => {
            try {
                const response = await fetch(`${API}/issues`);

                if (!response.ok) {
                    throw new Error("Failed to fetch reports");
                }

                const data = await response.json();

                if (isMounted) {
                    setIssues(Array.isArray(data.issues) ? data.issues : []);
                    setStatus("ready");
                }
            } catch (error) {
                console.error("Fetch issues error:", error);

                // Keep showing the last good data if a later refresh fails
                if (isMounted) {
                    setStatus(current =>
                        current === "ready" ? "ready" : "error"
                    );
                }
            }
        };

        fetchIssues();

        const interval = setInterval(fetchIssues, REFRESH_INTERVAL);

        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, []);

    return { issues, status };
}
