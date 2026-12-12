-- Migration 004: Extended location types (room, wardrobe, workbench, attic) and 2D floor_plan JSONB

alter table public.locations drop constraint if exists locations_type_check;
alter table public.locations add constraint locations_type_check
  check (type in ('space', 'room', 'wardrobe', 'workbench', 'attic', 'rack', 'shelf', 'organizer', 'box', 'cell', 'wall'));

alter table public.locations add column if not exists floor_plan jsonb;
