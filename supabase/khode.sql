-- ============================================================================
--  Khôde : sauvegarde en ligne de la progression
--  À coller dans le projet Supabase de LaTeX Home Edition :
--  SQL Editor → New query → coller → Run.
--
--  Utilise les MÊMES comptes que LaTeX Home Edition (auth.users).
--  Le script crée seulement la table khode_data et ses deux fonctions : il ne
--  touche à aucune autre table, n'efface rien et peut être relancé.
--
--  Sécurité :
--    · chaque compte a UNE ligne, lisible seulement par lui (RLS) ;
--    · les écritures passent par khode_save(), qui vérifie le compte et le
--      numéro de version (un autre appareil ne peut pas écraser sans le savoir
--      une version plus récente : l'appli fusionne puis réessaie) ;
--    · la clé d'IA de chacun est rangée avec sa progression (sauf s'il coupe le
--      réglage) : les autres comptes ne peuvent pas la lire, mais un
--      administrateur du projet Supabase le peut, comme toute donnée de la base ;
--    · limite : 3 millions de caractères par compte.
-- ============================================================================

create table if not exists public.khode_data (
  owner       uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data        text not null check (char_length(data) between 2 and 3000000),
  rev         integer not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.khode_data enable row level security;
revoke all on public.khode_data from public, anon, authenticated;
grant select on public.khode_data to authenticated;
drop policy if exists "khode : la sienne" on public.khode_data;
create policy "khode : la sienne" on public.khode_data for select to authenticated using (owner = auth.uid());

create or replace function public.khode_load()
returns table (data text, rev integer, updated_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'KHODE_AUTH'; end if;
  return query select d.data, d.rev, d.updated_at from public.khode_data d where d.owner = auth.uid();
end $$;

-- p_rev : la version lue en dernier (0 s'il n'y en a pas). Renvoie la nouvelle
-- version, ou l'erreur KHODE_CONFLICT si un autre appareil a écrit entre-temps.
create or replace function public.khode_save(p_data text, p_rev integer)
returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare v_rev integer;
begin
  if auth.uid() is null then raise exception 'KHODE_AUTH'; end if;
  if p_data is null or char_length(p_data) < 2 then raise exception 'KHODE_EMPTY'; end if;
  if char_length(p_data) > 3000000 then raise exception 'KHODE_SIZE'; end if;

  select d.rev into v_rev from public.khode_data d where d.owner = auth.uid() for update;
  if not found then
    if coalesce(p_rev, 0) <> 0 then raise exception 'KHODE_CONFLICT'; end if;
    insert into public.khode_data (owner, data, rev) values (auth.uid(), p_data, 1)
      on conflict (owner) do nothing;
    if not found then raise exception 'KHODE_CONFLICT'; end if;
    return 1;
  end if;

  if v_rev <> coalesce(p_rev, 0) then raise exception 'KHODE_CONFLICT'; end if;
  update public.khode_data d
     set data = p_data, rev = v_rev + 1, updated_at = now()
   where d.owner = auth.uid();
  return v_rev + 1;
end $$;

revoke all on function public.khode_load() from public, anon;
revoke all on function public.khode_save(text, integer) from public, anon;
grant execute on function public.khode_load() to authenticated;
grant execute on function public.khode_save(text, integer) to authenticated;
