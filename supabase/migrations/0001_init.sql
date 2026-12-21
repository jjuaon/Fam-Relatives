-- Pedigr33 schema. Run in the Supabase SQL editor (or `supabase db push`).
-- Design rule: the anonymous role has NO table access. It can only call
-- public_tree(), which returns pre-masked data. Real names never leave the DB
-- for anonymous visitors.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- types
create type public.app_role as enum ('pending', 'member', 'editor', 'admin', 'owner');
create type public.gender_t as enum ('male', 'female', 'other', 'unknown');

-- ---------------------------------------------------------------- tables
create table public.persons (
  id uuid primary key default gen_random_uuid(),
  nickname text not null check (char_length(nickname) between 1 and 60),
  -- Computed by the app on save (Thai-grapheme aware). Only this column is exposed to anon.
  nickname_masked text not null default '•••',
  first_name text,
  last_name text,
  gender public.gender_t not null default 'unknown',
  birth_date date,
  death_date date,
  is_living boolean not null default true,
  pfp_path text,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.parent_child (
  parent_id uuid not null references public.persons (id) on delete cascade,
  child_id uuid not null references public.persons (id) on delete cascade,
  primary key (parent_id, child_id),
  check (parent_id <> child_id)
);

create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  person_a uuid not null references public.persons (id) on delete cascade,
  person_b uuid not null references public.persons (id) on delete cascade,
  started_on date,
  ended_on date,
  check (person_a <> person_b)
);
create unique index partnerships_pair_idx
  on public.partnerships (least(person_a, person_b), greatest(person_a, person_b));

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  role public.app_role not null default 'pending',
  person_id uuid references public.persons (id) on delete set null, -- "this is me"
  created_at timestamptz not null default now()
);

-- Pre-approve people by email (works for Google). Role applies when they first sign in.
create table public.allowed_emails (
  email text primary key check (email = lower(email)),
  role public.app_role not null default 'member' check (role in ('member', 'editor', 'admin')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Invite links (works for LINE or Google, no email needed). Only the hash is stored.
create table public.invites (
  token_hash text primary key,
  role public.app_role not null default 'member' check (role in ('member', 'editor')),
  note text,
  expires_at timestamptz not null default now() + interval '14 days',
  max_uses int not null default 1 check (max_uses between 1 and 50),
  uses int not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.app_settings (
  key text primary key,
  value jsonb not null
);
insert into public.app_settings (key, value) values ('public_tree_enabled', 'true'::jsonb);

create table public.audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor uuid,
  table_name text not null,
  row_id text,
  action text not null,
  old_row jsonb,
  new_row jsonb
);

-- ---------------------------------------------------------------- role helpers
-- SECURITY DEFINER so policies on `profiles` itself do not recurse.
create or replace function public.my_role()
returns public.app_role
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select role from public.profiles where user_id = auth.uid()),
    'pending'::public.app_role
  );
$$;

create or replace function public.has_role(min_role public.app_role)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and public.my_role() >= min_role;
$$;

