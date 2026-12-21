-- Partner kinds + relationship guards. Run once in the Supabase SQL editor (after 0001).
--  * a person can have ONE spouse; further partners are saved as 'girlfriend'
--  * a person can have at most 2 parents

alter table public.partnerships
  add column if not exists kind text not null default 'spouse'
  check (kind in ('spouse', 'girlfriend'));

create or replace function public.partnerships_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.kind = 'spouse' and exists (
    select 1 from public.partnerships p
    where p.kind = 'spouse'
      and p.id <> new.id
      and (p.person_a in (new.person_a, new.person_b) or p.person_b in (new.person_a, new.person_b))
  ) then
    raise exception 'One of these people already has a spouse. Add the relationship as girlfriend instead.';
  end if;
  return new;
end;
$$;

drop trigger if exists partnerships_guard on public.partnerships;
create trigger partnerships_guard before insert or update on public.partnerships
  for each row execute function public.partnerships_guard();

create or replace function public.parent_child_guard()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.parent_child
      where child_id = new.child_id and parent_id <> new.parent_id) >= 2 then
    raise exception 'A person can have at most 2 parents.';
  end if;
  return new;
end;
$$;

drop trigger if exists parent_child_guard on public.parent_child;
create trigger parent_child_guard before insert on public.parent_child
  for each row execute function public.parent_child_guard();

-- public_tree() is unchanged on purpose: anonymous visitors must not learn the kind of a relationship.
