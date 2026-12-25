import { cache } from "react";
import { redirect } from "next/navigation";
import createServerClient from "@/lib/supabase/server";

export type CurrentUser = { id: string, email: string | null }

// getClaims checks the signature of the session token right here, while getUser
// asks the auth server over the network every time. The database verifies the
// same token again for RLS, so nothing is trusted that was not trusted before.
export const getUser = cache(async (): Promise<CurrentUser | null> => {
    const supabase = await createServerClient()
    const { data } = await supabase.auth.getClaims()

    return data ? { id: data.claims.sub, email: data.claims.email ?? null } : null
})

export const getRole = cache(async (): Promise<"teacher" | "student"> => {
    const user = await getUser()
    if (!user) return "student"

    const supabase = await createServerClient()
    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle()

    return profile?.role === "teacher" ? "teacher" : "student"
})

export async function requireUser() {
    return await getUser() ?? redirect('/login')
}

// Takes one request to the database. Run it alongside the page's own queries,
// Promise.all([requireTeacher(), ...]): nothing renders until it has passed.
export async function requireTeacher() {
    if (await getRole() !== "teacher") redirect('/')
}
