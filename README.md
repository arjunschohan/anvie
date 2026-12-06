# RRS Community Portal

Member register, community directory and (later) business directory for
**Rajasthan Rajput Sangh (Regd.), Bengaluru**.

- What we are building and why: [`docs/SPEC.md`](docs/SPEC.md)
- Decisions since then: [`docs/decisions.md`](docs/decisions.md)
- Set up accounts and a development computer: [`docs/setup.md`](docs/setup.md)
- Rules, commands and conventions for contributors (and AI assistants): [`CLAUDE.md`](CLAUDE.md)

Quick start (after [`docs/setup.md`](docs/setup.md) Part B):

```bash
pnpm install
cp .env.example .env.local
pnpm db:start
pnpm dev
```

Member data is private. Never commit the workbook, photos, or any `.env.local` file.
