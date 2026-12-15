-- Applied to Supabase project qvoypeqhowhnknleancs.
-- Keep profile and cloud-save timestamps current without trusting client clocks.

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create trigger player_profiles_set_updated_at
before update on public.player_profiles
for each row
execute function private.set_updated_at();

create trigger game_saves_set_updated_at
before update on public.game_saves
for each row
execute function private.set_updated_at();
