# MindTrace

MindTrace is an adaptive C++ learning adventure for beginners. Trace what a program does one decision at a time, practise a difficulty shown by your choices, then apply the same concepts to new code. The homepage’s Start learning action leads to the concept chooser.

## Play locally

Use Node 22.24.0 (see [.nvmrc](.nvmrc)).

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173/MindTrace/`. Choose one of four worlds and sixteen trials.

| World | Trials |
| --- | --- |
| Loopwood Forest | Basic For, Advanced For, While, Do-While, Nested Loops, Break & Continue |
| Recursive Depths | Basic Recursion, Advanced Linear Recursion, Tail Recursion, Branching Recursion |
| Array Ruins | Array Indexing, Array Traversal, Array Modification |
| Memory Vault | Addresses & Dereferencing, Pointer Reassignment & Aliasing, References & Parameter Passing |

Personal Quests accepts short C++ snippets or `.cpp` files. A browser-local parser suggests practice stages for supported syntax, and you choose which stages to save. The stages use authored examples. See [supported forms and limits](docs/PERSONAL_QUESTS.md).

**Play your code** offers exact play for supported C++ in one RPG room. The browser validates and traces the submitted program, then uses observed decisions to select fresh authored practice and a separate assessment when available. **Practise concepts** remains the fallback. Your source and trace stay in the tab. Saved progress contains a source-free summary. [Supported syntax and limits](docs/PERSONAL_QUESTS.md#personal-quests-v3) · [Local verification](docs/EVALUATION.md#personal-quests-v3--custom-quest-engine)

**Next approved refinement (not yet implemented):** [Personal Quests V3.1](BUILD.md#32-personal-quests-v31--learning-experience-and-journal-integration-approved-normative-amendment) improves quest creation, adds three verified one-click example adventures, clearer evidence-linked practice explanations and a dedicated Personal Quests view in the Adventurer’s Journal. Actionable rejection guidance and reviewed diagnostic coverage follow after core UX verification. Existing supported C++ syntax and source-free privacy remain unchanged.

Focus the room and move with WASD or the arrow keys. Press E or Space beside a marked object. The visible direction and action buttons also work with touch, a mouse or the keyboard. Escape pauses the room. Music and sound effects default to on for fresh browsers and can be controlled separately. Saved settings take precedence. Independent assessment is silent.

Each trial starts with a discovery challenge and an adaptive practice challenge. The six Array Ruins and Memory Vault trials offer three program structures each. Returning play and replay favour a fresh structure, while practice prioritises the actual difficulty shown in Discover. The practice checkpoint lets you start a three-question C++ assessment or practise again. Array and memory assessments use separate code templates. Cycle records and question history are saved in this browser. The learning report can also be exported as JSON.

## Verification

```sh
npm run lint
npm test
npm run build
npm run test:e2e -- e2e/expansion.e2e.ts e2e/journal.e2e.ts e2e/trials.e2e.ts e2e/quests.e2e.ts
```

The browser suite serves the production build. Use `npm run preview` to serve it for manual play. The default Pages base is `/MindTrace/`. Set `MINDTRACE_BASE=/` at build time for a root-site deployment. GitHub Actions runs the full regression before deployment. See the [local results and pending checks](docs/EVALUATION.md#four-world-expansion-and-personal-quests-v2).

## Implementation

- `src/engine` computes bounded C++ execution traces in pure TypeScript.
- `src/engine/concepts` registers trial entry, config validation, practice candidates, applicable skills and assessment content.
- `src/session` accepts committed actions, checks revisions and owns the two-challenge lifecycle and evidence log.
- `src/learning` defines misconception rules, ranks unresolved evidence, selects one equivalent practice trace, and grades held-out questions.
- `src/game` uses one Phaser scene for grid movement, collision, object interaction and feedback across all four rooms.
- React renders the world picker, code, live state and equivalent controls. The canvas and the action buttons submit through the same session controller.

The practice generator validates fresh variants against their learning target and the held-out assessment bank. The Journal shows trial evidence and quest progress. Set `MINDTRACE_CXX` to a C++17 compiler path to run the trusted native fixtures with the unit suite.

[World selection](docs/screenshots/worlds.png) · [Loopwood Forest](docs/screenshots/loopwood.png) · [Recursive Depths](docs/screenshots/recursion.png) · [Boundary repair](docs/screenshots/loopwood-repair.png) · [Narrow screen](docs/screenshots/narrow.png)

[Discovery checkpoint](docs/screenshots/practice-loop-boundaries.png) · [Assessment on a narrow screen](docs/screenshots/transfer-narrow.png) · [Learning report](docs/screenshots/report-loops.png)

[Educational positioning and verification](docs/EVALUATION.md#educational-positioning-and-judge-ready-ux) · [Question family coverage and verification](docs/EVALUATION.md#scalable-question-families-and-adaptive-learning) · [Build specification](BUILD.md) · [Design system](DESIGN.md) · [Asset manifest](docs/ASSET_MANIFEST.md) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [Milestone verification](docs/EVALUATION.md) · [Implementation references](docs/LEARNING_REFERENCES.md)
