import { useState } from "react";

// Kept in memory only, so a refresh or closing the tab forgets everything
const drafts = new Map();

export const clearDrafts = () => drafts.clear();

// Like useState, but the value is still there when someone opens another page,
// such as the community guidelines, and comes back. Not for passwords.
export function useDraft(name, initialValue) {
    const getLatest = () =>
        drafts.has(name) ? drafts.get(name) : initialValue;

    const [value, setValue] = useState(getLatest);

    const updateValue = (next) => {
        const newValue =
            typeof next === "function" ? next(getLatest()) : next;

        drafts.set(name, newValue);
        setValue(newValue);
    };

    return [value, updateValue];
}
