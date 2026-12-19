# Eldoria authored JSON batches

One JSON file per batch under:

- `quests/` — quest definitions
- `items/` — item definitions
- `locations/` — location definitions
- `dialogue/` — NPC dialogue trees

Each file is a JSON **array** of records. See the schema reference in the bot store (`FORMAT.md`) and runtime validation in `lib/content/authored/`.