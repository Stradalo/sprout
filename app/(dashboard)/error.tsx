"use client"

import { useEffect } from "react";

export default function DashboardError({ error, unstable_retry }: { error: Error & { digest?: string }, unstable_retry: () => void }) {
    useEffect(() => {
        console.error(error)
    }, [error])

    return (
        <div className="empty-state" role="alert">
            <p className="empty-state-title">Страница не загрузилась</p>
            <p className="empty-state-subtitle">Проверьте интернет и попробуйте ещё раз.</p>
            <button type="button" className="btn-primary mt-2" onClick={() => unstable_retry()}>Загрузить снова</button>
        </div>
    )
}
