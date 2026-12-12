# MindTrace

MindTrace is a browser puzzle adventure for introductory C++. Walk through a program one decision at a time, check the live state, and use contextual feedback to recover from a mistaken step.

## Play locally

Use Node 22.24.0 (see [.nvmrc](.nvmrc)).

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173/ConstructED/`. Choose a world, then a trial. **Loopwood Forest** offers Basic For, Advanced For, While and Do-While Loops in the same forest room. **Recursive Depths** offers Basic Recursion.

Focus the room and move with WASD or the arrow keys. Press E or Space beside a marked object. The visible direction and action buttons also work with touch, a mouse or the keyboard. Escape pauses the room. Sound starts muted.

Each trial starts with a discovery challenge and an adaptive practice challenge. The practice checkpoint lets you start the three-question C++ assessment or practise again with fresh traces in the same trial. Cycle records and question history are saved in this browser. The learning report can also be exported as JSON.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

The browser suite serves the production build. Use `npm run preview` to serve it for manual play. The default Pages base is `/ConstructED/`, matching this repository. Set `MINDTRACE_BASE=/` at build time for a root-site deployment. The repository includes a Pages workflow. This milestone was verified locally.

## Implementation

- `src/engine` computes bounded C++ execution traces in pure TypeScript.
- `src/engine/concepts` registers trial entry, config validation, practice candidates, applicable skills and assessment content.
- `src/session` accepts committed actions, checks revisions and owns the two-challenge lifecycle and evidence log.
- `src/learning` defines misconception rules, ranks unresolved evidence, selects one equivalent practice trace, and grades held-out questions.
- `src/game` uses one Phaser scene for grid movement, collision, object interaction and feedback across both rooms.
- React renders the world picker, code, live state and equivalent controls. The canvas and the action buttons submit through the same session controller.

The current milestone covers loops and recursion. The practice generator keeps the same control-flow structure and validates each selected task against its learning target and the held-out assessment bank. Harder fixtures remain available to the engine tests. Pointers, question import, public deployment and learner evaluation remain release work.

[World selection](docs/screenshots/worlds.png) · [Loopwood Forest](docs/screenshots/loopwood.png) · [Recursive Depths](docs/screenshots/recursion.png) · [Boundary repair](docs/screenshots/loopwood-repair.png) · [Narrow screen](docs/screenshots/narrow.png)

[Discovery checkpoint](docs/screenshots/practice-loop-boundaries.png) · [Assessment on a narrow screen](docs/screenshots/transfer-narrow.png) · [Learning report](docs/screenshots/report-loops.png)

[Build specification](BUILD.md) · [Design system](DESIGN.md) · [Asset manifest](docs/ASSET_MANIFEST.md) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [Milestone verification](docs/EVALUATION.md) · [Implementation references](docs/LEARNING_REFERENCES.md)
