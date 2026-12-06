# kommit-backend

API backend de Kommit, en Node.js + TypeScript (Express, Prisma/Postgres), géré avec pnpm.

## Arborescence

```
kommit-backend/
├── .claude/
│   ├── CLAUDE.md      # ce fichier
│   ├── rules/         # règles du projet (architecture, fichiers, imports, tests…)
│   └── skills/        # skills du projet
├── .vscode/
├── src/               # code de l'API (découpage par couche, cf. rules/architecture-backend.md)
├── .nvmrc             # Node 24
├── package.json
├── tsconfig.json      # typecheck (src + config Vitest)
├── tsconfig.build.json
└── vitest.config.ts
```
