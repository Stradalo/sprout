"use client"

import { useState } from "react";
import AttemptList, { type AttemptItem } from "../AttemptList";

export default function ResultsSearch({ attempts }: { attempts: AttemptItem[] }) {
    const [search, setSearch] = useState("")

    const query = search.trim().toLowerCase()
    const found = attempts.filter(a => `${a.student} ${a.title}`.toLowerCase().includes(query))

    return (
        <div className="space-y-4">
            <input
                type="search"
                className="input sm:max-w-sm"
                placeholder="Найти ученика или тест"
                aria-label="Найти ученика или тест"
                value={search}
                onChange={event => setSearch(event.target.value)}
            />
            {found.length > 0
                ? <AttemptList attempts={found} />
                : <p className="empty-state text-muted" role="status">Ничего не нашлось.</p>}
        </div>
    )
}
