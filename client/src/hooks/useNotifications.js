import { useCallback } from "react";

import { announceIssueChange, usePolledData } from "./usePolledData";

// Issues waiting for the logged-in admin, or null until they have loaded
export function useNotifications() {
    const { data, request, markSeen } = usePolledData("/notifications");

    const startWork = useCallback(
        async (id) => {
            await request("patch", `/issues/${id}`, {
                status: "Under Investigation"
            });
            announceIssueChange();
        },
        [request]
    );

    return { notifications: data, markSeen, startWork };
}
