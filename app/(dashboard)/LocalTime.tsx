"use client"

import { useSyncExternalStore } from "react";

const subscribe = () => () => {}

// The server runs in its own time zone, so the reader's is applied in the browser.
export default function LocalTime({ value }: { value: string }) {
    const isBrowser = useSyncExternalStore(subscribe, () => true, () => false)

    return (
        <time dateTime={value}>
            { new Date(value).toLocaleString('ru-RU', {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: isBrowser ? undefined : "UTC",
            }) }
        </time>
    )
}
