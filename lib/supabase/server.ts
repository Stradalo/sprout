import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// One client per request: the layout, the page and its parts all share it.
const createBackClient = cache(async () => {
    const cookieStore = await cookies()

    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll()
                },
                setAll(cookiesToSet)
                {
                    try {
                        for (const item of cookiesToSet) {
                            cookieStore.set(item.name, item.value, item.options)
                        }
                    } catch {}
                }
            }
        },
    )
})

export default createBackClient
