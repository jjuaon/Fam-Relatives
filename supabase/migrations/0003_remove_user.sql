-- 0003: let admins remove an account from the settings page (Accounts tab).
-- Deleting from auth.users needs elevated rights, so it lives in a SECURITY DEFINER function
-- with its own checks (the app never uses the service-role key).
--   * admins can remove members/editors; only an owner can remove an admin or another owner
--   * you cannot remove yourself, and the last owner can never be removed
--   * their profile goes with them (ON DELETE CASCADE); people they created keep existing
--   * their e-mail is also taken off the pre-approved list, otherwise logging in again would bring them back
create or replace function public.remove_user(p_user uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  caller public.app_role := public.my_role();
  target public.app_role;
  mail text;
begin
  if caller is null or caller < 'admin' then
    raise exception 'forbidden';
  end if;
  if p_user = auth.uid() then
    raise exception 'cannot remove yourself';
  end if;
  select role, email into target, mail from public.profiles where user_id = p_user;
  if not found then
    raise exception 'unknown user';
  end if;
  if target >= 'admin' and caller < 'owner' then
    raise exception 'only an owner can remove an admin or owner';
  end if;
  if target = 'owner' and (select count(*) from public.profiles where role = 'owner') <= 1 then
    raise exception 'cannot remove the last owner';
  end if;

  if mail is not null then
    delete from public.allowed_emails where email = lower(mail);
  end if;
  delete from auth.users where id = p_user;
end;
$$;

revoke all on function public.remove_user(uuid) from public, anon;
grant execute on function public.remove_user(uuid) to authenticated;
