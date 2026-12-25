"use client"

import { useFormStatus } from "react-dom";

// Shows the pending state of whichever form it sits in, so a submit that waits
// on the server (grading especially) stops looking like a dead button.
export default function SubmitButton({
    children,
    className = "btn-primary",
    pendingLabel,
    title,
    confirm,
    pending: submitting = false,
}: {
    children: React.ReactNode,
    className?: string,
    pendingLabel?: string,
    title?: string,
    // Asked before the form is sent. For anything that cannot be undone.
    confirm?: string,
    // For a form sent from onSubmit, whose state useFormStatus does not see.
    pending?: boolean,
}) {
    const pending = useFormStatus().pending || submitting

    return (
        <button
            type="submit"
            className={className}
            disabled={pending}
            title={title}
            onClick={event => {
                if (confirm && !window.confirm(confirm)) event.preventDefault()
            }}
        >
            { pending && <span className="spinner" /> }
            { pending ? (pendingLabel ?? children) : children }
        </button>
    )
}
