-- 0005: editors may SEE the accounts list and create MEMBER invite links.
-- Everything that changes accounts (roles, linked person, removal) stays admin/owner only
-- (set_user_role / set_user_person / remove_user check the caller themselves).
--
-- 1) profiles: editors can read all rows (name, e-mail, role, linked person) - needed for the Accounts tab.
--    Members and pending users still only see their own row; anon sees nothing.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (user_id = auth.uid() or public.has_role('editor'));

-- 2) invites: an editor may INSERT an invite only if it is the plain kind:
--    role member, a single use, created by themselves, expiring within the normal 14 days.
--    Editors cannot read, change or delete invites (admins keep full access through invites_all).
drop policy if exists invites_insert_editor on public.invites;
create policy invites_insert_editor on public.invites for insert to authenticated
  with check (
    public.has_role('editor')
    and role = 'member'
    and created_by = auth.uid()
    and max_uses = 1
    and uses = 0
    and expires_at <= now() + interval '15 days'
  );
