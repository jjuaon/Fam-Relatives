import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  // Send the person back to /login with a short reason code (snake_case only, so nothing
  // free-form from the URL is ever shown). The full text goes to the server log.
  const fail = (reason: string | null | undefined, detail?: string | null) => {
    console.error("[auth/callback] login failed:", reason ?? "unknown", detail ?? "");
    const safe = reason && /^[a-z0-9_]{1,60}$/i.test(reason) ? `&why=${reason}` : "";
    // Locally only, also show Supabase's own explanation so it can be read in the browser.
    const more =
      process.env.NODE_ENV !== "production" && detail ? `&detail=${encodeURIComponent(detail.slice(0, 300))}` : "";
    return NextResponse.redirect(`${origin}/login?error=1${safe}${more}`);
  };

  // The provider (or Supabase) sent us back with an error instead of a code.
  if (!code) return fail(searchParams.get("error_code") ?? searchParams.get("error"), searchParams.get("error_description"));

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return fail(error.code ?? "exchange_failed", error.message);

  const response = NextResponse.redirect(`${origin}/`);

  // Redeem an invite link that was opened before logging in.
  const token = request.cookies.get("invite_token")?.value;
  if (token) {
    await supabase.rpc("claim_invite", { p_token: token });
    response.cookies.delete("invite_token");
  }
  return response;
}
