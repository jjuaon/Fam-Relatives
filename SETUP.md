# Pedigr33 setup

Everything below must be done by you (I can't create your Supabase project or Google client).

## 1. Supabase project
1. Create a project at supabase.com (note: free projects pause after ~7 days of no traffic; see "Keep it awake").
2. SQL editor: paste and run `supabase/migrations/0001_init.sql` (once), then `0002_partner_kind.sql` and `0003_remove_user.sql` (once each).
   0002 adds spouse/girlfriend kinds and the rules "one spouse per person, at most 2 parents".
   0003 adds "remove account" for admins/owners (Settings → Accounts). Without it that button shows an error.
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

After that, use /admin/users to approve people:
- Pre-approve a Google email (becomes member/editor on first login), or
- Create an invite link and send it over LINE. Opening it, then logging in with Google or LINE, grants the role.
  Links are hashed in the DB, expire in 14 days, and are single-use by default.

## 4. LINE login (optional, UNVERIFIED)
Supabase supports custom OAuth/OIDC providers (identifier `custom:<name>`). This repo shows the LINE button only when
`NEXT_PUBLIC_LINE_PROVIDER_ID` is set, e.g. `custom:line`.
1. LINE Developers → create a LINE Login channel; callback URL `https://<your-project>.supabase.co/auth/v1/callback`.
2. Supabase → Authentication → Providers → add a custom provider (identifier `line`, issuer `https://access.line.me`
   or manual OAuth2 endpoints), client ID = channel ID, secret = channel secret, scopes `openid profile`.
3. Set `NEXT_PUBLIC_LINE_PROVIDER_ID=custom:line`.
Caveat: LINE signs ID tokens with HS256 (channel secret). I could not confirm Supabase accepts that. If LINE login fails,
Google + invite links still work. LINE accounts often have no email, which is why invite links exist.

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
