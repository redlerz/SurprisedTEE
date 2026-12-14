# Starter print files

Twelve typographic and geometric designs, one per `catalog_designs` row. No AI images.

- `python3 make_designs.py [id ...]` renders `svg/<id>.svg` and `png/<id>.png` (4500x5400, transparent, 300 dpi). Needs `cairosvg`, `Pillow`, and the Google fonts named in the file (Anton, Fraunces, Space Grotesk, Space Mono, Archivo Black).
- `python3 sheet.py` builds `overview.png`, a contact sheet on the matching tee colour.
- The PNGs are in the public Supabase Storage bucket `catalog-prints` at `<id>.png`, and `catalog_designs.print_file_url` points at them. The PNGs are not in git.
- Gelato scales the 4500x5400 canvas into the front print area (about 31 cm wide on a tee) and prints nothing where it is transparent. Keep art inside the canvas with a margin, and keep ink colours that contrast with the row's `garment_color`.
