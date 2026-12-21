import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  if (!code) return NextResponse.redirect(`${origin}/login?error=1`);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/login?error=1`);

  const response = NextResponse.redirect(`${origin}/`);

  // Redeem an invite link that was opened before logging in.
  const token = request.cookies.get("invite_token")?.value;
  if (token) {
    await supabase.rpc("claim_invite", { p_token: token });
    response.cookies.delete("invite_token");
  }
  return response;
}
