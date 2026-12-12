-- Text colour for custom-words tees (app 109+). Nullable: null means Auto (black or white),
-- which is what every earlier order and every older app version uses.
alter table public.tee_orders
  add column if not exists text_color text
  check (text_color is null or text_color in ('black', 'white', 'red', 'navy', 'gold', 'pink'));

grant select (text_color) on public.tee_orders to authenticated;
