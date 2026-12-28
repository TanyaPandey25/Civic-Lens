import { useCallback, useEffect, useState } from "react";
import axios from "axios";

import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";

const REFRESH_INTERVAL = 20000;
const CHANGE_EVENT = "civiclens-issue-changed";

// Call after changing an issue so everything on screen updates straight away
export const announceIssueChange = () =>
    window.dispatchEvent(new Event(CHANGE_EVENT));

// Loads something for the logged-in person and keeps it fresh.
// data is null until the first answer arrives.
export function usePolledData(path) {
    const { token } = useAuth();
    const [data, setData] = useState(null);
    const [hasFailed, setHasFailed] = useState(false);

    const request = useCallback(
        (method, url, body) =>
            axios({
                method,
                url: `${API}${url}`,
                data: body,
                headers: { Authorization: `Bearer ${token}` }
            }),
        [token]
    );

    useEffect(() => {
        if (!token || !path) return;

        let isMounted = true;

        const refresh = async () => {
            try {
                const response = await request("get", path);

                if (!isMounted) return;

                setData(response.data);
                setHasFailed(false);
            } catch (error) {
                console.error(`Loading ${path} failed:`, error.message);

                if (isMounted) setHasFailed(true);
            }
        };

        refresh();

        const interval = setInterval(refresh, REFRESH_INTERVAL);
        window.addEventListener(CHANGE_EVENT, refresh);

        return () => {
            isMounted = false;
            clearInterval(interval);
            window.removeEventListener(CHANGE_EVENT, refresh);
        };
    }, [path, request, token]);

    const markSeen = useCallback(
        () => request("post", "/notifications/seen").catch(() => {}),
        [request]
    );

    return { data, hasFailed, request, markSeen };
}