-- ---------------------------------------------------------------- new-user trigger
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  pre public.app_role;
begin
  select role into pre from public.allowed_emails where email = lower(new.email);
  insert into public.profiles (user_id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', new.email),
    coalesce(pre, 'pending')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- invite redemption
create or replace function public.claim_invite(p_token text)
returns public.app_role
language plpgsql security definer set search_path = ''
as $$
declare
  inv public.invites;
  cur public.app_role;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select * into inv from public.invites
  where token_hash = encode(extensions.digest(convert_to(p_token, 'utf8'), 'sha256'), 'hex')
  for update;

  if not found or inv.expires_at < now() or inv.uses >= inv.max_uses then
    raise exception 'invite invalid or expired';
  end if;

  select role into cur from public.profiles where user_id = auth.uid();
  if cur is null then
    raise exception 'no profile';
  end if;

  update public.invites set uses = uses + 1 where token_hash = inv.token_hash;
  if inv.role > cur then
    update public.profiles set role = inv.role where user_id = auth.uid();
    return inv.role;
  end if;
  return cur;
end;
$$;

-- ---------------------------------------------------------------- role management
create or replace function public.set_user_role(p_user uuid, p_role public.app_role)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  caller public.app_role := public.my_role();
  target public.app_role;
begin
  if caller < 'admin' then
    raise exception 'forbidden';
  end if;
  if p_user = auth.uid() then
    raise exception 'cannot change your own role';
  end if;
  select role into target from public.profiles where user_id = p_user;
  if target is null then
    raise exception 'unknown user';
  end if;
  -- Only an owner can touch admin/owner roles.
  if (p_role >= 'admin' or target >= 'admin') and caller < 'owner' then
    raise exception 'only an owner can change admin or owner roles';
  end if;
  update public.profiles set role = p_role where user_id = p_user;
end;
$$;

create or replace function public.set_user_person(p_user uuid, p_person uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.has_role('admin') then
    raise exception 'forbidden';
  end if;
  update public.profiles set person_id = p_person where user_id = p_user;
end;
$$;

-- ---------------------------------------------------------------- the ONLY thing anon can read
create or replace function public.public_tree()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  enabled boolean;
begin
  select (value)::text::boolean into enabled from public.app_settings where key = 'public_tree_enabled';
  if coalesce(enabled, false) is false then
    return jsonb_build_object('persons', '[]'::jsonb, 'parent_child', '[]'::jsonb, 'partnerships', '[]'::jsonb);
  end if;

  return jsonb_build_object(
    'persons', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'nickname_masked', p.nickname_masked, 'gender', p.gender))
      from public.persons p where p.deleted_at is null
    ), '[]'::jsonb),
    'parent_child', coalesce((
      select jsonb_agg(jsonb_build_object('parent_id', pc.parent_id, 'child_id', pc.child_id))
      from public.parent_child pc
      join public.persons a on a.id = pc.parent_id and a.deleted_at is null
      join public.persons b on b.id = pc.child_id and b.deleted_at is null
    ), '[]'::jsonb),
    'partnerships', coalesce((
      select jsonb_agg(jsonb_build_object('person_a', s.person_a, 'person_b', s.person_b))
      from public.partnerships s
      join public.persons a on a.id = s.person_a and a.deleted_at is null
      join public.persons b on b.id = s.person_b and b.deleted_at is null
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------- triggers: updated_at, delete guard, audit
create or replace function public.persons_before_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.updated_at := now();
  -- auth.uid() is null only for the postgres/service role (e.g. the SQL editor): allowed, so
  -- you can always restore a deleted person by hand. Anon has no table access at all.
  if new.deleted_at is distinct from old.deleted_at
     and auth.uid() is not null and public.my_role() < 'admin' then
    raise exception 'only admins can delete or restore people';
  end if;
  return new;
end;
$$;
create trigger persons_before_update before update on public.persons
  for each row execute function public.persons_before_update();

create or replace function public.audit_row()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  rid text;
begin
  if tg_op = 'DELETE' then
    rid := coalesce(to_jsonb(old) ->> 'id', to_jsonb(old) ->> 'user_id', to_jsonb(old) ->> 'child_id');
    insert into public.audit_log (actor, table_name, row_id, action, old_row)
    values (auth.uid(), tg_table_name, rid, tg_op, to_jsonb(old));
    return old;
  end if;
  rid := coalesce(to_jsonb(new) ->> 'id', to_jsonb(new) ->> 'user_id', to_jsonb(new) ->> 'child_id');
  insert into public.audit_log (actor, table_name, row_id, action, old_row, new_row)
  values (auth.uid(), tg_table_name, rid, tg_op,
          case when tg_op = 'UPDATE' then to_jsonb(old) end, to_jsonb(new));
  return new;
end;
$$;
create trigger audit_persons after insert or update or delete on public.persons
  for each row execute function public.audit_row();
create trigger audit_parent_child after insert or update or delete on public.parent_child
  for each row execute function public.audit_row();
create trigger audit_partnerships after insert or update or delete on public.partnerships
  for each row execute function public.audit_row();
create trigger audit_profiles after update or delete on public.profiles
  for each row execute function public.audit_row();

-- ---------------------------------------------------------------- RLS
alter table public.persons enable row level security;
alter table public.parent_child enable row level security;
alter table public.partnerships enable row level security;
alter table public.profiles enable row level security;
alter table public.allowed_emails enable row level security;
alter table public.invites enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_log enable row level security;

-- persons
create policy persons_select on public.persons for select to authenticated
  using (public.has_role('member') and (deleted_at is null or public.has_role('admin')));
create policy persons_insert on public.persons for insert to authenticated
  with check (public.has_role('editor'));
create policy persons_update on public.persons for update to authenticated
  using (public.has_role('editor')) with check (public.has_role('editor'));
-- no delete policy: deletion is a soft delete (deleted_at), admin only (trigger above)

-- relationships
create policy pc_select on public.parent_child for select to authenticated using (public.has_role('member'));
create policy pc_write on public.parent_child for all to authenticated
  using (public.has_role('editor')) with check (public.has_role('editor'));
create policy ps_select on public.partnerships for select to authenticated using (public.has_role('member'));
create policy ps_write on public.partnerships for all to authenticated
  using (public.has_role('editor')) with check (public.has_role('editor'));

-- profiles: everyone reads their own row; admins read all. Writes go through functions only.
create policy profiles_select on public.profiles for select to authenticated
  using (user_id = auth.uid() or public.has_role('admin'));

-- allowlist / invites / settings / audit: admin only
create policy allowed_all on public.allowed_emails for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy invites_all on public.invites for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy settings_select on public.app_settings for select to authenticated using (public.has_role('admin'));
create policy audit_select on public.audit_log for select to authenticated using (public.has_role('admin'));

-- ---------------------------------------------------------------- grants (anon gets nothing but public_tree)
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from public, anon;
revoke update, delete, insert on public.profiles from authenticated;
revoke insert, update, delete on public.audit_log from authenticated;

grant execute on function public.public_tree() to anon, authenticated;
grant execute on function public.my_role() to authenticated;
grant execute on function public.has_role(public.app_role) to authenticated;
grant execute on function public.claim_invite(text) to authenticated;
grant execute on function public.set_user_role(uuid, public.app_role) to authenticated;
grant execute on function public.set_user_person(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------- storage: private avatars bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy avatars_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and public.has_role('member'));
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and public.has_role('editor'));
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and public.has_role('editor'));
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and public.has_role('editor'));
