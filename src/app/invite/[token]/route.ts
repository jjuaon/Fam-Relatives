import { NextResponse, type NextRequest } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

// Opening an invite link stores the token in a short-lived httpOnly cookie, then
// the person logs in with Google or LINE. The callback redeems it (claim_invite).
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ token: string }> },
) {
  const { token } = await ctx.params;
  const { origin } = new URL(request.url);

  if (!isSupabaseConfigured() || !/^[A-Za-z0-9_-]{16,80}$/.test(token)) {
    return NextResponse.redirect(`${origin}/login?error=1`);
  }

  // Already logged in? Redeem right away.
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) {
    const { error } = await supabase.rpc("claim_invite", { p_token: token });
    return NextResponse.redirect(`${origin}/${error ? "?denied=1" : ""}`);
  }

  const response = NextResponse.redirect(`${origin}/login?invite=1`);
  response.cookies.set("invite_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60,
  });
  return response;
}
