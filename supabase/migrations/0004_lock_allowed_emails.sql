-- 0004: close the "pre-approved e-mail" path (the feature was removed from the settings page).
-- Why: an admin could still insert a row with role 'admin' into public.allowed_emails through the API,
-- then sign up a second account with that e-mail and become an admin without an owner ever approving it
-- (set_user_role requires an owner for that). A provider that returns someone else's e-mail would also
-- inherit the pre-approved role.
--
-- After this migration every new account starts as 'pending'; roles come only from invite links
-- (claim_invite) or from an admin/owner in Settings > Accounts (set_user_role).
-- Nothing is dropped: existing rows stay in the table but nothing reads them any more, and nobody
-- except the database owner can touch the table. remove_user() still cleans a removed person's e-mail out of it.

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (user_id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', new.email),
    'pending'
  );
  return new;
end;
$$;

drop policy if exists allowed_all on public.allowed_emails;
revoke all on public.allowed_emails from anon, authenticated;
