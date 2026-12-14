-- Conseil facultatif affiché à côté d'une recette IA (« Pour coller à ton objectif »).
alter table recettes_communes add column if not exists conseil text not null default '';
alter table recipes add column if not exists conseil text;
notify pgrst, 'reload schema';
