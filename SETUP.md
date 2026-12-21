# Pedigr33 setup

Everything below must be done by you (I can't create your Supabase project or Google client).

## 1. Supabase project
1. Create a project at supabase.com (note: free projects pause after ~7 days of no traffic; see "Keep it awake").
2. SQL editor: paste and run `supabase/migrations/0001_init.sql` (once), then `0002_partner_kind.sql`, `0003_remove_user.sql`, `0004_lock_allowed_emails.sql` and `0005_editor_accounts_invites.sql` (once each).
   0002 adds spouse/girlfriend kinds and the rules "one spouse per person, at most 2 parents".
   0003 adds "remove account" for admins/owners (Settings → Accounts). Without it that button shows an error.
   0004 is a SECURITY fix: it stops the old pre-approved-email list from granting roles (an admin could otherwise
   create other admins through it). After it, every new account starts as pending.
   0005 lets editors see the Accounts list (read-only) and create member-only invite links. Without it, editors see
   only their own account and get an error when creating a link.
3. Settings → API: copy the project URL and the anon/publishable key.
4. Copy `.env.local.example` to `.env.local` and fill in the two values.

## 2. Google login
1. Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web application).
2. Authorized redirect URI: `https://<your-project>.supabase.co/auth/v1/callback`
3. Supabase → Authentication → Providers → Google: paste client ID and secret, enable.
4. Supabase → Authentication → URL Configuration:
   - Site URL: your Vercel domain (or `http://localhost:3000` for dev)
   - Redirect URLs: add `https://<domain>/auth/callback` and `http://localhost:3000/auth/callback`

5. IMPORTANT: a new Google OAuth app starts in "Testing" mode, where only listed test users can log in; everyone
   else sees "Access blocked". On the OAuth consent screen choose User type External and publish the app to
   production (with only the openid/email/profile scopes Google normally doesn't require verification), or add each
   relative as a test user. Google's console wording changes, so follow what you see there.

## 3. Make yourself owner
Log in once, then run in the SQL editor:

    update public.profiles set role = 'owner' where email = 'you@gmail.com';

After that, open Settings (/admin) > Accounts to manage people:
- Create an invite link and send it over LINE. Opening it, then logging in with Google or LINE, grants the role.
  Links are hashed in the DB, expire in 14 days, and are single-use by default.
- Anyone who logs in without an invite waits as "pending" until you set their role in the Accounts tab.

## 4. LINE login (optional, NOT yet tested end to end)
The LINE button shows only when `NEXT_PUBLIC_LINE_PROVIDER_ID` is set.

**Use the OAuth2 type, not OIDC.** LINE signs web-login ID tokens with HS256 (the channel secret), and Supabase's OIDC
provider verifies tokens against the provider's published keys, which for LINE list only ES256. OIDC auto-discovery
therefore fails. With the OAuth2 type Supabase uses the access token and LINE's userinfo endpoint instead.

1. LINE Developers: create a provider and a "LINE Login" channel (app type: Web app). Callback URL:
   `https://<your-project>.supabase.co/auth/v1/callback` (copy the exact one Supabase shows, no trailing slash).
   Publish the channel (while it is "Developing", only testers you add can log in).
2. Supabase: Authentication > Providers > Custom providers > New provider > **Manual configuration (OAuth2)**.
   - Identifier: `custom:line`
   - Client ID: LINE Channel ID; Client secret: LINE Channel secret
   - Authorization URL: `https://access.line.me/oauth2/v2.1/authorize`
   - Token URL: `https://api.line.me/oauth2/v2.1/token`
   - UserInfo URL: `https://api.line.me/oauth2/v2.1/userinfo`
   - Scopes: `profile openid`. LINE's UserInfo endpoint requires the `openid` scope (name and picture need `profile`).
     If the dashboard has no scopes field, set them through the API.
   - Turn **allow users without email** ON (LINE accounts usually have no email; Supabase requires an email by default).
3. Set `NEXT_PUBLIC_LINE_PROVIDER_ID=custom:line` in `.env.local` and in Vercel, then restart / redeploy.

Confirmed by the Supabase Auth log: an OIDC-type provider fails with
`failed to verify ID token: unexpected signature algorithm "HS256"; expected ["ES256"]`. The provider type cannot be
changed after creation, so delete it and create an OAuth2 one.
If the OAuth2 provider with `profile openid` hits the same HS256 error (it still reads the ID token), use scopes
`profile` and UserInfo URL `https://api.line.me/v2/profile` instead.

Still unverified: how Supabase maps LINE's userinfo fields (`sub`, `name`, `picture`) for the OAuth2 type. Test once with
your own LINE account. If it fails you land on `/login?error=1`; Google and invite links keep working.
A LINE login is a separate account from the same person's Google login (no automatic merge): give it a role with an
invite link or in Settings > Accounts, and link it to their person in the tree.
Free Supabase plans allow 3 custom providers.

## 5. Vercel
Import the repo, set the same env vars, and set `NEXT_PUBLIC_SITE_URL` to the production URL.

## Keep it awake (Supabase free tier)
Either upgrade to Pro, or schedule a ping (GitHub Actions cron or cron-job.org) to any page every few days.
Also export your data regularly: free projects have no managed backups.

## Privacy model (what protects what)
- Anonymous and `pending` users can only call `public_tree()`: masked nickname, gender, and the tree shape. No table access.
- To hide the tree shape from anonymous visitors too: `update public.app_settings set value='false' where key='public_tree_enabled';`
- `nickname_masked` is computed by the app on save (Thai-grapheme aware). Editors are trusted: a malicious editor could
  write an unmasked value there directly.
- Photos live in a private bucket and are shown through 1-hour signed URLs, members and above only.
- Deleting a person is a soft delete (admin only). All changes are written to `audit_log`.
  There is no restore screen yet; restore from the SQL editor: `update public.persons set deleted_at = null where id = '<uuid>';`
- The service-role key is not used anywhere in the app.
- Site is `noindex` (headers + meta).

## Not built yet
Geographic map, audit-log viewer UI, restore-deleted UI, JSON export, edit-suggestion workflow.
