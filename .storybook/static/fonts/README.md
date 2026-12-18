# Storybook-only fonts

Files here are served by Storybook at `/fonts/…` (see `staticDirs` in `.storybook/main.ts`). They are
**not** part of the npm package: `scripts/build.mjs` only copies files under `src/` into `dist/`.

| File                 | Font                            | Licence                   |
| -------------------- | ------------------------------- | ------------------------- |
| `Boska-Medium.woff2` | Boska 500 (Indian Type Foundry) | ITF Free Font License 2.0 |

- Commit the **original, unmodified** `Boska-Medium.woff2` from the licensed Drive folder (no subsetting
  or conversion). Expected SHA-256: `a9e390c3084d65f39c102889ecf80ed4c6637f2a37838d3cf30f3b7f87a7a7fa`.
- Keep it here only while the repository is **private**. The FFL forbids making Boska available through a
  public repository or server. The hosted Storybook stays behind Cloudflare Access for the same reason.
- Without the file, Storybook declares no Boska face and headings use the theme's serif fallback.
