# MindTrace — ConstructEd 2026 Prototype Build Specification

**Status:** Approved product direction; implementation specification v1.1 — Adaptive Engine V2 amendment (two-challenge, research-informed adaptive learning)  
**Date:** 12 December 2026 (Singapore time)  
**Primary audience:** Developers and coding agents building the prototype  
**Product:** MindTrace — Play the logic. Understand the code.  
**Target:** ConstructEd 2026 software prototype, not a production learning platform  
**Runtime operating budget:** S$0 for the core demo  
**Canonical file:** `BUILD.md` at repository root

---

## 0. How to use this document

This is the first source of truth for product behaviour, scope, architecture, educational correctness, art direction, acceptance tests and release readiness. Implement the required features in order. Do not reinterpret the product as a generic quiz, AI chat application, platformer, or broad educational marketplace.

- **MUST**: required for the specified release unless the explicit scope-cut rule applies.
- **SHOULD**: implement after the core works, unless it compromises quality or schedule.
- **MAY**: optional; never block the release.
- **P0**: release-critical; **P1**: next priority; **P2**: deferred.
- Example code and JSON in this document specify contracts and expected behaviour; they are not claims of existing implementation.
- Keep `BUILD.md` updated whenever the team explicitly changes a decision. Record what changed and why. Prefer changes to this file over conflicting ad hoc prompts. Add lower-level implementation notes elsewhere without contradicting this file.
- A coding agent must inspect the repository first, preserve completed working features, implement incrementally, run tests/builds, and report actual results. Never claim that untested functionality works. Do not replace real behaviour with mock screens, fabricated metrics or a prerecorded demo.

### Revision history

**15 December 2026 — Educational Positioning and Judge-Ready UX; default-on sound effects (approved; implementation pending).** §30 refines the existing homepage, trial picker, discovery checkpoint, learning report and compact About content to communicate MindTrace’s educational purpose, adaptive learning cycle and actual evidence. Preserve all sixteen trials, game mechanics, adaptive/evidence rules, art, typography and local persistence. §26.3 now specifies both music and SFX enabled for fresh preferences, retaining saved explicit choices and silent assessment/quiet-state policy. E79–E83 and existing A01–A05 apply under §28.8. This is the final planned presentation milestone before learner testing, except for evidence-driven fixes. No new dependencies, fabricated findings or guarantee of judging results.

**15 December 2026 — Compact homepage refinement (approved; implementation pending).** Within existing §30.2/E79, reduce visible copy, use a compact connected Discover → Practise → Assessment flow, and bring playable worlds forward. Preserve existing visual identity, routes, learning policy and audio amendment. Layout and copy targets require actual verification; no new milestone or dependencies.

**15 December 2026 — Personal Quests V3 / Custom Quest Engine (implemented locally; release gates pending).** §31 adds exact play for a bounded C++ subset using the existing browser worker and one shared Phaser room. JSCPP did not meet the reference and frame requirements. The bounded Tree-sitter interpreter was checked against trusted C++17 fixtures. V2 remains the concept-practice fallback. See the recorded [verification and release limitations](docs/EVALUATION.md#personal-quests-v3--custom-quest-engine).

**15 December 2026 — Personal Quests V3.1 / Learning Experience and Journal Integration (implemented locally; release checks pending).** §32 prioritises a purpose-first quest creator, verified one-click example adventures, meaningful Personal Quests Journal history, and explicit evidence-to-practice explanations. P1 adds actionable rejection feedback and expands reviewed diagnostic coverage only where existing practice and independent assessment support it. No new syntax/runtime, worlds or dependencies. Continue learner evaluation in parallel; preserve V3 and V2. E91–E97 under §28.8.

**15 December 2026 — Question-family refinement baseline.** The §29 implementation is present on main at 3bbc6cd8d25a99b708670137d11ebb8d4a61b051; [GitHub Actions run 49238937152](https://github.com/kang889/MindTrace/actions/runs/49238937152) succeeded. See [recorded local verification](docs/EVALUATION.md#scalable-question-families-and-adaptive-learning) for six refined trials, native fixtures, family coverage and assessment/diagnosis checks. Physical-device and learner evaluation remain pending. Do not interpret technical tests as learning outcomes.

**14 December 2026 — Scalable Question Families and Adaptive Learning Refinement (approved; implementation pending).** §29 adds structural gameplay variation on replay, misconception-targeted family selection, distinct contextual confirmation, and dedicated held-out transfer assessments for the six Array Ruins/Memory Vault trials. Extend the existing registry and deterministic Adaptive Engine V2, preserve all sixteen registered trials and historical learning records, and keep the two-challenge/three-item cycle. Shared contracts must support other worlds without trial-specific selection branches. No additional dependencies or worlds. Continue §16 learner evaluation independently; E72–E78 and §28.8 govern verification.

**14 December 2026 — Four-world implementation baseline.** The sixteen-trial expansion is present on main (f2b5753fd83be7561e977053d3c1c705ba06c899); its GitHub Actions run 49229122413 completed successfully. Local technical and authored 46-snippet matcher results are recorded in [EVALUATION.md](docs/EVALUATION.md#four-world-expansion-and-personal-quests-v2). The subsequent Array/Memory map-art refinement is preserved. Learner outcome and physical-device evidence remain pending; §29 is a new approved refinement, not a claim of educational effectiveness.

**14 December 2026 — Four-world expansion and Personal Quests V2 (approved; implementation pending).** §28 approves a shared integration foundation, broader C++ matching, Array Ruins (three trials), Memory Vault (three trials, extending §9), and two additional Loopwood trials. Target 16 complete trials across four worlds; preserve the eight shipped trials and the pilot/release gates. §28 also supersedes mandatory full local E2E runs with targeted development verification and full GitHub Actions regression before merge/deployment. No implementation or learning outcomes claimed.

**14 December 2026 — First-time Adventurer's Guide and readable learning reports (implemented locally; follow-up usability testing pending).** §27 adds a first-room instruction poster over the live room and clearer evidence-grounded report/journal wording with reviewed "What to practise" rules. Learning engine, statuses, scoring and stored report schema are unchanged; the progress schema gains one additive boolean. E60–E63 and the automated part of E64 pass locally; the E64 learner session is not yet run. [Verification](docs/EVALUATION.md#first-time-adventurers-guide-and-readable-reports)

**14 December 2026 — First-time Adventurer's Guide and readable learning reports (approved).** §27 responds to two early usability findings with a first-room instruction poster and clearer evidence-grounded report/journal wording. P0 before further user testing; preserve existing learning logic and add E60–E64.

**13 December 2026 — Learning-Aware Audio implemented locally.** §26 covers the shared Howler.js manager, optional soundtracks, quiet corrective feedback, silent assessments and one-shot completion cues. [Asset provenance](docs/ASSET_MANIFEST.md#learning-aware-audio) · [Verification and pending listening checks](docs/EVALUATION.md#learning-aware-audio)

**12 December 2026 — Personal Quests / Question-to-Trial v1 (implemented locally).** §24.7 promotes browser-local C++ source analysis to the next milestone. Pasted code and local .cpp files only; identify concepts, preview a personalised set of existing trials, then run the same adaptive learning cycle. No exact simulation, arbitrary execution, LLM, OCR, PDF or new language implementation. Preserve stable pilot build and continue evaluation in parallel.

**12 December 2026 — Adventurer's Journal implemented locally.** Section 24.6 describes the RPG-style My Learning view. It uses existing art, trial metadata, the Feedback Registry and saved learning evidence. The [evaluation record](docs/EVALUATION.md#adventurers-journal) tracks E42 and the pending learner pilot. Section 24.7 reserves Personal Quests for future question-derived journeys.

**12 December 2026 — Beginner-friendly feedback refinement implemented locally.** Section 11.2a applies to all eight registered trials in Loopwood Forest and Recursive Depths. The shared presentation layer explains gameplay steps, practice selection and report evidence. The [evaluation record](docs/EVALUATION.md#beginner-friendly-feedback) covers the technical checks and the planned learner pilot.

**12 December 2026 — Recursive Depths expansion (approved; implementation pending).** Section 25 defines Advanced Linear Recursion, Tail Recursion and Branching Recursion using the existing registry, dungeon and Adaptive Engine V2. Extend invocation semantics and validated learning content, not game infrastructure. Preserve all five existing trials. Defer mutual recursion, memoisation, backtracking, profile, question import and new worlds.

**12 December 2026 — Concept Trial System.** The Concept Registry separates world presentation from trial semantics. Loopwood offers Basic For, Advanced For, While and Do-While. Recursive Depths offers Basic Recursion. Section 24 governs trial scope and the typed request boundary. See [trial verification](docs/EVALUATION.md#concept-trial-system).

**12 December 2026 — Adaptive Engine V2.** Preserve two challenges per cycle, optional replay, three final assessment questions, existing worlds and S$0 runtime. Supersede current-entry-only targeting, selected-target-only verification and fixed A/B product assessment with cumulative evidence, unresolved-gap selection, discriminating generation, continuous verification and personalised assessment. See §23 for the contract and [V2 verification](docs/EVALUATION.md#adaptive-engine-v2).

**12 December 2026 — Learning checkpoints.** Show a discovery recap after Challenge 1 and a practice recap after Challenge 2. Start the assessment only when the learner chooses it. Learners can optionally start a separate, fresh two-challenge cycle within the same world before assessment.

**12 December 2026 — Results refinement.** The learning report leads with the independent assessment and gives each concept one student-facing status. It distinguishes earlier mistakes from unresolved evidence and omits recommendations and learning pathways. Gameplay selection and detailed internal evidence remain unchanged.

**v1.1 — Two-challenge adaptive learning**

- Supersedes v1.0's mandatory third gameplay milestone and automatic extra repair variants. A standard session has exactly two gameplay **challenges** (entry and adaptive practice), then the existing three-item independent transfer assessment. A recursion challenge may contain several physical stack-frame rooms; these do not count as additional learning challenges.
- Preserves the existing game architecture, topic scope, C++ semantics, art direction, assessment fixtures and free static deployment. Harder families remain documented for test coverage and future enrichment, not an additional stage in this release.
- Formalises model-tracing-inspired tutoring, skill/evidence mapping, scaffolded feedback, deterministic adaptive practice and independent near-transfer assessment, informed by the sources in §22. The selection rules and thresholds are prototype design choices, not validated cognitive models.
- Current implementation priority: integrate adaptation end to end for the existing Loops and Recursion vertical slices; do not start Pointers until both pass the revised Phase 2 gate. Existing implementation is reported by the team, not independently inspected in this revision.

### 0.1 Established decisions and superseded proposals

| Decision | Final specification |
|---|---|
| Subject | Introductory C++ programming; not all subjects |
| Target concepts | Existing Loops and Recursion; approved expansion to Arrays, Pointers/References and additional loop trials (§28). Expose only verified trials. |
| Camera/game | Top-down, four-directional pixel-art puzzle adventure; **not** a side-scrolling platformer |
| User journey | Topic selection → Discover and recap → Practise and recap → Assessment → report. The practice recap also offers a fresh Discover cycle. |
| Errors | Distinguish conceptual decisions from physical movement; only conceptual mistakes inform diagnosis |
| Learning | Game mechanics embody code semantics; no monster-killing to unlock unrelated quizzes |
| Content | Curated entry challenges, deterministic procedural variants and authored misconception-specific repairs |
| Art | Same protagonist, tile scale, perspective, UI and asset family across worlds; differing environments and palettes |
| Budget | Static browser application with no mandatory model, database, server, subscription or credentials |
| Submission | Narrow, polished, reproducible demo; do not claim full C++ support |

### 0.2 Implementation defaults introduced in this specification

The team did not previously choose every technical detail. This document resolves them as defaults: grid-based movement, desktop-first controls with accessible on-screen alternatives, 20×12 logical room grids, a React-owned session controller, a bounded deterministic simulator, two gameplay challenges per selected trial, seeded variants, local progress storage, and a three-item independent transfer test. These choices are implementation guidance, not empirical claims about learning. Future browser-local question analysis is P2 (§24); no import feature until implemented. Screenshot/PDF import and arbitrary code execution are excluded. Pointers remain the third target world; the explicit scope-cut rule protects the two-world minimum. These defaults supersede earlier mockups that used gravity, jumping, AI-first generation or a quiz before entering the game.

## 1. Product definition

### 1.1 Problem and users

A novice can memorise syntax and recognise answers yet fail to predict execution of unfamiliar code. Loops, recursive calls and pointers create invisible state changes: students must reason about a condition, a stack frame or an address without seeing it. Conventional exercises often tell students whether an answer is wrong without identifying which execution rule they misunderstood.

Primary users: first-year university/polytechnic or equivalent introductory computing students who have encountered basic C++ syntax. Secondary users: tutors who want an additional conceptual practice tool. The prototype is not a substitute for instruction and does not diagnose medical/psychological traits, grade students for their institutions, or teach all C++.

**One-sentence proposition:** MindTrace turns programming semantics into playable environments, detects evidence of faulty mental models from intentional decisions, repairs those misconceptions through gameplay, and checks independent application to unseen code.

**Design pillars:**

1. **Play the logic:** each required action models a real execution operation, not arbitrary trivia.
2. **Diagnose before correcting:** distinguish an accidental input, calculation mistake and suspected conceptual misunderstanding.
3. **Repair in context:** show the causal consequence of the actual decision; let the learner correct it in the same game.
4. **Adapt meaningfully:** generate a fresh challenge targeting the same rule at comparable difficulty; reserve structural difficulty increases for future enrichment.
5. **Verify transfer:** conclude with different, unassisted, non-game programming questions. Completion is not equivalent to mastery.
6. **Remove friction:** launch directly in a browser without registration, installation, payment or API keys.

### 1.2 ConstructEd alignment and evidence

The event asks entrants to improve understanding and help learners overcome barriers or explore knowledge differently. The reproduced event listing gives the following approximate weights; they are not guaranteed judging scores. The official page and rules take precedence.

| Criterion | Weight | Build evidence | Submission evidence |
|---|---:|---|---|
| Educational problem | 30% | Explicit misconception library and target learner | Student interviews, anonymised examples, relevant research |
| Creativity and originality | 25% | Code-driven world mechanics, diagnosis and adaptive repair | Screen recording showing that changing code changes decisions and that error type changes the repair |
| Solution/prototype quality | 25% | Public, usable, visually cohesive, tested experience | Live demo, repo, test summary, known limitations |
| Evaluation/planning | 20% | Independent transfer items and local result export | Pilot method, actual results, caveats, next steps |

The thematic tracks (diagnosis, explanation/exploration, support) are guidance rather than separate award categories. A project write-up is required according to the reproduced listing; public code, live prototype and short video are recommended for this software submission. No runtime LLM is required by the available event description. Confirm official eligibility, rules, submission date/time and disclosure requirements before submitting. Do not make claims of being first-ever, proven educational effectiveness or guaranteed winning odds.

## 2. Scope, release priorities and constraints

### 2.1 Required features

| Priority | Feature | Completion condition |
|---|---|---|
| P0 | Landing and topic selection | No signup; select an available topic within two interactions |
| P0 | Shared top-down room engine | Movement, collision, interactable objects, gates, transitions, code/HUD sync |
| P0 | Loopwood Forest | Loop conditions, updates and accumulator logic, adaptive sequence, transfer assessment |
| P0 | Recursive Depths | Base case, frame calls, return accumulation, LIFO unwinding, adaptive sequence, transfer assessment |
| P0 | Concept Trial System | Registry and trial picker, existing basic trials, advanced for, while and do-while (§24) |
| P1 | Recursive Depths expansion (next milestone) | Advanced linear, tail and branching recursion; §25 gates |
| P1 | Adventurer's Journal | Read-only My Learning across eight trials (§24.6 and E42) |
| P1 / later | Additional loop trials | Break/continue and bounded nested loops; defer until explicit scope review |
| P2 / later | Memory Vault | Pointer semantics, adaptive sequence and transfer assessment; not a core dependency |
| P0 | Diagnostic and repair system | First mistake captured, contextual confirmation, targeted explanation, retry, new challenge |
| P0 | Procedural content | Same runtime handles new valid seeds and selects variants based on mistakes |
| P0 | Results | Evidence-based per-concept progress, unassisted transfer score, retry controls |
| P0 | Deployment | Public static site and documented reproducible build |
| P0 | Evaluation | Instrumentation/export, pilot protocol, real findings or explicit statement that pilot is incomplete |
| P1 | Polish enhancements | Learning-Aware Audio (§26), subtle transitions, additional curated fixtures, accessibility refinements |
| P1 | Personal Quests / Question-to-Trial v1 | Local C++ parser, conservative concept matching, confirmed trial itinerary and quest-linked progress (§24.7); optional for minimum release |

**Target release:** two polished worlds and core trials in §24. Pointers is optional later. **Minimum release:** Loops and Recursion polished with full diagnostic and transfer workflows; disclose omitted planned trials. If time is insufficient, hide Memory Vault from normal selection (or show a clearly marked unavailable preview with no play CTA) and disclose its status. Do not ship an empty, broken or shallow third world just to claim breadth. Never cut diagnosis, repair or independent assessment to add more topics.

### 2.2 Explicit exclusions

No arbitrary C++ compiler, code execution sandbox, unbounded/arbitrary nested loops (bounded authored nested loops later under §24), general recursion, pointer arithmetic, dynamic allocation, dangling pointers, null dereference, undefined behaviour demonstrations, multi-subject support, AI chatbot, online accounts, cloud database, server, leaderboard, multiplayer, payments, inventory economy, combat engine, skill trees, elaborate world exploration, custom asset pipeline, or LLM dependency. No full mobile-native app. No mandatory free-tier APIs that could stop working during judging. Do not implement all permutations of C++ syntax.

### 2.3 Functional budget

Each selected trial has two gameplay challenges per practice cycle (entry and adaptive practice). After the practice checkpoint, the learner can start three independent transfer items or choose another two-challenge cycle in the same world. Aim for a complete 3–5 minute run by a familiar desktop user (design target, not measured). Within-challenge repair attempts may extend the run; no third challenge or automatic extra repair rooms. A short judge demo can show one meaningful error and one adapted variant in 90–150 seconds. Use small room layouts, instant local computation and reusable templates. Prioritise gameplay and clarity over decorative pages.

## 3. Technology stack and setup

| Layer | Choice | Reason |
|---|---|---|
| App | React + TypeScript (strict) | Typed UI, maintainable state and routing |
| Game | Phaser **3.x** with Canvas/WebGL auto renderer | Official React/Vite integration; sprites, tilemaps, input, transitions |
| Bundler | Vite | Fast local iteration; static output |
| Styling | Tailwind CSS + shared CSS design tokens | Consistent responsive shell; use CSS variables for game/UI theme |
| Navigation | React Router hash routing | Static Pages deep links without server rewrites |
| Logic | Pure TypeScript | Deterministic semantics, tests, no inference latency |
| Validation | Zod or small explicit discriminated-union validators (choose one) | Reject invalid configs before rendering; do not use both unnecessarily |
| Data | Authored TypeScript/JSON templates + localStorage | Offline session progress after load; no backend |
| Tests | Vitest; Playwright for a small browser smoke suite | Verify logic plus actual flows |
| Art/audio | Ninja Adventure asset pack (CC0) | Cohesive free 16×16 sprites/tiles/audio |
| Deployment | GitHub Pages from public repository + Actions | Free static hosting for the intended use |

Use the official Phaser React TS template as the starting point: https://github.com/phaserjs/template-react-ts . Pin Phaser to a compatible 3.x version and commit the exact generated `package-lock.json`. Avoid switching to Phaser 4 or a different engine without an explicit decision. Choose Node 22 LTS (22.12+ for newer Vite versions), document the actual version in `.nvmrc` and `package.json` engines; check all dependency peer compatibility during setup. Use a compatible Tailwind integration following its installed major version rather than mixing v3 and v4 instructions. Remove starter demo assets, scenes, unnecessary telemetry/build-log network hooks if present, and placeholder copy. No remote runtime CDN dependencies.

```sh
# Starting from an empty project directory, use the template's actual setup steps.
# If a repo already exists, inspect it and integrate rather than overwriting it.
npm install
npm run dev
npm run typecheck
npm run lint
npm run test
npm run build
npm run preview
```

Define scripts: `dev` = `vite`, `typecheck` = `tsc --noEmit` (or project references equivalent), `lint` = ESLint, `test` = `vitest run`, `test:watch` = `vitest`, `test:e2e` = Playwright, `build` = typecheck + Vite build, `preview` = `vite preview`. CI uses `npm ci`, not an unpinned fresh install. No `.env` required to play. Do not include keys in source or `VITE_*` variables. Store licences/credits in `THIRD_PARTY_NOTICES.md`. Software dependency versions are intentionally resolved and locked at implementation, not invented here.

## 4. System architecture

```mermaid
flowchart TD
    U[React shell: topic picker / HUD / report / assessment] --> S[Learning session controller]
    C[Curated seeds and parameter templates] --> G[Seeded variant generator]
    G --> V[Config and semantic validation]
    V --> E[Pure C++ subset semantic engine]
    E --> S
    S --> P[Phaser room renderer and input]
    P -->|Committed semantic intent| S
    S --> D[Diagnostic engine and evidence rules]
    D --> A[Repair selector / adaptive planner]
    A --> G
    S --> T[Independent assessment engine]
    T --> R[Evidence-based results]
    S --> L[Local progress and event log]
    L --> R
```

**Ownership rules:**

- `engine/` owns semantic truth, expected execution, validation and decision transitions. It imports no React, Phaser, browser APIs or storage.
- `learning/` owns misconception evidence, confirmation, repair selection, variant difficulty and independent assessment. It consumes semantic outcomes; no reliance on sprite coordinates.
- `session/` owns the canonical current state and lifecycle. It is the sole writer of semantic and learning state during a run. A pure reducer or state machine plus an orchestration layer is sufficient; do not add Redux unnecessarily.
- `game/` renders a world and converts movement/interactions into **intent events**. Phaser cannot directly update variables, unlock progression, award mastery or calculate correct answers. World objects reflect canonical session state.
- React renders the interface, accessible controls, assessment form and results. It uses the same commands as Phaser for semantic interactions. The game instance is mounted once for the play route, not recreated on each state update.
- `content/` stores original authored C++ templates, misconception-specific text, maps, and fixed tests. Generate code, highlighted line IDs and semantic model from the same config to avoid divergence.
- `storage/` serialises bounded versioned progress and exports voluntary pilot data. It is optional to core operation: storage errors cannot prevent gameplay.

### 4.1 Repository layout

```text
MindTrace/
├── BUILD.md                     # this source of truth
├── README.md                    # install, run, demo link, scope
├── THIRD_PARTY_NOTICES.md        # asset and dependency credits
├── package.json
├── package-lock.json
├── .nvmrc
├── .github/workflows/deploy.yml
├── public/assets/
│   ├── common/                  # protagonist, UI, shared effects
│   ├── loopwood/                # selected forest sprites/tiles
│   ├── recursion/               # selected dungeon sprites/tiles
│   ├── memory/                  # selected vault sprites/tiles
│   └── audio/                   # short, selected licensed tracks/SFX
├── src/
│   ├── app/                     # router, theme, top-level shell
│   ├── pages/                   # Home, Topics, Play, Transfer, Results
│   ├── components/              # CodePanel, StateInspector, FeedbackPanel, controls
│   ├── session/                 # reducer, controller, event contracts, selectors
│   ├── engine/
│   │   ├── types.ts
│   │   ├── rng.ts               # deterministic seeded PRNG
│   │   ├── validate.ts
│   │   ├── generate.ts          # code + semantic steps + room spec
│   │   ├── loops.ts
│   │   ├── recursion.ts
│   │   └── pointers.ts
│   ├── learning/
│   │   ├── misconceptions.ts
│   │   ├── diagnose.ts
│   │   ├── repairs.ts
│   │   ├── adaptive.ts
│   │   ├── assessment.ts
│   │   └── mastery.ts
│   ├── content/
│   │   ├── loops.ts
│   │   ├── recursion.ts
│   │   ├── pointers.ts
│   │   ├── maps.ts
│   │   └── assessmentForms.ts
│   ├── game/
│   │   ├── GameHost.tsx
│   │   ├── bridge.ts
│   │   ├── config.ts
│   │   ├── scenes/              # Boot, Room
│   │   ├── entities/            # Player, Interactable, Gate, FX
│   │   ├── world/               # grid, occupancy, rendering, theme manifest
│   │   └── input/               # keyboard, interact, movement filtering
│   ├── storage/                 # schema, version, local progress, export
│   └── styles/                  # shared design tokens, global CSS
├── tests/                       # engine, learning, storage, generator
├── e2e/                         # browser acceptance tests
└── docs/
    ├── EVALUATION.md            # protocol and actual findings
    ├── DEMO_SCRIPT.md
    └── ASSET_MANIFEST.md
```

## 5. Core data contracts and state machine

### 5.1 Typed level specification

Use a discriminated union, not free-form generated source code. All numeric values are safe integers. `seed` is an unsigned 32-bit integer. Stable IDs distinguish template, variant, skill and decision. Only approved factories may create configurations. Example contract (names may be refactored consistently):

```ts
type Topic = 'loops' | 'recursion' | 'pointers';
type Difficulty = 1 | 2 | 3;
type Skill = 'L_BOUND' | 'L_STOP' | 'L_UPDATE' | 'L_ACCUM'
           | 'R_BASE' | 'R_CALL' | 'R_RETURN' | 'R_LIFO'
           | 'P_ADDRESS' | 'P_DEREF' | 'P_REASSIGN' | 'P_ALIAS';
type Base = { schemaVersion: 1; templateId: string; variantId: string;
              seed: number; difficulty: Difficulty; targets: Skill[] };
type LoopConfig = Base & { topic: 'loops'; start: number; bound: number;
  compare: '<' | '<=' | '>' | '>='; step: number; initialSum: number };
type RecursionConfig = Base & { topic: 'recursion'; n: number; base: 0 | 1;
  baseValue: number; combine: 'add' | 'multiply' };
type PointerConfig = Base & { topic: 'pointers'; a: number; b: number;
  ops: PointerOp[] };
type PointerOp =
  | { kind: 'bind'; ptr: 'p' | 'q'; cell: 'a' | 'b' }
  | { kind: 'copy'; dest: 'p' | 'q'; source: 'p' | 'q' }
  | { kind: 'read'; ptr: 'p' | 'q' }
  | { kind: 'write'; ptr: 'p' | 'q'; value: number }
  | { kind: 'incrementValue'; ptr: 'p' | 'q'; delta: number };
type LevelConfig = LoopConfig | RecursionConfig | PointerConfig;
```

No semantic operation executes user-supplied code. The supported subset is intentionally modelled, not general C++. Pointer addresses are symbolic `A` and `B` for distinct memory cells, never actual numeric process addresses. Recursion always moves `n - 1` toward its base; no branching recursion. All declared C++ examples must be well-defined and match the simulator.

### 5.2 Decision and state contract

```ts
type Choice = { id: string; label: string; payload: string | number | boolean };
type Decision = { id: string; lineId: string; skill: Skill;
  prompt: string; options: Choice[]; expectedChoiceId: string;
  distractorTags: Record<string, string>; explanationKey: string };
type Intent = { runId: string; variantId: string; decisionId: string;
  revision: number; choiceId: string; source: 'world' | 'accessible-control' };
type Outcome = { correct: boolean; decisionId: string; skill: Skill;
  mistakeTag?: string; nextState?: SemanticState; explanationKey?: string };
```

`SemanticState` is a discriminated union: loops track phase, `i`, `sum`, iterations; recursion tracks explicit frames, pending operation and returned child value; pointers track cells, pointer bindings, operation index and optional read result. Include state revision and stable code-line IDs. Keep expected answer fields inside engine/controller, never expose them through highlighted correct options before a decision. They are not security secrets in a static site; this is self-guided learning, not secure examination software.

`evaluateIntent(state, decision, intent)` must reject stale IDs, invalid choices and already-consumed events. Wrong decisions leave semantic state unchanged. Only correct committed decisions advance it. Animations are consequences of the result, not the source of semantic truth. Store previous and current snapshots for feedback. An interaction outside the currently valid action set is not automatically a misconception; show context without scoring.

### 5.3 Run state machine

```mermaid
stateDiagram-v2
    [*] --> Orient
    Orient --> Play: movement / interact tutorial complete
    Play --> Play: correct semantic decision
    Play --> Confirm: incorrect committed semantic decision
    Confirm --> Repair: confirmation answered or skipped
    Repair --> Retry: explanation viewed
    Retry --> Play: corrected decision
    Retry --> Repair: repeated wrong choice
    Play --> DiscoveryCheckpoint: Challenge 1 complete
    DiscoveryCheckpoint --> Play: learner selects Start Challenge 2
    Play --> PracticeCheckpoint: Challenge 2 complete
    PracticeCheckpoint --> Orient: learner selects Practise again in a new cycle
    PracticeCheckpoint --> Transfer: learner selects Start final assessment
    DiscoveryCheckpoint --> Transfer: learner starts assessment when practice is unavailable
    Transfer --> Results: submit independent items
    Results --> [*]
```

Pause/resume is a UI overlay orthogonal to the state machine; no semantic transitions while paused. Exit/restart explicitly confirm loss of current run. `Confirm` never fires for invalid movements. During explanation and confirmation disable movement/interaction in the world; keyboard focus moves to the contextual panel. Resume the exact semantic step on retry. Prevent rapid E/Enter double submissions, stale callbacks after scene transitions and duplicate recording. On completion of a room, transition to the next semantic decision/room without repeating the orientation tutorial.

### 5.4 Session stages

1. **Orient:** same character and controls for all topics; no scored question or answer upfront. Walk to an unscored sign and press E, or click/tap equivalent. Show the code and objective but not the answer.
2. **Challenge 1 — Diagnose and repair:** curated entry seed. On first committed wrong answer, stop semantic progression immediately, investigate the reasoning, show contextual corrective feedback and retry the same step. Stay inside the game route.
3. **Challenge 2 — Targeted practice:** select exactly one new variant targeting the highest-priority actionable cumulative gap after Challenge 1. If no actionable gap remains, select a fresh parallel variant of equivalent difficulty (§23). If the error was ambiguous/refuted, target the broader skill without claiming a specific misconception. No pre-emptive hints or answer reveals. Verify the rule at discriminating first-attempt decisions. Errors within Challenge 2 receive the same contextual repair, but do not trigger another variant. See §11.3.
4. **Practice checkpoint and assessment:** show the practice focus, independent performance on the relevant new decisions, and first-try and assistance counts for both challenges. Offer `Start final assessment` as the primary action regardless of performance and `Practise again` as an optional fresh cycle. The assessment presents three held-out C++ questions with no game visualisation, answers or hints until all are submitted. One first submission per item.
5. **Results:** show independent assessment results, a session summary and one status per concept. Distinguish earlier gameplay mistakes from unresolved difficulties. Let the learner replay in a new session, choose another world or export progress locally.

**Hard cycle cap:** two gameplay variants per cycle, including entry. No third challenge, automatic extra repair variants or `harder` progression branch. A learner-initiated replay archives the previous cycle under its own run ID and starts another cycle at Challenge 1. Challenge 2 uses cumulative evidence from the linked same-trial replay chain, updated by the latest Challenge 1 (§23–24). Recursion's multiple physical stack-frame chambers belong to one variant. A retry of a semantic decision is not a new challenge. After two incorrect retries on the same decision, offer `Show me the correct step` (clearly assisted; still require explicit confirmation of the action). Never force retries or replay, auto-advance a wrong semantic choice or award independent evidence for guided steps. Allow voluntary exit with incomplete status. If bounded generation cannot deliver fresh practice, explain the limit and offer the assessment or exit. Do not silently repeat content within a replay cycle or substitute unrelated practice. No lives, health loss, timed penalty or account lock. Skip confirmation without upgrading diagnosis certainty.

## 6. Shared gameplay engine and interaction contract

### 6.1 Game space and controls

- Use a 20-column × 12-row logical grid; each tile is 16×16 source pixels, giving a 320×192 logical viewport. Render at integer scale (typically 2× or 3×) where space permits, letterbox rather than stretching, and use nearest-neighbour filtering (`pixelArt: true`, no antialias for sprites). Browser text remains normal-resolution and readable. Keep all critical interactions within one visible room; no minimap or camera chase needed in the MVP.
- Coordinates are zero-based `(x,y)` with top-left origin. Outer wall is blocked unless an explicitly interactive gate occupies it. Interior floor is walkable; decoration is noninteractive unless marked. No gravity, jumps, platforming, attack combos, real-time enemies or physics-based educational scoring.
- Implement grid-step movement (WASD or arrows) with a short 100–140 ms interpolation per tile, one move at a time. The room repeats a held direction on its own update loop. Releasing it allows the current tile step to finish and prevents another step in that direction. Use solid blocked-tile checks. Each interaction key press can commit at most once.
- E/Space interacts with a highlighted adjacent object (Manhattan distance 1). When multiple adjacent objects exist, use facing direction then stable nearest/ID ordering, with visible name. Clicking/tapping an object may select it when adjacent; nonadjacent click displays `Move next to this object`. Do not silently score a remote click. Alternative accessible controls may bypass movement while committing the same semantic choice via controller, so all learning is possible without precise navigation.
- A ready room handles movement and interaction from the gameplay page, including after a player uses a gameplay button. Focus the game frame when a room becomes ready, after restart and when play resumes after a dialog or feedback. Apply the same behavior to both worlds and quest trials. Tab can leave the frame, and focused buttons keep native Enter and Space activation. Arrow keys and Space prevent page scrolling when the room handles them. Escape opens pause and the dialog handles dismissal. Preserve shortcuts and editing. Clear held input on focus loss, tab visibility changes, scene transitions and exit. Disable room shortcuts during dialogs, feedback, checkpoints and assessments.
- Highlight valid interactables neutrally, not the correct answer. Use objects with equal salience and randomisable position for variants, so colour or left/right position cannot reveal the answer. A label identifies each choice. `E · Inspect`, `E · Choose`, `E · Activate` are contextual prompts. A gate may be opened only by accepted semantic state, never by the player's position alone.
- Render the semantic choices into objects or near-object panels (e.g. body/exit gates, numbered return runes, reference arrows). Arithmetic choices may be on labelled crystals/pedestals with a clear representation of the operation. Do not turn the entire room into conventional multiple-choice questions behind arbitrary gates; the selected object must be the operation/value involved in the code.
- Use a clear restart, pause, mute, help and exit action. Pause/resume retains all state. Restart shows confirmation and begins a fresh run with no false progress. Browser reload starts from topic/home unless a completed result is saved; in-progress resume is out of scope (display a warning before deliberately leaving).

### 6.2 Room templates

One `RoomScene` renders a `RoomSpec` containing tile layers, walkable mask, spawn, object IDs, positions, visual keys and semantic choice bindings. Define three layout families below. Coordinates are starter layout anchors; change geometry only if validation passes and educational mapping remains intact. Use actual art imported from the asset manifest; never assume upstream filenames.

| Room layout | Fixed anchors and mapping |
|---|---|
| Loopwood | Spawn (3,9), condition stone (9,6), body gate (14,4), exit gate (14,9), accumulator chest (8,3), update stone (5,5); paths reconnect through a loop-like corridor. |
| Recursive Depths | Spawn (3,9), argument pedestal (5,5), base altar (10,3), descend portal (14,4), return portal (14,9), combine runes (8–12,7). Reuse the room with different frame values and stack visual; transitions convey descent/return. |
| Memory Vault | Spawn (3,9), cells A/a (6,4) and B/b (13,4), pointer pedestals p (6,8), q (13,8), command/return station (10,9), two or three selectable value runes near (8–12,6). Draw arrows from each pointer to its current target. |

All positions must have at least one reachable adjacent walkable tile. Choices may replace objects at designated anchors between semantic phases. Never spawn on a wall or selectable object. A simple BFS verifies reachability to adjacent interaction tiles, plus enough open space for alternative positions. If a room needs more than three value options, use a labelled contextual selection tray rather than squeezing tiny text into tiles. Keep option count 2–3 for gameplay (unless a well-motivated case), with distinct values and at least one correct answer.

### 6.3 Rendering and feedback rules

- The right-hand CodePanel shows the current C++ snippet with line numbers and the current executed line. StateInspector shows real variables/stack/cells before the current action. Do not show a predicted result or colour-code the correct choice until committed. Update both from the same canonical session snapshot.
- During the decision, display an objective e.g. `Choose whether the body runs again.` The code explains what the room means; no answer in initial objective. On accepted action, animate coin collection, chest value change, portal transition, frame return or reference arrow change; update variable display at the same semantic transition. Target animation 150–350 ms; reduced-motion turns transitions into instant changes.
- Wrong action: flash amber or red outline briefly plus text/icon, play optional quiet sound, freeze progression at the current semantic state. Do not reset a whole level, delete previous correct progress or present a generic `wrong answer` modal. Open contextual repair in the game UI. Show concrete current state; demonstrate actual causal consequence and allow retry. If explanation temporarily simulates the expected next state, clearly label it `Preview`; do not mutate canonical state until accepted retry.
- Correct action: subtle glow, sound if enabled and `Step complete`. The discovery checkpoint shows independent strengths, observed difficulties or assistance, and what Challenge 2 targets and why without its solution. Use `Start Challenge 2` as the primary action.
- Use a stable seeded room variant layout; change object labels/placement only between variants, never during a decision. If the learner navigates to the wrong physical object with no committed choice, no score, no misconception, no lost progress.

## 7. World 1 — Loopwood Forest (build first)

### 7.1 Learning goals and art mapping

Theme: mossy forest ruins with a circular route. A conditional gate controls entry to the body, collectible values represent the current `i`, an accumulator chest stores `sum`, and an update stone advances `i`. The exit is not an obstacle based on timing; it represents the false condition. Use same character, consistent wall/floor collision, gates and interaction UI as other worlds.

Skills: inclusive/exclusive comparison (`L_BOUND`), condition/termination (`L_STOP`), increment/decrement (`L_UPDATE`), accumulation (`L_ACCUM`). The supported code format is:

```cpp
int sum = 0;
for (int i = 1; i <= 3; i++) {
    sum += i;
}
// sum is the value after the loop
```

When generating a negative step, render `i--` or `i -= k`, not `i += -k` unless deliberately testing that syntax. For positive step 1 use `i++`; otherwise `i += k`. Initialisation and loop condition are explicit in the room/inspector. `i` is scoped to the loop; the UI may show the final condition-check value with label `last i (loop scope)`, but must not claim `i` is accessible after the loop. Tests ask for sum or iteration sequence, not out-of-scope variables.

### 7.2 Exact semantic loop engine

1. Initialise `sum=initialSum`, `i=start`, phase `CHECK`, iteration count 0. Display `i`, `sum`, and highlighted condition.
2. `CHECK`: player chooses body gate vs exit gate. Evaluate comparator using current `i` and `bound`. If true, only BODY is accepted; phase `BODY`. If false, only EXIT is accepted; variant is complete. Never perform body after false. This tests boundary and stop logic.
3. `BODY`: collect current iteration value (optional physical approach, no separate score for walking) and choose accumulator's next value. Expected `sum+i`; plausible distractors: `i`, old `sum`, `sum+i+step` if distinct. Commit updates `sum`, phase `UPDATE`. Do not silently add for the learner when the decision is assessing accumulation.
4. `UPDATE`: choose correct next `i = i+step` from labelled stones/runes. Plausible distractors: `i+1` for step >1 or negative step; `i-step`; unchanged `i`; deduplicate. Commit increments iteration count, sets `i`, phase `CHECK`.
5. Repeat until false gate selected. All control-flow decisions are required. Generate trace rows `(i, condition, sumBefore, sumAfter, nextI)` including final false check. Zero-iteration variants correctly skip body/update.

For every iteration the player makes meaningful decisions, but avoid long walkbacks: teleport/transition the protagonist to nearby safe entry anchor after each body/update step if needed. The short animation represents control returning to condition. Max 5 iterations for visible gameplay; typical entry is 3 iterations. No instant reveal of the next correct value. If a variant has a degenerate distractor (e.g. old sum=0, so `i` equals correct), remove it or choose another seed rather than count it as wrong.

### 7.3 Required fixed fixtures and progression

| ID | Parameters `(start, compare, bound, step, initialSum)` | Executed i | Final sum | Purpose |
|---|---|---|---:|---|
| L-ENTRY | `(1, <=, 3, 1, 0)` | 1,2,3 | 6 | Base condition, inclusion and accumulator |
| L-BOUND-REPAIR | `(2, <=, 4, 1, 0)` | 2,3,4 | 9 | New values, equality at boundary |
| L-EXCLUSIVE | `(1, <, 4, 1, 0)` | 1,2,3 | 6 | Contrast inclusive/exclusive |
| L-STEP2 | `(2, <=, 8, 2, 0)` | 2,4,6,8 | 20 | Harder: non-unit step |
| L-DOWN | `(5, >=, 1, -2, 0)` | 5,3,1 | 9 | Harder: direction and boundary |
| L-ACCUM | `(1, <=, 3, 1, 4)` | 1,2,3 | 10 | Nonzero initial accumulator |
| L-ZERO | `(4, <, 4, 1, 0)` | none | 0 | Condition false initially |

Typical clean run: L-ENTRY → fresh parallel seed with equivalent structure → transfer. If boundary mistake: L-ENTRY repair → fresh L-BOUND-REPAIR-family variant with equality reached → transfer. If accumulator mistake: target accumulation with the same step/comparator and a non-degenerate accumulator decision (old sum nonzero and correct result distinct from distractors); no difficulty increase needed. L-EXCLUSIVE, L-STEP2, L-DOWN, L-ACCUM and L-ZERO remain semantic fixtures and future enrichment content, not mandatory follow-up stages. Named fixtures are tests, not the only accepted runtime seeds.

### 7.4 Misconception and immediate repair examples

| Mistake at semantic decision | Candidate | Confirm with | In-world repair |
|---|---|---|---|
| Choose exit when `i == bound` and `<=`/`>=` true | L_BOUND inclusive treated as exclusive | Does equality satisfy this exact comparison? | Highlight equality on condition stone; animate body gate opening on true |
| Choose body when comparator false | L_STOP or L_BOUND (if exclusive equality) | Evaluate current condition; does a false condition execute body? | Show closed body gate and open exit in preview; distinguish false check from update |
| Choose `i+1` when step is 2 | L_UPDATE unit-step assumption | Which update expression is actually executed? | Show two-step rune motion, current + step |
| Choose `i` instead of `sum+i` when distinct | L_ACCUM overwrite assumption | Does `+=` replace or add to old sum? | Chest shows old sum and new coin combining into result |
| Other incorrect value | generic calculation error / unresolved | Ask learner to state operation | Show operation, no specific misconception claim without evidence |

Example demo: after i=1 and i=2, state is i=3, sum=3. Student chooses exit. Engine holds state, asks whether `3 <= 3` is true. If they say false, record supporting evidence for L_BOUND; show why equality passes and retry body. Correct step adds 3 → sum 6, update to 4, condition false → exit. Next variant uses different values but retains inclusive boundary. A correct first-attempt decision at equality in the new variant provides repair evidence. Do not simply tell the answer at entry or award mastery for the corrected retry.

## 8. World 2 — Recursive Depths

### 8.1 Learning goals and art mapping

Theme: ancient purple/stone dungeon. Each room is one activation record (frame). The player descends through a portal for a recursive call, reaches a base altar and returns through prior rooms carrying the child result. Stack inspector lists frames bottom (original call) to top (current frame); the top alone is active. The same protagonist and controls convey movement between frames. Preserve each frame's local argument even when the player leaves that room.

Skills: `R_BASE` base case; `R_CALL` next argument and frame creation; `R_RETURN` combine child result with current frame's argument; `R_LIFO` return to immediate caller, not arbitrary older frame. Use this template:

```cpp
int f(int n) {
    if (n == 0) return 0;
    return n + f(n - 1);
}
// f(3)
```

Generalise only `base` (0 or 1), `baseValue` (safe small integer), and combine operator (+ or *). For multiplication use positive arguments and a nonzero base result (usually 1). Render exact code and original invocation. No branching recursion, references, mutation, memoisation, negative input, stack overflow, or general call-graph interpreter.

### 8.2 Exact semantics

Represent `Frame {frameId,n,stage:'ENTER'|'WAIT_CHILD'|'COMBINE',childResult?}`. Initially stack `[f(n)]`. No value stored for unresolved calls.

1. At `ENTER`, choose base altar (return immediately) or descend portal (recursive call). Correct iff `n == base` for base; else recurse. On recurse, choose next argument `n-1` vs distinct distractors (`n`, `n+1`, `base` where distinct), then mark current `WAIT_CHILD`, push child and enter room. Never recurse past base; cap frame depth 5.
2. At base, choose the return token equal to `baseValue`; code explicitly supplies it. The accepted token is ready to return, not yet popped. On a return, ask which waiting frame receives it if two or more candidate caller frames exist. Valid receiver is frame immediately below current (`stack[len-2]`). If only one parent, animate return without a redundant choice. If none, finish with current return value.
3. On accepted return to parent, pop child, set parent's `childResult`, mark parent `COMBINE`. Display current local `n` and child value separately. Ask learner to select resulting token `n + childResult` or `n * childResult`. Plausible distractors: `n`, `childResult`, other combine operation if distinct. Skip duplicate distractors. Use a valid generic wrong number when no specific distractor remains, tagged arithmetic/unknown. Never claim a specific R_RETURN misconception from a choice that coincides numerically with the correct answer.
4. Return combined value via immediate caller selection as in step 2. Continue until initial frame returns; show final result and empty stack. No automatic popping past multiple callers. Visual stack order is original → current; returned child appears separately, not as an active frame.

For `f(3)` with sum/base 0, call sequence 3→2→1→0; return sequence 0→1→3→6. At `f(2)`, local n=2 and child return=1, so choose token 3. If player chooses 2, candidate R_RETURN (child result ignored). At `f(0)`, choosing f(3) as receiver rather than f(1) suggests R_LIFO. Use labelled frame doors/tokens rather than physical simultaneous rooms; only legal transitions advance state.

### 8.3 Required fixtures and progression

| ID | `(n, base, baseValue, combine)` | Call arguments | Returns in unwind order | Final |
|---|---|---|---|---:|
| R-ENTRY | `(3,0,0,add)` | 3,2,1,0 | 0,1,3,6 | 6 |
| R-SIMILAR | `(4,0,0,add)` | 4,3,2,1,0 | 0,1,3,6,10 | 10 |
| R-BASE1 | `(3,1,1,add)` | 3,2,1 | 1,3,6 | 6 |
| R-PRODUCT | `(4,1,1,multiply)` | 4,3,2,1 | 1,2,6,24 | 24 |
| R-RETURN2 | `(3,0,2,add)` | 3,2,1,0 | 2,3,5,8 | 8 |
| R-BASEONLY | `(0,0,0,add)` | 0 | 0 | 0 |

Typical clean run: R-ENTRY → fresh R-SIMILAR-family variant → transfer. If return or base-case mistakes occur, select a new equivalent additive variant with a discriminating return or base-case decision respectively, then transfer. R-BASE1 and R-PRODUCT are semantic fixtures/future enrichment, not a third challenge. For future enrichment, isolate changes in base index, base value and combine operation rather than introducing them simultaneously. Do not increase depth beyond 5 to make a challenge artificially long. Generate variants with at least one non-degenerate return-choice decision if targeting R_RETURN, and at least 3 active frames if targeting R_LIFO.

### 8.4 Misconceptions and repair

| Wrong action | Candidate | Confirm | Repair |
|---|---|---|---|
| Recurse at base / stop before base | R_BASE | Is the `if` condition true for this n? | Show base altar and highlight base branch; do not push an extra frame |
| Choose unchanged or incorrect child argument | R_CALL | What argument is passed to f? | Highlight `n-1`, animate child frame below current context |
| Return only local n or only child result when distinct | R_RETURN | What must be combined with child result? | Show both tokens joining; preserve current frame value |
| Attempt return to non-immediate caller | R_LIFO | Which frame made the active call? | Highlight stack top and its caller; animate one pop, not arbitrary jump |
| Arithmetic error on combination | generic | Ask which expression to compute | Show expression and computation; no false inference of stack misunderstanding |

## 9. World 3 — Memory Vault

### 9.1 Learning goals and art mapping

Theme: blue/teal crystal vault with physical labelled storage cells, reference arrows and two pointer pedestals. Cell A contains variable `a`; cell B contains `b`; each cell shows a symbolic address badge and value as separate elements. Pointer `p`/`q` holds the address, not a copy of the cell value. Draw links with visible arrowheads and labels so they are understandable without colour. A write changes the cell and all future reads through aliases, not the pointer binding. A rebind changes the arrow, not the cell value. This is a model of safe C++ pointers to live local variables.

Skills: `P_ADDRESS` address vs value; `P_DEREF` read/write referenced cell; `P_REASSIGN` pointer binding vs mutation; `P_ALIAS` copy address and observe shared cell. Sample valid program:

```cpp
int a = 3, b = 7;
int* p = &a;
*p = 5;
p = &b;
*p = 9;
// a == 5, b == 9
```

No actual memory addresses, addresses as integers, null dereference, raw allocation/deletion, pointer arithmetic, dangling references, or pointer-to-pointer types. `q` is declared only when first assigned. Every pointer read/write/copy source must already be bound.

### 9.2 Exact semantics and interactions

State `cells:{a:number,b:number}`, `bindings:Partial<Record<'p'|'q','a'|'b'>>`, `opIndex`, optional `lastRead`. The code generator declares `int a = ..., b = ...;`, declares each pointer only on its first bind/copy, and emits subsequent assignments without redeclaration. A read renders `int result1 = *p;` or another uniquely named result, never an unused ambiguous value; no real printing needed. A value increment renders `*p += k` (or `-= k` if negative). For each op:

- `bind`: pick address rune A/B corresponding to `&a`/`&b`, not a numeric value; commit updates pointer binding and link. For first binding assess P_ADDRESS; for subsequent rebind assess P_REASSIGN. To distinguish address and value, options include a value rune where meaningful; selecting a numeric value for a pointer binding is explicitly invalid in this model.
- `copy`: choose which address `q = p` (or `p = q`) copies; commit destination binding equal to source binding. Not a value copy and not a pointer-to-pointer reference. Assess P_ALIAS.
- `read`: choose which cell the pointer references, then select its actual value. The accepted read does not mutate cells/bindings. Assess P_DEREF or P_ALIAS if shared target is present. Distinguish address label from numeric value options.
- `write`: choose target cell, then apply the supplied numeric value to that cell. If testing reassign vs write, include a clearly labelled wrong pointer-rebinding action. Commit only the write; pointer binding unchanged. The other cell stays unchanged. Assess P_DEREF/P_REASSIGN/P_ALIAS according to the operation's target skill.
- `incrementValue`: choose target cell and compute old cell value + delta. Commit cell update; binding unchanged. Assess P_ALIAS if shared target; otherwise P_DEREF. Arithmetic-only mistake tagged separately.
- End: show final bindings, cells and recorded reads. Do not report actual byte addresses; legend `A = symbolic address of a, B = symbolic address of b`.

### 9.3 Required fixtures

| ID | Initial `(a,b)` | C++ operations after variable declarations | Expected final state |
|---|---|---|---|
| P-ENTRY | (3,7) | `int* p=&a; *p=5; int r1=*p;` | a=5,b=7,p=A,r1=5 |
| P-SIMILAR | (2,8) | `int* p=&b; *p=4; int r1=*p;` | a=2,b=4,p=B,r1=4 |
| P-REBIND | (3,7) | `int* p=&a; *p=5; p=&b; *p=9;` | a=5,b=9,p=B |
| P-ALIAS | (4,9) | `int* p=&a; int* q=p; *q=6; int r1=*p;` | a=6,b=9,p=A,q=A,r1=6 |
| P-ALIAS-REASSIGN | (4,9) | `int* p=&a; int* q=p; p=&b; *q+=2; int r1=*p;` | a=6,b=9,p=B,q=A,r1=9 |

When Pointers is implemented after the two-world gate, use the same two-challenge policy: entry → one fresh targeted or parallel variant → transfer. The simple P-ENTRY fixture does not expose alias/reassignment; do not infer mastery of unobserved skills. If a curated entry variant explicitly exercises P_ALIAS or P_REASSIGN and reveals a gap, choose a corresponding fresh same-structure variant. P-REBIND, P-ALIAS and P-ALIAS-REASSIGN remain fixtures for coverage, not extra mandatory challenges. Keep operations ≤ 6 in a level and small distinguishable values; do not accidentally make numeric cell values equal in a read diagnostic that needs different options.

### 9.4 Misconceptions and repair

| Mistake | Candidate | Confirmation | In-world repair |
|---|---|---|---|
| Select numeric value instead of address for `&a` | P_ADDRESS | What does `&` produce in this expression? | Show separate address tag and stored value; arrow points to cell |
| Select wrong target or address instead of `*p` value | P_DEREF | What does p hold and what does `*p` access? | Follow arrow, highlight target and value separately |
| Treat `p=&b` as changing a/b value, or `*p=...` as rebinding p | P_REASSIGN | Which expression has `*` on the left? | Rebinding preview changes arrow only; dereference write changes cell only |
| Treat `q=p` as independent copy of value or follow p after p rebinds | P_ALIAS | After copy, are both addresses equal? Does rebinding p also change q? | Draw separate arrows to same cell; show both observe write; rebind only selected pointer |
| Incorrect increment computation with correct target | generic | Which cell and old value? | Show arithmetic separately; don't infer alias confusion from arithmetic alone |

## 10. Procedural variant generation and validation

### 10.1 Generator design

No LLM. The generator operates on an authored template family, skill target(s), allowed difficulty and reproducible seed. Use a small deterministic PRNG (e.g. Mulberry32) implemented/tested in pure TypeScript. Never use `Math.random` to produce required reproducible content. New run gets a random seed via `crypto.getRandomValues` where available; fixed demo/QA seeds are permitted and clearly named. Derive variant seeds from run seed + challenge stage + generation attempt index, record them in the event log. Shuffle option locations with seeded RNG, preserve stable choice IDs; identical seed and template version must reproduce same configuration and correct trace.

Generation algorithm:

```text
makeVariant(topic, templateFamily, targetSkill, difficulty, seed, seenSignatures):
  create seeded rng
  for 1..32 bounded attempts:
    sample parameters from family ranges
    derive code, decisions, expected trace, map spec
    validate config and trace; validate choice distinctness
    validate target skill actually occurs (incl. nondegenerate evidence)
    validate comparable difficulty, assessment exclusion and map reachability
    reject previously seen semantic signature in current run
    if valid and signature not in heldOutAssessmentSignatures: return fully materialised variant
  choose a validated unseen curated fallback of same target/difficulty, excluding held-out signatures
  if no safe fallback: report content unavailable and offer replay/assessment
```

Do not assign random harder numbers without an intentional skill reason. `signature` uses normalized semantic parameters and operation sequence, not variantId alone. Maintain `seenSignatures` per run, a separate exclusion set covering the reserved adaptive assessment bank and both pilot forms, and (where locally available) prior exposed signatures. Exclude all reserved assessment items from generation, fallback and repair examples. Exact semantic signatures must use canonical operation/expression parameters rather than code formatting; different whitespace is not new content. If a student sees the exact code in a previous session, label the exposed item as repeat practice, not unseen verification if detectable; preferentially select unexposed signatures. Never reuse the repair explanation's exact values as the independent verification item.

### 10.2 Parameter bounds and difficulty rules

| Topic | Generation bounds | Difficulty 1 | Difficulty 2 | Difficulty 3 |
|---|---|---|---|---|
| Loops | start/bound −5..12; step ±1..3 excluding 0; initial sum 0..9; max 5 actual iterations | positive unit step; simple condition | change boundary or non-unit step or initial sum | combine previously practised features; descending loop |
| Recursion | n 0..5; base 0/1; n≥base; max 5 frames; baseValue 0..3; abs intermediate result ≤999 | additive, base 0, 2–4 frames | altered base value or base index; comparable depth | multiplication after relevant base pattern, or return value and stack focus |
| Pointers | cells 0..12 initially; writes −5..15; delta −3..3 nonzero; 2–6 ops; distinct target-relevant cells | one pointer, bind/read/write | rebind OR second pointer alias | rebind after alias or combined previously practised operations |

Select comparable difficulty within the trial in Challenge 2. Validated harder families can become separately selectable trials (§24), never an automatic third challenge. If a family cannot isolate a skill, use curated targeted content. Similar challenge means same structure + different parameters, with a real discriminating opportunity. Never increase navigation difficulty, speed or room size to make programming harder. Future difficulty increases should change one reasoning dimension at a time.

### 10.3 Validation requirements

- Validate schema version, IDs, enum values, bounded integer ranges, approved template family, skill/topic compatibility, and operation count. No unknown executable strings. Reject `NaN`, infinities, fractional values and malformed arrays.
- Loops: simulate exact comparator/update order with a hard 5-iteration accepted cap (abort when a sixth body would execute). Reject reachable nonterminating configurations and directions that cannot meet termination; allow valid zero-iteration test explicitly. Ensure all sums are safe ints and displayed values match expected trace. For MVP negative loop i values are valid if all arithmetic stays bounded.
- Recursion: ensure n reaches base by decrement, depth ≤5, multiplication has positive arguments and nonzero base result for intended factorial-style family, compute expected returns via explicit frames or independent reference function; reject invalid/unbounded configurations.
- Pointers: sequentially validate each op against bound pointers; enforce cell separation in identity, no uninitialised read/write/copy source, render correct declaration vs reassignment, bounded values and correct output reads.
- Each decision has one unique correct choice ID and at least one distinguishable distractor, all choice IDs unique within decision, all expected outcomes match simulator. Skill-targeted variant must have a meaningful opportunity to observe the specific skill. If operands make a misconception indistinguishable from correct (e.g. adding to zero), it is not scored for that specific misconception at that step; choose another opportunity.
- Validate map spawn, blocked tiles, object bounds/unique coordinates, reachability to adjacent interaction cells and active choice bindings. No invalid code line IDs, overlapping semantic targets or inaccessible gate. Validate scene can render without missing asset; fallback plain labelled tile if cosmetic asset missing, but do not ship with placeholder major art.

### 10.4 Future Question-to-Trial Engine (P2 only)

See §24.7, which supersedes the single-for-loop paste-code proposal. Implement only registry and typed trial-request boundary now. Future browser-local C++ source text/.cpp import uses syntax parsing and conservative matching against registered trials. No parser dependency, upload UI, arbitrary execution, natural-language-only questions, PDF or screenshot extraction in the core milestone. Never claim exact reconstruction of unsupported or dependent fragments.

## 11. Diagnostic engine, feedback and adaptation

### 11.0 Educational methodology and implementation boundaries

Use a lightweight **model-tracing-inspired intelligent tutoring system**, not an LLM tutor or a calibrated Bayesian model. Model tracing compares a learner's explicit semantic actions with a correct domain model and authored plausible error patterns. The design adapts concepts from established tutoring and visual program-simulation research [R1–R5, R8] to the bounded C++ domain. Evidence-centred assessment separates the competency of interest, the observable decision and the task that elicits evidence [R6]. Mastery-oriented corrective practice and temporary support inform the two-challenge flow [R4, R5]; the final held-out code tasks measure immediate near transfer [R7]. No cited study establishes that two rooms, our rule thresholds or this game produce learning gains. The pilot tests the local design.

| Model | MindTrace owner | Concrete responsibility |
|---|---|---|
| Domain | `engine/` | Correct step and C++ state trace, alternatives and valid action set |
| Diagnostic | `learning/diagnose.ts`, `misconceptions.ts` | Match observable wrong choices to contextual candidate rules, investigate evidence, never infer from navigation |
| Learner | `learning/mastery.ts` | Store append-only skill and misconception evidence, assistance and independent verification |
| Pedagogical | `learning/repairs.ts`, `adaptive.ts` | Select immediate feedback and one targeted practice variant; then transfer |
| Task/evidence | `engine/generate.ts`, `learning/assessment.ts` | Generate valid opportunities for the target; hold out independent assessment items |

Implementation references: OpenDSA/JSAV for grading learner state against model steps; OATutor for skill-indexed task selection and authored hints; PrairieLearn for parameterised tasks and grading [S1–S3]. CTAT is a conceptual reference for tutoring architecture [S4], not a dependency. Study relevant code/docs before implementing, write local TypeScript modules using existing contracts, do not install full tutoring frameworks, Firebase, pyBKT or AI services. No borrowing code or content until its specific licence and attribution obligations are checked. `fast-check` is optional dev-only tooling for property tests; existing test tooling is sufficient [S5]. BKT may be considered after collecting longitudinal skill-labelled data; no synthetic mastery probabilities or arbitrary percentage thresholds in this prototype. All runtime rules remain inspectable and deterministic.

### 11.1 Evidence model

An error is evidence, not proof of a learner's mental model. Record the first unassisted committed answer at each decision separately from retries. Use the distractor tag, current context and confirmation to infer the likely misconception. Distinguish incorrect reasoning from arithmetic, ambiguous evidence, misunderstanding controls, and deliberate exploration. Never score movement, idle time, number of steps walked, collision with a wall, or accidental proximity to a gate.

```ts
type Evidence = {
  skill: Skill; variantId: string; decisionId: string;
  kind: 'suspected' | 'supported' | 'refuted' | 'generic_error' | 'independent_pass' | 'assisted_pass' | 'repair_pass' | 'transfer_pass' | 'transfer_fail';
  mistakeTag?: string; unassisted: boolean;
  evidenceId: string; contextKey: string; source: 'gameplay' | 'confirmation' | 'transfer';
  relatedEvidenceIds?: string[]; assistanceReason?: 'hint' | 'repair' | 'guided_step' | 'answer_reveal';
};
type SkillStatus = 'not_assessed' | 'needs_practice' | 'practised_with_help'
  | 'independent_gameplay' | 'transfer_demonstrated';
```

Maintain evidence records rather than overwriting a single percentage after each error. Specific misconception tags should use stable IDs, e.g. `L_BOUND.INCLUSIVE_AS_EXCLUSIVE`, `L_STOP.BODY_AFTER_FALSE`, `L_UPDATE.ASSUME_UNIT`, `L_ACCUM.OVERWRITE`, `R_BASE.MISSED`, `R_CALL.UNCHANGED_ARG`, `R_RETURN.IGNORE_CHILD`, `R_LIFO.SKIP_CALLER`, `P_ADDRESS.VALUE_AS_ADDRESS`, `P_DEREF.WRONG_TARGET`, `P_REASSIGN.WRITE_AS_BIND`, `P_ALIAS.INDEPENDENT_COPY`. The skill is broader than the exact misconception. Multiple mistakes may share the skill but require different repair text.

Rules:

1. On first wrong committed action, store the original choice and expected choice. If a known distractor maps uniquely to a misconception in that context, create `suspected` evidence; if ambiguous, create a generic error tagged with the tested skill only. Do not display a definite diagnosis.
2. Ask one short contextual confirmation that distinguishes the suspected reasoning from arithmetic/control mistakes. Example: `Does equality satisfy <=?` with true/false. Use an authored answer and misconception rule. If the response supports the suspected interpretation, add `supported`. If the learner correctly explains the relevant rule, add `refuted` for that hypothesis (original gameplay error remains logged). If skipped or unclear, retain `suspected` only. If two distinct unassisted errors with the same specific tag occur in different decision contexts without intervening explicit refutation of that hypothesis, they may also support the hypothesis; do not count repeated clicks/retries as independent evidence.
3. Present the corresponding repair regardless of whether evidence reaches `supported`. Copy uses `Possible gap: ...`, `Your answer suggests ...` or `Let's check ...`; supported evidence can say `This pattern suggests ...`, not `You definitely don't understand ...`.
4. Record corrected retries as assisted. A first-attempt answer after a reveal on the same decision is not independent. A new variant's first attempt with no answer reveal counts independently for that decision; log whether its preceding explanation addressed the same concept (it is post-repair evidence, not baseline).
5. At practice completion, mark `repair_pass` only for an unresolved specific candidate with at least one discriminating target opportunity in the new variant and all its target opportunities independently correct on first attempt, as defined in §11.1a. Prefer at least two opportunities where natural. Further contradictory evidence reopens the gap.
6. Prioritise unresolved supported misconception tags, then unresolved suspected tags, then generic skill errors or assisted-only skills, then parallel coverage. Refuted tags are not actionable as specific diagnoses, but the observed error may still justify broader skill practice. Use deterministic tie-breaks: greater number of distinct unassisted error contexts, topic skill order in §§7–9, then earliest evidence ID. The exact threshold and ranking are our prototype policy, not an empirically calibrated learner model.

### 11.1a Explicit misconception rules and task evidence

Author rules as typed data plus pure predicates, not a generic mapping from every wrong answer to the same diagnosis. Each rule must declare: `tag`, `skill`, `matches(state, decision, choice)`, ambiguity exclusions, confirmation prompt/response classification, feedback key, `targetFamily`, and `isDiscriminatingOpportunity(state, decision)`. IDs are stable and mapped to §7–9 fixtures. Log the matched rule and candidate context; the student-facing copy should avoid asserting a hidden mental state. The table below specifies original prototype mappings motivated by programming-trace and recursion studies [R1–R3]; the exact mappings are hypotheses to pilot, not findings copied from those papers.

| Tag / skill | Discriminating wrong action | Confirmation / exclusion | Practice generation constraint |
|---|---|---|---|
| `L_BOUND.INCLUSIVE_AS_EXCLUSIVE` | Exit at equality when inclusive condition true | Evaluate exact comparator; arithmetic/control misunderstanding does not confirm | Inclusive comparator, bound reached exactly, explicit gate decision |
| `L_STOP.BODY_AFTER_FALSE` | Enter body when condition false | Does false permit body execution? Equality with an exclusive comparator may instead indicate boundary confusion; keep ambiguous until clarified | At least one false check; meaningful stop/exit choice |
| `L_UPDATE.ASSUME_UNIT` | Choose i+1 for a positive non-unit step | Identify the actual update; no tag for unit-step tasks or overlapping distractors | Non-unit update with distinct correct and unit-step values; only if entry exercised this structure |
| `L_ACCUM.OVERWRITE` | Choose i instead of sum+i when different | Explain `+=`; if learner knows rule but miscalculates, keep generic | At least one nonzero previous sum and distinguishable overwrite choice |
| `R_BASE.MISSED` | Recurse at base or return prematurely | Evaluate base predicate; distinguish early return from incorrect combination | Both recursive and base branches present, reachable exact base |
| `R_CALL.UNCHANGED_ARG` | Choose unchanged argument instead of n-1 | Identify passed argument; arithmetic slip is generic | Non-base frame and distinct child-argument options |
| `R_RETURN.IGNORE_CHILD` | Return local n alone when n+child differs | Ask what the returned child contributes; exclude coincident values | Nonzero child return, both operands distinct from correct combination where applicable |
| `R_LIFO.SKIP_CALLER` | Choose older frame rather than direct caller | Identify who invoked active function; movement without commit ignored | At least three live frames at a graded return, with plausible non-parent choice |

Pointer rules remain in §9 for later implementation. Broader skill targeting is allowed for an ambiguous error; do not fabricate a tag. Each targeted variant must exercise its selected rule in at least one discriminating decision; prefer two when the semantics naturally allow it. A skipped confirmation stays uncertain. A correct confirmation refutes the specific hypothesis, not the fact of the wrong action. Do not treat a confirmation, assisted retry, or repeated clicks as independent learning evidence. Independent correct decisions outside the target rule cannot clear it.

For implementation, use a canonical `contextKey` derived from template, semantic state/operation and decision (not timestamp or attempt number) to deduplicate repeated evidence. Record both decision-level assistance and any explicit hint revealing a later decision in that variant; such a revealed decision cannot count as independent. An explanation in Challenge 1 does not automatically disqualify fresh Challenge 2 decisions: those are post-repair independent application, not baseline. To mark a candidate repaired, require an unassisted first-attempt correct target decision in the fresh variant and no first-attempt target failures in that variant; if multiple target opportunities occur, require all to be independent and correct before issuing `repair_pass` at variant completion. A refuted candidate is not labelled a repaired misconception. Generic skill errors may instead be reported as `independent practice demonstrated`. A later contradictory observation reopens the affected gap; preserve all historical events. If a hint was requested before the first action, it is assisted even if correct. A clean entry must have no conceptual error or academic assistance; absence of an observation is not evidence of mastery.

### 11.2 Feedback component and exact content pattern

Render within play screen, anchored beside/below game, with semantic progression paused. On narrow layout use an accessible overlay. Do not navigate to a separate lecture page. Each feedback event has four parts:

- **What happened:** one sentence tied to the action (`You tried to leave while i = 3.`).
- **Check your reasoning:** one short discriminating prompt, or skip if no useful confirmation exists. No answer revelation until submitted/skipped.
- **See why:** highlight the relevant code line and show concrete old→new state or a ghosted preview (`3 <= 3 is true, so the body must execute.`). Explain the actual rule, not just the expected option. Keep text around 1–3 short sentences plus a visual demonstration. Use plain language; no AI-generated essays.
- **Try again:** button restores focus to game at same decision; do not auto-select the correct object. After repeated incorrect retries offer guided correct step and flag assistance.

Use scaffolding that is conditional on the actual error: first ask a discriminating question, then give the smallest useful state/operation explanation, then offer a guided correct step after two unsuccessful retries. Fade by withholding all academic assistance at the start of Challenge 2 and on each fresh decision until requested or an error occurs; never reveal answers in transfer. This is an authored feedback policy informed by formative feedback and mastery learning [R4–R5], not a claim that the exact retry threshold is optimal.

No red full-screen failure, lives lost, shaming copy, timer pressure or forced long explanation. Help button may reveal rule/explanation before commitment; mark corresponding decision assisted and exclude it from first-attempt unassisted denominator. Movement tutorial does not count as academic assistance. Record whether confirmation and repair were seen; don't pretend they happened if skipped.

### 11.2a Beginner-friendly feedback across all trials

**Goal:** Every learner, including a complete beginner, should be able to understand what happened, why it happened and how the code works. This directly supports overcoming learning barriers, not merely marking an answer wrong. Apply consistently to all eight current trials (Basic/Advanced For, While, Do-While; Basic/Advanced Linear, Tail, Branching Recursion) and future registered trials. Preserve §11.2 scaffolding, §23 evidence and ranking, §24 trial scope and §25 recursion semantics. No change to game maps, sprites, flow, difficulty, diagnosis thresholds, assessment timing or report status rules.

**Shared implementation:** Introduce a small typed Feedback Registry/presentation layer, keyed by existing Skill and misconception tags, with plain-language concept names/definitions, contextual explanation builders and reusable visual-preview adapters. Inspect and extend src/learning/misconceptions.ts, repairs.ts, checkpoints.ts, learningReport.ts and existing engine Decision explanations, FeedbackPanel.tsx, Checkpoint.tsx and Results.tsx. Reuse the existing Concept Registry, evidence model, semantic Step/Program and session controller; no competing misconception catalogue, learner state, semantic simulator or adaptive planner. Prefer one authoritative explanation source per rule, with coverage checks for every registered skill/tag. Keep explanation builders pure and deterministic. No LLM, external API, tutoring framework or new runtime dependency.

**Immediate feedback:** Keep execution paused at the same decision. Show the learner's actual selection and relevant code line. Ask the existing discriminating reasoning question first, without revealing the answer until submitted or skipped. Then provide a clear verdict (including correction of incorrect reasoning answers, even when not diagnostic), explain why the actual choice is incorrect and show the correct operation with concrete values from the current Step. Use 1–3 short sentences plus a compact state/operation preview; introduce a technical term with its ordinary-language meaning. Example: if sum=5, i=2 and sum+=i, selecting 2 replaces the existing total; += keeps 5 and adds 2, giving 7. A recursion base-case example: if n=1 and the code is if (n<=1) return n;, 1<=1 is true, so return 1 to the immediate caller without another call. Use the actual code, condition, input, frame, destination and result; these examples are illustrative, not hardcoded text for arbitrary states. For tail calls show both argument values and unchanged return; for branching calls show which invocation is active, which result has been saved, and the actual next statement/return destination. Use existing visual style and responsive components. Try again restores the same decision; guided steps and hints retain existing assistance rules. Do not expose correct choices or reasoning answers prematurely.

**Discovery checkpoint:** Replace repetitive generic struggle sentences with concise named concepts, one plain-language explanation and, where available, one real recorded example of the learner's mistake. Present meaningful independent successes, observed difficulty, help used and insufficient evidence distinctly; do not equate no observation with failure, a single mistake with a confirmed misconception, or successful assisted retry with independent understanding. Use neutral wording (e.g. "Not yet enough evidence of independent understanding"). Group related observations by concept; show relevant earlier-cycle evidence separately or explicitly label its origin. Explain the actual selected Challenge 2 focus, the recorded reason it was selected and what the fresh challenge will test. Derive the rationale from the selected plan target, source evidence IDs, confidence, distinct error contexts, actual ranked candidates and feasibility/rejection information where relevant. Do not assert "biggest mistake", repeated difficulty, confirmation or severity unless evidence supports it; explain ties/fallback without exposing raw technical ranking scores. If higher-ranked content was unavailable, say so briefly when relevant. If there is no actionable weakness, explain the parallel practice; if no fresh challenge exists, state the limitation and preserve the assessment path. Do not reveal future answers or suggest additional mandatory games. Other unresolved weaknesses remain visible and tracked.

**Practice checkpoint:** Describe the actual focus, what was independently correct in fresh practice, and what remains unverified. Separate "answered incorrectly", "used help", "not tested in this challenge" and "previously seen" instead of conflating all with needing help. Use linked verification evidence and actual discriminating opportunities, not merely an improved aggregate score. Show first-attempt independent counts and assisted steps as observations, not a causal improvement claim across unequal tasks. Preserve Start final assessment and optional Practise again.

**Final learning report:** Preserve the three statuses Understanding demonstrated / Needs more practice / Not assessed and existing scope (linked same-trial evidence). Under each concept, use familiar words to explain what it means and, where supported, what the learner did or has not yet shown independently. Distinguish fresh assessment evidence, unresolved specific gameplay difficulty, repaired history, help and insufficient evidence. Explain incorrect assessment answers with the relevant rule and concrete trace only after all three answers are submitted. No recommendations, next-topic guidance, mastery percentages or durable-mastery claims. Use progressive disclosure for longer examples and detailed review.

**Evidence and language rules:** Derive statements from actual Step state, decision/choice IDs, recorded history/events and linked evidence. Resolve historical decisions only when their original config/content version permits reliable reconstruction; otherwise show the supported concept-level statement and omit unavailable concrete details. Never invent a past choice, value, count, explanation of ranking or confirmation. Distinguish suspected from supported patterns; use wording such as "You selected..." for observations and "This may mean..." for unconfirmed reasoning. Refuted specific hypotheses are not confirmed weaknesses. Keep language short, respectful, task-focused and accessible; explain terms such as running total, base case, caller, child call and return value at first relevant use. No reliance on colour alone, dense technical logs, discouraging labels or long walls of text. Keep existing focus/keyboard behavior and responsive layout.

**Design references:** Retain Shute's formative-feedback guidance [R4], CTAT action-specific tutoring feedback [R8/S4], OATutor modular scaffolds [S2] and OpenDSA/JSAV step-based visual correction [S1]. Also consult W3C cognitive accessibility guidance on clear content (https://www.w3.org/WAI/WCAG2/supplemental/objectives/o3-clear-content/). These inform design, not runtime dependencies or proof that the proposed interface improves learning. Review applicable documentation/source and licences before reuse; prefer original TypeScript.

**Refinement acceptance checks (preserve E01–E54):**
- E55: Every registered trial/skill/tag has valid beginner-friendly feedback or a truthful generic fallback. Unit-test actual selected versus correct values, rule and preview in both worlds, including ambiguous, refuted, supported and incorrect confirmation cases.
- E56: Discovery summaries use real observations, applicable historical evidence and actual selected plan rationale; test repeated errors, single error, help-only, tied priorities, rejected higher-priority target, no gap and exhausted generation. No invented reasons or answer leakage.
- E57: Practice/report distinguish independent verification, error, help, untested and repeated content. Preserve cumulative evidence, status derivation, separate records and frozen assessment policy. Test a correct final answer alongside a still-unverified specific gameplay misconception.
- E58: Browser-check all eight trials including incorrect action/reasoning, correction, retry, discovery/practice checkpoints, assessment and report. Inspect desktop/375px layout, keyboard focus, readability and visible actions. Run lint, typecheck, unit/integration tests and production build; document actual results and limitations in docs/EVALUATION.md.
- E59: Include beginner feedback comprehension in the planned pilot: ask learners to explain the corrected rule and why their previous choice was wrong, then use a fresh independent tracing item. Record actual responses, not simulated participants or learning gains. Pilot remains a separate empirical requirement, not an automated test.

**Scope:** Implement feedback refinement only. Preserve existing eight trials and V2 behavior; no new programming concepts, profile, upload, deployment work or unrelated redesign. The remote deployment issue remains outside this task. Keep pilot and release requirements intact.

### 11.3 Adaptive planner contract — two challenges only

The planner is a pure function of the cumulative linked-cycle evidence (§23), current topic/configuration, run seed, completed challenge count, held-out signatures and seen content. It does not inspect Phaser coordinates, timing, movements, or raw keyboard input. The session controller commits the returned plan once per completed variant. No third challenge even when practice fails.

```text
onVariantComplete(run):
  if completedVariants == 1 and currentStage == ENTRY:
    gaps = rankActionableCumulativeGaps(run.linkedEvidence)
    if gaps nonempty:
      target = gaps[0]
      reason = target.isSpecificUnresolvedTag ? "repair" : "skill_practice"
      generate one fresh equivalent-difficulty variant for target,
        preserving the discriminating semantic opportunity
    else:
      reason = "parallel"
      generate one fresh equivalent-difficulty variant for same topic/structure
    if generation fails after bounded validated fallbacks:
      record practice_unavailable; offer transfer or incomplete exit
    else:
      commit selected variant once; enter PRACTICE
  else if completedVariants == 2 and currentStage == PRACTICE:
    finalise repair/independent evidence; retain any unresolved gaps
    show practice checkpoint and wait for learner action
  else:
    reject stale/duplicate completion or invalid transition
```

| Entry observation | Challenge 2 selection |
|---|---|
| Supported inclusive boundary error | Inclusive comparator, equality reached with fresh values |
| Supported accumulator error | Same loop structure, non-degenerate accumulator decisions |
| Supported recursive return error | Fresh additive recursion with nonzero child contribution |
| Supported recursive base error | Fresh recursive trace with explicit base decision |
| Multiple unresolved errors | Highest-ranked target. Keep other difficulties visible until independently verified. |
| Refuted/ambiguous error or academic assistance | Broader skill practice with wording that reflects the uncertainty |
| No remaining actionable cumulative gap | New equivalent parallel challenge |

Use existing template families and semantic simulator. A changed seed alone is insufficient: exclude repeated semantic signatures and require a validated target opportunity. Example decision contrast: L-ENTRY exits early at i=3 → inclusive-boundary variant with a different reachable equality; L-ENTRY replaces sum with i → accumulator-targeted variant with a nonzero prior sum and appropriate choice set. The selected target, explanation and task constraints must differ; a shared layout is fine, identical task content for all gaps is not. If both targets share a structural family, provide target-specific decision opportunities/variants and avoid conflating them. For recursion, test R_BASE and R_RETURN paths with separately constrained variants. Target-specific practice must remain a genuine game interaction, not an unrelated conventional quiz. No runtime AI.

Use the same Discover → Practise → Assessment indicator in play, both checkpoints and assessment. Compare observed first-try counts and assisted steps without claiming a measured improvement. Enter assessment only after the learner selects it. When learners choose to practise again, exclude previously exposed gameplay signatures and all reserved assessment items from both new challenges. The first cycle starts from the curated entry. Replays use existing validated template families with fresh parameters and the same operation rules. Recursion can vary the initial depth and base return value within the existing bounds. When fresh content is exhausted, explain that limit and keep assessment available. Record `initial`, `repair`, `skill_practice`, `parallel`, or `practice_unavailable` selection reason, ranked target, source evidence IDs, template/version, seed, semantic signature and validation result. No unearned mastery for incomplete runs. Legacy stored runs may contain third-stage events; retain historical data with their content/policy version or migrate explicitly, never reinterpret them as new-policy observations.

### 11.4 Event tracking (local only)

Use serialisable event types with monotonically increasing `seq` per run and relative elapsed milliseconds (not required for inference). Common fields: `schemaVersion`, `policyVersion` (e.g. `two-challenge-v1`), `runId`, `topic`, `variantId`, `seed`, `stage`, `decisionId?`, `skill?`, `kind`, `timestampRelativeMs`, `assisted?`. Payload varies by event. Required events:

| Event | Key payload |
|---|---|
| `run_started` | seed, mode, contentVersion |
| `variant_started` | templateId, difficulty, target skills/tag, selection reason, signature, source evidence IDs, content/policy version |
| `decision_committed` | choiceId, correct, attemptIndex, firstAttempt, hintBefore, mistakeTag |
| `confirmation_answered` | promptId, responseId or skipped, evidence classification |
| `repair_shown` | explanationKey, candidate skill/tag |
| `hint_requested` | decisionId, hint level |
| `guided_step` | decisionId, assistance reason |
| `variant_completed` | first-attempt totals, assisted steps, unresolved targets, discriminating opportunity results |
| `practice_unavailable` | target, reason, attempts/fallback outcome; no fabricated practice evidence |
| `cycle_replayed` | next run ID. Close the previous cycle without assessment and link the new cycle to its prior run ID. |
| `transfer_started` | formId and question IDs |
| `transfer_submitted` | itemId, answer, correct, target skill IDs |
| `run_completed` | summary and actual completion status |
| `run_abandoned` | stage, reason if explicitly supplied |

No user identity, email, real IP tracking, device fingerprint, raw keystrokes or remote analytics. Do not log every movement. Record only events required for learning evidence and QA. If storage is unavailable, keep in memory and allow export. Avoid console spam. The learner chooses whether to share pilot data.

## 12. Independent transfer assessment and progress reporting

### 12.1 Assessment design

The game is the diagnostic and repair mechanism. The held-out questions measure immediate near transfer to C++ reasoning, not far transfer, retention or durable mastery [R7]. The final assessment is deliberately conventional because we need evidence that understanding transfers back to real C++ tasks, not just proficiency at manipulating objects. Display one small code snippet per question, prompt, 3–4 plausible options (or bounded integer answer if supported), submit and next. No game sprites, variables inspector, hints, explanations, answer highlighting or correct/incorrect disclosure until the learner completes all 3. No ability to edit a submitted answer during that attempt. Provide back-to-topics exit with incomplete status. After results, show answer explanations for review.

Separate authored assessment bank from gameplay content and template seeds. Every form has unique question IDs and explicit target skills. Retain two structurally equivalent forms per world (A/B) as reserved pilot/regression fixtures; normal product assessment uses §23's adaptive bank and selection policy. The following are required initial item specifications; authors can format code more readably but may not change expected outputs without updating tests. Use labelled output/value after the shown program, all valid snippets; no trick questions on incidental syntax. For snippets use `int` variables and function bodies; assume code is embedded in a valid C++ program. Ask for sum/cells/function result, not an out-of-scope loop variable.

### 12.2 Initial assessment bank — exact questions and keys (developer-only)

Use these as content fixtures; answer keys must not be displayed on the live test screen. Each item has 3–4 choices with the correct position shuffled using the run seed. The distractors below are suggestions, not additional diagnostic proof; derive specific tags only if validated. Gameplay generator must exclude exact matching assessment signatures. Hold these items out of practice and repair explanations, including authored fallbacks.

| ID | C++ snippet / prompt | Answer | Distractors | Primary / secondary targets |
|---|---|---|---|---|
| L-A1 | `int sum=0; for(int i=2;i<6;i+=2){sum+=i;}` Which values of i execute the body? | 2,4 | 2,4,6; 2,3,4,5 | L_BOUND / L_UPDATE |
| L-A2 | `int sum=3; for(int i=1;i<=3;i++){sum+=i;}` What is sum? | 9 | 6; 3; 8 | L_ACCUM |
| L-A3 | `int count=0; for(int i=4;i>4;i--){count++;}` How many times does body run? | 0 | 1; 4 | L_STOP / L_BOUND |
| L-B1 | `int sum=0; for(int i=3;i<9;i+=3){sum+=i;}` Which i values execute? | 3,6 | 3,6,9; 3,4,5,6,7,8 | L_BOUND / L_UPDATE |
| L-B2 | `int sum=5; for(int i=2;i<=4;i++){sum+=i;}` What is sum? | 14 | 9; 4; 10 | L_ACCUM |
| L-B3 | `int count=0; for(int i=5;i>5;i--){count++;}` How many iterations? | 0 | 1; 5 | L_STOP / L_BOUND |
| R-A1 | `int f(int n){if(n==1)return 2;return n+f(n-1);}` What calls occur for f(3)? | f(3),f(2),f(1) | includes f(0); f(3),f(1) | R_BASE / R_CALL |
| R-A2 | `int f(int n){if(n==0)return 3;return n+f(n-1);}` What does f(2) return? | 6 | 3; 2; 5 | R_RETURN |
| R-A3 | `int f(int n){if(n==0)return 0;return 2+f(n-1);}` For f(3), which invocation receives the value returned by f(0) first? | f(1) | f(2); f(3) | R_LIFO |
| R-B1 | `int f(int n){if(n==1)return 3;return n+f(n-1);}` What calls occur for f(4)? | f(4),f(3),f(2),f(1) | includes f(0); f(4),f(2),f(1) | R_BASE / R_CALL |
| R-B2 | `int f(int n){if(n==0)return 2;return n+f(n-1);}` What does f(2) return? | 5 | 3; 2; 4 | R_RETURN |
| R-B3 | `int f(int n){if(n==1)return 1;return 2+f(n-1);}` For f(4), which invocation receives the value returned by f(1) first? | f(2) | f(3); f(4) | R_LIFO |
| P-A1 | `int a=2,b=8; int* p=&a;` What does p hold? | address of a | 2; address of b | P_ADDRESS |
| P-A2 | `int a=4,b=8; int* p=&a; p=&b; *p=6;` What are (a,b)? | (4,6) | (6,8); (6,6); (4,8) | P_REASSIGN / P_DEREF |
| P-A3 | `int a=3,b=8; int* p=&a; int* q=p; *q=7;` What is *p? | 7 | 3; 8 | P_ALIAS / P_DEREF |
| P-B1 | `int a=9,b=3; int* p=&b;` What does p hold? | address of b | 3; address of a | P_ADDRESS |
| P-B2 | `int a=7,b=1; int* p=&b; p=&a; *p=4;` What are (a,b)? | (4,1) | (7,4); (4,4); (7,1) | P_REASSIGN / P_DEREF |
| P-B3 | `int a=9,b=2; int* p=&b; int* q=p; *q=5;` What is *p? | 5 | 2; 9 | P_ALIAS / P_DEREF |

R-A3/B3 intentionally use a different return expression than the gameplay model and are authored transfer items, not generator inputs. L-A3/B3 use `count++` and test zero iterations; the runtime generator intentionally does not implement general loop bodies. Validate these independent items against actual C++ semantics using reviewed reasoning and, during development, small trusted compiled test fixtures if desired; never compile untrusted learner inputs. Check every distractor is distinct. Normal product assessment follows §23's evidence-driven item selection and per-item exposure policy. A/B remain fixed comparable evaluation fixtures, not normal product selection. For a pilot, assign the pre-form and post-form explicitly, prevent pre items appearing in gameplay, and note order in exported data.

### 12.3 Reporting and mastery rules

Do not show arbitrary `80% mastery` or assign a student's intelligence level. The UI may report real scores and evidence statuses:

- Display the transfer score as a count such as `2 / 3 correct` after all three answers are submitted. Before submission of the full assessment, show only the submitted count and withhold grading and per-item review. Label repeated-pool scores as practice results. No grade bands or false precision.
- Entry first-attempt decision accuracy: `number correct first-attempt unassisted / number of first-attempt unassisted meaningful decisions in entry`. Exclude mechanical movement, one-option steps and guided decisions. Display counts with the first-try and assistance conditions. Immediate teaching may affect later entry decisions, so this is a gameplay measure.
- Practice accuracy: same denominator for the single adaptive practice variant separately; report unavailable practice or assisted-only observations accurately. Do not subtract gameplay percentage from transfer percentage as a learning gain: different tasks and feedback conditions.
- Show each concept once. Use **Understanding demonstrated** when supported by a meaningful first-attempt decision without help, independent repair under §11.1a, or correct fresh transfer answers that directly assess that primary skill, with no remaining contradictory evidence. Use **Needs more practice** for an unresolved gameplay difficulty or an incorrect fresh transfer answer on the primary skill. Use **Not assessed** when the evidence is insufficient. Hints and assisted retries alone neither establish a conceptual difficulty nor demonstrate understanding. Secondary mappings, incomplete transfer, and repeated items provide no new independent credit. Freshness is evaluated per item (§23).
- A correct fresh transfer result can resolve a broad gameplay concern. When a specific gameplay difficulty is still open, show a single **Needs more practice** status and distinguish the correct assessment answer from the gameplay operation that remains unverified. An independently verified earlier repair appears as history, and a later miss or renewed difficulty may still affect the current status. Keep the complete evidence, internal classifications and events in the session report and export. Do not infer mastery or learning gains.
- Final results show topic, independent assessment results, a brief summary of what was demonstrated and what remains unverified, one row per concept, gameplay statistics, and expandable answer review. Retain `Play again`, `Choose another world`, `Export my progress`, and `Clear local progress` with confirmation. Omit recommended skills, next-focus prompts, and suggested learning pathways.

## 13. UI/UX specification and art direction

### 13.1 Route map and component layout

Use hash routes to work on GitHub Pages project URLs. Home `#/`, topics `#/topics`, play `#/play/:topic`, transfer `#/transfer/:topic`, results `#/results/:topic`, optional `#/about` for credits/scope. A direct play URL with valid topic starts orientation/new run; invalid/unsupported topic redirects to Topics with accessible message. Transfer without completed/explicitly exited game session redirects to play; results without saved report redirect to topics. Browser Back from active run triggers confirmation where feasible; use explicit UI navigation guard and do not rely on blocking browser unload. If state disappears, show clear restart path. No login.

| Screen | Content / layout | Primary actions |
|---|---|---|
| Home | Logo, tagline, brief explanation, a real screenshot or art assembled from licensed game assets, three concise steps (Play / Repair / Verify), small footer scope/credits | `Start playing` → topics |
| Topic select | 3 cohesive illustrated world cards, each with theme, code concept, 1-line learning outcome, estimated duration, local status if actual evidence exists | `Enter world`; Home |
| Play | Top toolbar with world name, challenge label (`1 of 2` or `2 of 2`), pause/mute/help. Main game on left, code+state panel on right. Contextual objective and interaction controls below. Feedback panel adjacent to game. | Move, interact, choose, retry, pause, leave |
| Checkpoints (play route) | Discovery shows strengths, difficulties and Challenge 2 focus. Practice shows the focus, whether it was handled independently and both challenges' gameplay counts. | Start Challenge 2; start final assessment or practise again |
| Transfer | Final assessment with focused code question, 1/3 progress, readable code and answer control; no answer or game view | Submit, Next, exit |
| Results | Transfer score, session summary, one status per concept, relevant mistake history, gameplay statistics, expandable answer review | Replay, choose topic, export, reset |
| About/credits | Prototype scope, input controls, educational limitation, asset sources, repository link if actual | Back, external credits |

Design for 1280×720 and 1440×900 desktop first. At ≥1100 px use two columns (~65% game / 35% inspector) with 16–24 px gap, top toolbar and compact bottom interaction panel; exact integer game scale can be 2× at 1280, 3× only when width permits. At 768–1099 px stack game above code/inspector if needed to avoid tiny text; keep objective and state visible near gameplay. Below 768, stack all panels, show touch direction controls and semantic action list. Full mobile polish is not release-critical, but the site should not overflow horizontally or hide critical controls. Never use CSS scaling that blurs pixel assets; let container scroll if a tiny display requires it.

Keep typography readable at 14–16 px body and 14–16 px code (minimum 13 px on compact layout). Use a system sans-serif (`Inter` only if bundled with verified licence; otherwise system-ui) for UI and system monospace (`ui-monospace`, Consolas) for code. A pixel font MAY be used for headings/logo only and must have verified licence. Use normal case, concise copy and clear visual hierarchy. Code line numbers, active line contrast, selectable text and scroll where needed. Do not use a novelty font for code or educational feedback. Use syntax highlighting via simple authored token rendering or a small bundled library; no external CDN.

### 13.2 Shared art direction

**References:** The Legend of Zelda: The Minish Cap (puzzle/dungeon design); CrossCode (readable interactive props, feedback and themed rooms); Pokémon Emerald (proportions, four-directional movement and overhead perspective). These are inspiration, not asset sources. Never extract or reproduce commercial game sprites, music, maps or logos. Use original room layouts and free/licensed assets.

**Primary asset pack:** Ninja Adventure by Pixel-boy / AAA, https://pixel-boy.itch.io/ninja-adventure-asset-pack . Publisher lists CC0. Download pack from source, inspect actual content and licences, select only assets needed. Use the same family across all worlds. Fallback: if a needed prop is missing, draw a simple original 16×16 symbol or recolour an allowed CC0 prop; do not mix inconsistent pixel scale/style. No paid asset dependency.

| Property | Specification |
|---|---|
| Pixel grid | 16×16 logical tiles; native pixel alignment; no smoothing |
| Perspective | Top-down three-quarter RPG style, same projection everywhere |
| Protagonist | One small recognisable ninja/adventurer sprite, four facing directions, idle/walk frames |
| Characters | Optional guide NPC using same pack, not required for core mechanics |
| Walls/floors | Same visual tile density, collision conventions and outline treatment |
| Interactables | Consistent pedestal, gate, portal, chest and rune silhouettes; labels/icons separate from sprites |
| Animations | Short 4-direction walk, interaction glow, collect, gate open/close, descend/return transition, reference arrow update |
| Visual accessibility | Selected object outline + label, success/error icon plus text; colour is never sole cue |
| Lighting | Restrained static glow or tile recolour; no expensive real-time lighting dependency |
| UI frame | Dark ink background, solid panels, restrained borders; no glassmorphism, neon gradient SaaS dashboard, generic AI hero art |

World palette (initial design tokens, tune after seeing chosen sprites):

| World | Floor/shadow | Mid tone | Accent | Light | Meaningful props |
|---|---|---|---|---|---|
| Loopwood Forest | `#294B36` | `#69884B` | `#A9BD71` | `#C5A16B` | moss, timber/stone gates, coins, accumulator chest, condition stone |
| Recursive Depths | `#252039` | `#514267` | `#8870AF` | `#C2A6DF` | carved stone, portals, base altar, stack/return runes |
| Memory Vault | `#182C3B` | `#34586C` | `#519CA6` | `#A1E0DC` | crystal storage cells, address badges, reference arrows |

Common UI tokens: page `#101821`, panel `#192530`, raised panel `#223240`, text `#F1F5F2`, muted `#B0C0C8`, border `#40505D`, focus `#F2D58A`, feedback success `#8ED5AC`, caution `#F4D086`, error `#FFB4AA`. Verify WCAG contrast at final rendered size; adjust tokens if needed. Avoid relying on green vs red. Keep accent unique per world but typography, buttons, spacing and status semantics shared. Use 4/8 px spacing base, 8–12 px radii for app panels; game art retains pixel edges. Design topic cards from cropped actual room art, not mismatched external images.

### 13.3 Asset manifest and implementation

Maintain `docs/ASSET_MANIFEST.md`: local filename, original filename/path in source archive, author, source URL, licence, modifications, dimensions/frame layout, game use. Import only chosen floor/wall variants, one protagonist, common props, 2–3 theme props per world, optional short SFX/music. Do not assume the asset pack has specific file names or precisely the props needed; inspect it during setup. Convert/trim sprite sheets locally only when necessary; preserve original files/credits as needed. Use spritesheet frame definitions checked against actual dimensions; do not crop arbitrary frames without visual inspection. Set asset URLs with `import.meta.env.BASE_URL` or Vite import URLs, not hardcoded `/assets/...` paths on project Pages.

Music and sound effects default on for fresh preferences; music attempts to start on page load when the browser permits it. The app keeps any saved mute preference; see §26.3 and §30.6. See §26 for independent music and sound effect controls and playback during learning activities. Use gentle success and correction cues alongside visible feedback. Respect `prefers-reduced-motion`: remove screen shake, looping effects, long transitions. No flashing or heavy particle effects. Use static local textures rather than huge full-screen background images.

## 14. Local persistence, privacy and export

Use a single versioned storage root `mindtrace:v1`, JSON validated at read. Save completed run summaries and preferences; in-progress session in memory only. Keep at most 20 recent completed attempts (plus aggregate evidence derived from retained records if needed, labelled accordingly). Limit logs to 2,000 relevant events/run and 2 MB total retained JSON; prune oldest optional logs first, never silently alter completed scores. If quota exceeded, catch errors, keep current run functional, offer immediate export, show non-blocking message. Corrupted/unknown version data: safely reset/ignore with notice; no crash. Do not store API keys or personal data.

Save completed gameplay evidence at the practice checkpoint under its own run ID. If replay begins, close that cycle without an assessment and link the new cycle by run ID. Export includes retained earlier replay records linked to the selected cycle and keeps their raw records and scores separate from the current assessment, while deriving cumulative concept statuses under §23. The JSON file contains schema and content version, anonymous run IDs, topic, seeds, variants, decisions, evidence, transfer items/results, relative timestamps and completion status. User-initiated export only. For pilot study, ask permission before collecting exported files; assign anonymous study IDs externally and avoid sensitive identifiers. Clear progress removes the local key after explicit confirmation. No analytics/tracking pixels, server logging beyond normal static hosting infrastructure, or automatic network transmission of learner events.

## 15. Testing strategy and technical acceptance criteria

### 15.1 Automated unit tests

Every engine function must be pure/testable without Phaser. Test named fixtures from sections 7–9 and independent assessment keys. Add generator tests across at least 200 seeds per implemented topic/difficulty-family combination (including targeted families), deterministic repeat seed, distinct signatures, valid expected trace, target opportunity, map reachability. Use bounded loops/recursion during tests. Test invalid input explicitly. Do not report success until test actually runs. Required examples:

| Area | Tests |
|---|---|
| Loops | inclusive/exclusive equality, zero iterations, positive/negative steps, nonzero accumulator, nonterminating direction rejection, iteration cap, invalid integer, exact trace and final sum |
| Recursion | call sequence and local frame values, base-only, nonzero base value, product, immediate parent, depth cap, invalid base/n, no premature pop, no combine before child returns |
| Pointers | bind, dereference read/write, copy pointer, alias write, reassign without value mutation, separate pointers after rebind, unbound pointer rejection, unique declarations |
| Decisions | unique correct choice, deduplicated distractors, wrong choice no mutation, correct one transition, stale revision rejected, repeat submission rejected |
| Diagnostics | error vs movement distinction, candidate/confirmation/refutation, ambiguous answer, repeated evidence in different contexts, no count for assisted retry, new variant repair evidence |
| Adaptive | unresolved skill priority, clean parallel path, refuted/ambiguous/assisted-only path, target-specific discrimination, two-variant cap even after failure, no duplicate/held-out signature, fallback and unavailable content, stable reason logging, duplicate completion rejection |
| Assessments | each key verified, form isolation, no answer until completion, no resubmit, incomplete not complete, primary vs secondary skill, no fake gain |
| Storage | empty/corrupt/version mismatch/quota exception, bounded retention, export content, clear confirmation, no identity |
| Map | spawn and objects bounds, occupancy, BFS reachability, same seed same choice location, movement cannot mutate semantic state |

Review actual C++ outputs of fixed examples with independent implementation or small trusted compiler harness during development to guard against model errors. Do not execute arbitrary uploaded source. Keep expected traces in tests separate from implementation (do not use simulator output itself as its only expected answer).

### 15.2 End-to-end manual/browser acceptance tests

Run on built site, not only Vite dev server. Use Chromium (Chrome/Edge), Firefox if available, and at least one narrow viewport. Playwright should automate key route/session flows through accessible DOM controls (same intent pipeline), plus at least one actual keyboard game interaction per implemented world. Verify Phaser visual output manually; DOM test alone does not validate canvas visuals.

| ID | Acceptance scenario | Expected result |
|---|---|---|
| E01 | Fresh browser opens public URL | Home loads, no login, no 404/console errors, Start playing visible |
| E02 | Enter Loopwood | Orientation then room with code and real initial state; no conventional quiz before play |
| E03 | Walk into walls, navigate past wrong object | No concept error or mastery change |
| E04 | Intentionally exit L-ENTRY at i=3 after completing first two iterations | Wrong action recorded once, state stays i=3/sum=3, targeted confirmation and preview, no progression |
| E05 | Confirm false for 3<=3; retry correctly | L_BOUND supported evidence; original error preserved; retry marked assisted; sum eventually 6 |
| E06 | Finish entry and target fresh boundary variant | Different valid parameters, same targeted rule, no hint until needed |
| E07 | Correct independent target in new room | Repair evidence recorded only if all target opportunities qualify. The practice checkpoint reports independent performance and offers both actions. |
| E08 | Deliberately fail new variant | Immediate contextual repair in Challenge 2. The practice checkpoint shows assistance and still offers assessment. |
| E09 | Recursion f(3), try wrong return caller and wrong combined value | Separate R_LIFO and R_RETURN feedback; correct stack trace and result 6 |
| E10 | Pointer p/q alias test (if world shipped) | Shared writes visible, rebind updates only selected pointer, no actual-address claims |
| E11 | Transfer attempt | Different code, no hints/feedback until all submitted; score equals exact answers |
| E12 | Reload completed result / clear data | Completed result retained when permitted; clear removes local data; no crash in private browsing |
| E13 | Pause/resume, exit/restart, rapid repeated E | No double scoring, state retained on pause; explicit fresh run on restart |
| E14 | Use keyboard only / accessible choices | All required decisions possible; focus visible; no canvas trap; no hover-only critical info |
| E15 | Browser narrow screen, mute, reduced motion | No inaccessible required content; control alternatives; settings respected |
| E16 | GitHub Pages deep URL and asset load | Hash route works, correct repo base path, no missing assets; no secret/API dependency |
| E17 | Disable network after all relevant assets loaded | Core current run works without external service; lazy next-world assets may require initial load (do not promise full offline reload without service worker) |
| E18 | Export and inspect pilot JSON | Actual logged state matches results, no PII, assisted decisions not scored independent |
| E19 | Clean entry in each shipped world | Discovery shows independent strengths and one fresh parallel variant. Practice waits for the learner to choose assessment or replay. |
| E20 | Two different entry errors in same world (boundary vs accumulation; base vs return) | Different ranked target and validated discriminating task constraints; selected reason/evidence recorded |
| E21 | Correct confirmation / skipped confirmation / hint before first action | Refuted or uncertain hypothesis handled without false certainty; assisted action never independent |
| E22 | Mixed target success/failure or hinted target decision in Challenge 2 | No `repair_pass`. Transfer remains accessible. A perfect fresh score leaves the specific gameplay difficulty visible once under **Needs more practice**. Assistance without an observed error provides no gap or independent credit by itself. |
| E23 | Generation exhausts attempts/fallbacks; repeated completion callback | Honest unavailable-practice path; never repeat held-out task, never start third variant, no duplicated logs |
| E24 | Practise again in each shipped world | Separate linked records survive reload, both new traces have unseen signatures, and the new adaptive challenge uses cumulative linked-cycle evidence updated by the latest entry. No assessment form is exposed until chosen. |

### 15.3 Performance and reliability budgets

Targets to measure on an ordinary laptop, not claimed results: initial usable Home within ~3 s on reasonable broadband; game room ready within ~2 s after assets loaded; interaction-to-state response within 100 ms excluding intentionally visible animation; stable 30–60 fps while moving; no memory growth from repeated world mount/unmount. Keep initial compressed JS/CSS ideally under 1.5 MB (Phaser may dominate); lazy-load Phaser/play route and world-specific assets, use small sprite sheets/audio and target <5 MB transferred for one fully loaded world. Measure actual production bundle/network sizes and note if targets missed; never sacrifice educational correctness for size. Clean up Phaser scene/input/event listeners and textures on teardown; no duplicate game instances after React StrictMode mount. Avoid React rerender on every movement frame. No remote model calls. Local CPU bounded by validated content generation. Provide loading and friendly recoverable error states for asset/scene failures.

## 16. Evaluation plan for ConstructEd

### 16.1 Problem validation

Before pilot, ask 5–10 introductory computing learners (if available) and/or tutors about specific execution-tracing barriers. Use voluntary, non-leading prompts: `Which of loops, recursion, and pointers is hardest to reason about?`, `What happens when you get a tracing question wrong?`, `Can you describe a specific mistake?`, `What feedback helps you understand why?` Record anonymised themes and counts only from actual responses. Avoid asking participants to disclose grades or personal information. If no interviews completed, explicitly state that the problem is a working hypothesis based on the team's computing experience and literature, not a validated finding. Use the verified references in §22 as the starting literature for the submission; identify what each supports and avoid claiming that those studies validate our exact tags, two-challenge structure or educational effectiveness. Do not claim that gamification alone improves learning.

### 16.2 Small pilot protocol

Target 10–20 consenting adult introductory computing students, if recruitment/time permits. Prefer one topic (Loops) for consistent evaluation and manageable sample size; do not split a tiny pilot across three unrelated treatments. Report actual N and exclusions. This is a formative pilot, not a statistically powered efficacy trial.

1. Assign anonymous IDs (e.g. S01), obtain consent to use anonymised results for hackathon evaluation; record only broad prior exposure/experience needed for interpretation, not names in export.
2. Administer a 3-item unassisted conventional pre-test, form A or B; alternate assignment across participants to reduce form-order bias. No explanations/feedback on pre-test. Pre-test is **outside the normal gameplay-first product flow** (e.g. printed/locally administered study form or explicit pilot route hidden from normal navigation).
3. Have each participant play the same topic's MindTrace workflow. Keep music and sound effects off for all main-pilot sessions and record that condition. Record variant seeds, diagnosed patterns, assistance, completion and technical issues. Do not coach answers beyond the app; record any extra help. Let them stop voluntarily.
4. Administer the other comparable held-out form as the independent post-test, with no hints and before showing answers. Use the separately assigned fixed pilot form as post-test, not the personalised product assessment; prevent adaptive-assessment feedback from contaminating the pilot post-test. Exclude exact pre/post items from all gameplay and repair content. Use equivalent administration conditions and time allowance (no speed scoring).
5. Collect short voluntary feedback: `How clear was the relationship between actions and code?` (1–5), `Did the feedback help you understand why your answer was wrong?` (1–5, N/A if no error), `What was confusing?`, `Would you use this for revision?` (yes/no/unsure). Record actual quotes only with permission and anonymisation.
6. If feasible, assign a small comparison group to equal-time conventional tracing practice with feedback (random or alternate assignment; document method). Same pre/post counterbalancing. If no comparison group, describe results as pre/post association, not causation. A delayed unseen check would test retention but is deferred unless time permits.
7. After the planned post-test, show one gameplay choice that the participant corrected. Ask them to explain the rule in their own words and why their previous choice was wrong. Then present a fresh tracing item about that rule without hints or answer feedback. Use an item held out from gameplay and both fixed forms. Record the actual anonymised explanations, independent answer and any help separately from the pre/post scores. Record skipped checks and cases with no applicable gameplay mistake.

### 16.3 Metrics and reporting

For each completed paired run: `preCorrect`, `postCorrect` (0–3), `gainItems = postCorrect - preCorrect`, `gainPercentagePoints = 100*(postCorrect-preCorrect)/3`. Report mean pre/post, mean paired gain, counts improved/unchanged/worsened and sample size; use medians/ranges where informative. Compare groups only if actual data collected and disclose baseline differences and small N. Report completion rate = completed runs / started runs, frequency of supported misconception tags, fraction of targeted gaps later independently repaired (denominator explicitly eligible gaps with a separate verification opportunity), transfer item performance, usability responses and any bugs. Do not treat an assisted retry as improvement. Report all relevant results, including failures. Report target selection counts, practice unavailable cases and whether held-out items directly measure the repaired skill; do not count secondary skills as transfer-verified. For diagnosis validity, optionally ask a consenting subset to explain reasoning before feedback and have a reviewer compare it with candidate tags, reporting disagreements/ambiguous cases without inventing precision. Compare first-attempt performance only on comparable opportunities; never use assisted retries as evidence of pre/post gain. Do not cherry-pick successful participants. Participants with incomplete paired assessments excluded from paired gain but included in attrition reporting; explain missing data.

Create `docs/EVALUATION.md` with research question, participants, procedure, assessment forms, data dictionary, actual findings, limitations and next experiments. If no pilot is possible, include a transparent evaluation plan and actual technical tests/user walkthroughs; do not invent results. A tiny pilot, short-term learning check, differing item difficulty, prior experience, novelty effect and lack of control limit generalisation. Do not infer long-term retention or mastery from 3 questions. Use real charts only after actual data exists.

## 17. Implementation phases, gates and team split

Build a vertical slice before adding worlds. Do not spend the first days on landing-page cosmetics, AI integration or huge asset collection.

| Phase | Deliverables | Gate |
|---|---|---|
| 0 — Setup | Repository, official template, strict TS, scripts, licences, selected assets, CI skeleton | Clean install, dev and production build run |
| 1 — Loop vertical slice | Room movement, interaction bridge, L-ENTRY semantic trace, HUD and immediate repair | E02–E05 and loop logic tests pass |
| 2 — Adaptive learning (implemented) | Integrate model-tracing-inspired diagnosis, contextual scaffolding, evidence model, one targeted/parallel variant, checkpoints, transfer bank, report and persistence/export in BOTH existing Loops and Recursion slices | E03–E09, E11–E14, E18–E24 pass for relevant paths; two differing misconceptions produce different meaningful tasks; two variants per cycle and optional replay before assessment |
| 3 — Recursion completeness review | Close any gaps in the existing Recursion vertical slice and verify full integration from Phase 2; do not rebuild a working scene | R fixtures and E09/E19–E23 pass; two complete worlds |
| 4A — Concept registry | Register existing trials, separate world presentation and concept semantics | E33–E35 plus E01–E32 regressions |
| 4B — Core concept expansion | Advanced for, while, do-while; same forest map and full V2 flow | E36–E40, per-trial semantic, diagnostic and assessment gates |
| 4C — Recursion expansion (implemented locally) | Shared invocation/frame contract; advanced linear, tail and branching recursion (§25) | E46–E54 and existing regressions |
| 4D — Adventurer's Journal | Game-styled read-only profile and future Personal Quests design boundary | E42; preserve E01–E40 and E46–E58 |
| 5E — Loop depth (approved, after Arrays and Memory Vault) | Break/continue and bounded nested loops (§28) | E41 and E68–E70 |
| 4E — Personal Quests v1 (implemented) | Concept-practice from pasted C++ or .cpp files; quest orchestration and journal integration | E43–E45, preserve existing regressions |
| Later — Other input/language support | Deferred; pointers/references are approved in §28 | No core release dependency |
| 5A — Learning-Aware Audio | Approved P1 audio polish (§26); local licensed music/SFX, shared playback, silent assessments | Audio gates A01–A05; existing regression suite |
| 5B — First-run guide and readable reports (implemented; learner follow-up pending) | First-room modal, shared plain-language report and journal (§27) | E60–E64 plus existing regressions |
| 5C — Integration foundation and Personal Quests V2 (approved) | Remove specific two-world assumptions; broaden reviewed matching for existing trials (§28) | E65–E66 |
| 5D1 — Array Ruins (approved) | Three array trials, complete learning and quest pipeline (§28) | E67, E69–E70 |
| 5D2 — Memory Vault (approved) | Three pointer/reference trials, complete learning and quest pipeline (§9, §28) | E10, E68–E70 |
| 5F — Question-family and adaptive learning refinement (implemented on main; learner validation pending) | Structural variation, independent assessment and contextual diagnosis for six Array/Memory trials; reusable family contract (§29) | E72–E78; full CI under §28.8 |
| 5G — Educational positioning and judge-ready UX (approved; next) | Purpose-first homepage, concept navigation, clearer adaptive evidence, compact About content and default-on SFX (§30, §26.3) | E79–E83, A01–A05; full CI under §28.8 |
| 5H — Personal Quests V3 / Custom Quest Engine (implemented locally; release gates pending) | Browser-local bounded exact traces, one reusable custom RPG map, mixed-concept decisions and evidence-linked existing practice/assessment (§31) | E84–E90; stable V2 fallback; §28.8 CI |
| 5I — Personal Quests V3.1 / Learning Experience and Journal Integration (implemented locally; release checks pending) | Quest creator, examples, dedicated Journal view, diagnosis and linked learning reports; P1 rejection guidance and reviewed skill coverage (§32) | E91–E97; §28.8 CI and §16 pilot |
| 5 — Polish | Final assets, responsive UI, audio/reduced-motion, accessibility, error states, performance review, pilot | Complete deployed walkthrough and real pilot findings or honest limitations |
| 6 — Release | Freeze features, test production URL, public repo/README, evidence doc, video, submission write-up | Release checklist complete |

If two developers: Developer A owns pure engine, validation, learning/adaptation, assessment tests and content correctness; Developer B owns Phaser scene, input bridge, room rendering, art and React UI/deployment. Agree on typed intent/snapshot contracts before parallel work. Both review C++ semantics and run end-to-end flows together. If solo, follow vertical slices. No need to assume team size or use elaborate project-management infrastructure. Keep commits small and descriptive (`feat: implement loop condition decisions`, `test: cover recursion unwind`), merge only passing changes; no AI-generated giant replacement of stable code.

Suggested internal schedule (planning assumption, not verified event closing time): Dec 11–14 setup + loop slice; Dec 15–17 adaptation/transfer; Dec 18–20 recursion review and registry; Dec 21–23 core loop trials if stable; Dec 24–26 polish/pilot; Dec 27 feature freeze and submission preparation. Third-party event listing shows Dec 29, 2026 date only; verify exact official time zone and submit early. If schedule slips, cut optional trials, Pointers, import, profile and visual extras before core learning cycle/evaluation. Begin pilot preparation during phase 2, not after all implementation.

## 18. Static deployment and release

- Public repository name target `MindTrace` (actual case matters). Use Vite `base: '/<actual-repo-name>/'` for a project site; `/` for root user site/custom domain. Configure hash routing and all asset URLs correctly. Avoid hardcoded localhost or absolute root asset URLs.
- In repository Settings → Pages select GitHub Actions as deployment source. Use official Vite static deployment example as baseline: checkout, setup Node version, `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, upload `dist` with Pages artifact action, deploy with required Pages and OIDC permissions. Use currently supported pinned action versions after checking docs. Pull request CI validates without deploying; default branch deploys only after all checks pass. Do not require any secret API credentials.
- Test `npm run preview` with production build and actual project base; open deployed public URL in incognito. Test refresh/deep route, all assets, both major worlds, optional pointer if shown, pause, transfer and result. Verify repository and video links accessible to unauthenticated judges. Check on different computer/browser if possible.
- Tag stable release `v0.1.0-constructed` (or actual release tag). Keep known-good commit and rollback plan; after feature freeze fix only blockers. Record commit hash, live URL, date and measured test output in README. Do not claim a deploy exists until Actions succeeded and URL was manually verified.
- Free operation assumes GitHub Pages eligibility and ordinary public repository use. No chargeable hosted services. Development requires local Node, internet to install dependencies/assets and GitHub account; ongoing gameplay requires ordinary browser/static site access, not inference. No guarantee of full offline reload unless separately built and tested.

### 18.1 README minimum

Product problem/solution, supported world(s), controls, local setup and exact scripts, screenshots from actual build, live demo link, architecture summary, supported subset and exclusions, education/diagnosis limits, asset credits, known issues, contributor/AI-tool disclosures if applicable, link to BUILD and EVALUATION. Include accurate list of what is implemented vs proposed. `BUILD.md` remains canonical behaviour; README should be short and user-facing.

## 19. Judge demonstration and submission package

### 19.1 Recommended demonstration sequence (actual live behaviour)

Aim for a compact video (about 2–3 minutes, not an asserted event rule) and a public playable site. Use a genuine fixed demo seed if useful; all actions remain real, not scripted outputs. The preferred path:

| Segment | What to show |
|---|---|
| 0:00–0:15 | Problem: knowing syntax is not the same as understanding execution; introduce target learner |
| 0:15–0:35 | Topic selection and immediate Loopwood gameplay; show synchronised C++ state and condition gates |
| 0:35–1:00 | Intentionally choose exit at i=3 in `<=3` loop; show contextual confirmation, suspected misconception, concrete visual repair and retry |
| 1:00–1:25 | New variant with different values targeting boundary; show correct independent decision; proceed to transfer without third gameplay challenge |
| 1:25–1:45 | Brief real Recursion or Pointer world glimpse showing same engine/art but different semantics; do not imply unsupported worlds work |
| 1:45–2:05 | Actual independent transfer assessment and result from a completed run; explain why game completion is insufficient |
| 2:05–2:30 | Real evaluation findings (if any), architecture (deterministic, local, no paid API), scope/limitations and next steps |

Edit out repetitive walking/iterations if recording, but don't fake continuity of learning evidence or imply skipped functionality exists. A user-facing `Quick demo` link MAY start a normal seeded run at entry (not inject fake scores or prior answers). The normal topic picker must remain fully usable. Explain that rule-based and procedural logic drive adaptation; if coding agents helped develop the software, disclose appropriately rather than branding the runtime as AI-powered. Do not showcase a screenshot-to-game feature unless actually implemented and validated within supported subset.

### 19.2 Submission package checklist

- [ ] Official event eligibility, team requirements, intellectual-property rules, deadline/time zone and exact submission fields checked.
- [ ] Brief project write-up covering actual educational problem, audience, inspiration, solution, creation process, challenges, evaluation and future plans.
- [ ] Public live prototype URL verified in an unauthenticated browser.
- [ ] Public repository with reproducible build and asset credits, linked BUILD and evidence docs.
- [ ] Short video demonstrating one full causal diagnosis→repair→new challenge→transfer flow, plus other implemented topic(s).
- [ ] Actual screenshots, no mockups presented as real functionality.
- [ ] Evaluation report with collected results or explicit incomplete-pilot statement and detailed plan; no fabricated improvement numbers.
- [ ] AI-use/third-party asset disclosures and team contribution details as applicable.
- [ ] Known limitations: supported constructs, small content bank, local-only progress, formative pilot and no claim of general C++ mastery.
- [ ] Submit early and verify successful submission in official portal.

## 20. Release definition of done (hard acceptance gate)

The prototype is submission-ready only when all core items below are true. An unchecked box is an outstanding blocker or explicitly deferred item; do not automatically mark all complete.

- [ ] At least Loops and Recursion are complete, polished, publicly playable and run the same shared game engine. Pointers complete or explicitly hidden/marked unavailable.
- [ ] Player enters gameplay directly after selecting topic and short non-academic orientation, with no mandatory conventional pre-quiz.
- [ ] Every scored action maps to a semantic operation; no points for physical movement alone. Mistakes stop progression, confirm reasoning, demonstrate repair and allow retry without reset.
- [ ] Correct state traces match C++ expected semantics; all fixed fixtures, negative tests and generator tests pass.
- [ ] Exactly one fresh targeted or parallel practice challenge uses different valid parameters and discriminating semantic opportunities; no third challenge or extra variant is automatically added. Seeds, target, source evidence and planner reasons are recorded.
- [ ] At least one reproducible wrong-action path and one clean path per shipped world; no hardcoded diagnosis for arbitrary movements.
- [ ] Three unseen independent items per completed world; feedback hidden until completion, actual score and evidence-based statuses, no false mastery claim.
- [ ] UI uses coherent 16×16 pixel art, same protagonist/style, distinct themed environments, readable C++ state and visible controls. All art/audio licensed and documented.
- [ ] No required paid APIs, accounts, server or database; production build works without keys; no private data exposed.
- [ ] Keyboard controls and equivalent accessible decision controls work; mute/reduced-motion and responsive layout do not block interaction.
- [ ] No missing assets, route errors, duplicate semantic submissions, uncaught errors or impossible generated rooms on deployed tested paths.
- [ ] All lint/typecheck/unit tests/build pass; browser acceptance results documented; actual metrics measured and unmet noncritical targets disclosed.
- [ ] Pilot export works and actual evaluation or transparent plan documented. No fabricated evidence or guaranteed learning/winning claim.
- [ ] Public URL, repository, video and final submission are verified; official requirements checked.

**Preserve §24 core gates and implement §25 incrementally; prioritise polish, pilot and release over further optional breadth.** The prototype's quality is defined by the complete educational loop, not by the number of features, volume of generated code or number of supported subjects.

## 21. Risks, mitigations and future scope

| Risk | Mitigation / scope decision |
|---|---|
| Game becomes quiz with decorative scenery | Require each gate/prop/frame/cell to correspond to actual execution state; review every scored action |
| Accidental movement misclassified | Explicit commit and confirmation; no scoring raw navigation |
| Generator wrong or unsolvable | Bounded subset, deterministic semantic validator, BFS, seed tests, curated fallback |
| Feedback guesses misconception | Candidate labels, confirmation, refutation, ambiguous arithmetic category |
| Adaptive practice superficial | Preserve target rule and require a discriminating opportunity; defer automatic difficulty progression to future scope |
| Repeated content leaks test answer | Separate assessment forms and signature exclusion, replay-labelled practice |
| Learner finishes with help but seems mastered | Separate assisted completion, repair evidence and transfer score |
| Three worlds dilute polish | Two-world release floor; no unfinished playable world |
| Asset mismatch or copyright | Single CC0 family, original layouts, manifest, no commercial-game extraction |
| Browser deployment issues | Hash routing, base-aware URLs, CI, incognito production QA |
| Pilot too small or unavailable | Transparent limitations, formative findings, realistic next evaluation, no fabricated claims |
| AI development introduces overengineering | Core pure TS; explicit contracts, small commits, tests, no mandatory LLM |

After ConstructEd, potential extensions: optional harder/enrichment challenges after independent repair, calibrated knowledge tracing with sufficient data, broader C++ syntax with a formal parser/semantic model, arrays and references, question screenshot import with validated multimodal extraction, accessible additional mechanics, teacher-authored content, longitudinal retention studies, optional cloud syncing with consent. These are future possibilities, not requirements or demonstrated features. Do not position prototype as all-subject platform.

## 22. References and verification notes

### 22.1 Learning-science rationale (research references)

The following references inform the design, not a claim of product efficacy. Read the relevant paper/documentation before borrowing specific methods or making quantitative claims. Original C++ prompts, distractor tags, thresholds and game content are MindTrace's authored prototype designs.

| ID | Source | Application and limit |
|---|---|---|
| R1 | Sirkiä & Sorva (2012), [Exploring programming misconceptions: an analysis of student mistakes in visual program simulation exercises](https://research.aalto.fi/en/publications/exploring-programming-misconceptions-an-analysis-of-student-mista/) | Step-level errors in simulation motivate diagnosis; a single wrong click does not prove a mental model. |
| R2 | [Explain Trace: Misconceptions of Control-Flow Statements](https://doi.org/10.3390/computers12100192), Computers 12(10), 192 (2023) | Fine-grained control-flow error patterns motivate loop trace and contextual confirmation. |
| R3 | Kiesler (2022), [recursion mental-model research, PPIG](https://www.ppig.org/papers/2022-ppig-33rd-kiesler/) | Motivation for distinguishing recursive descent, termination and return-flow understanding. |
| R4 | Shute (2008), [Focus on Formative Feedback](https://doi.org/10.3102/0034654307313795) | Specific, timely, supportive feedback; do not assume immediate feedback is optimal for all tasks. |
| R5 | Australian Education Research Organisation, [Mastery learning practice guide](https://www.edresearch.edu.au/guides-resources/practice-guides/mastery-learning-practice-guide-full-publication) | Corrective instruction and practice based on observed performance; no guarantee two challenges achieve mastery. |
| R6 | Shute and colleagues, [Stealth assessment and digital learning game design](https://ialt.education.ufl.edu/2024/05/06/stealth-assessment-and-digital-learning-game-design/) | Map game decisions to competency evidence; MindTrace uses explicit semantic choices, not an inferred psychometric score. |
| R7 | Barnett & Ceci (2002), [When and where do we apply what we learn? A taxonomy for far transfer](https://doi.org/10.1037/0033-2909.128.4.612) | Distinguish immediate near transfer to held-out C++ snippets from far transfer or durable learning. |
| R8 | [CTAT cognitive tutoring tools](https://github.com/CMUCTAT/CTAT) | Model-tracing / example-tracing tutoring as architectural inspiration, not a runtime dependency or a claim that our rule engine is CTAT. |

### 22.2 Open-source implementation references

| ID | Repository/documentation | Concrete pattern to inspect |
|---|---|---|
| S1 | [OpenDSA](https://github.com/OpenDSA/OpenDSA), [JSAV proficiency exercise docs](https://opendsa.readthedocs.io/en/latest/JSAVExercise.html), [JSAV exercise API](https://jsav.io/exercises/exercise/) | Model solution vs learner step, gradeable actions, repair without confusing navigation with semantic state. |
| S2 | [OATutor](https://github.com/CAHLR/OATutor), [README](https://github.com/CAHLR/OATutor/blob/main/README.md) | Skill-indexed problem selection, modular scaffolds and logging; do not import BKT or optional Firebase architecture. |
| S3 | [PrairieLearn](https://github.com/PrairieLearn/PrairieLearn) | Parameterised task variants, separation of authored content and grading; no Python or service dependency. |
| S4 | [CTAT](https://github.com/CMUCTAT/CTAT), [pyBKT](https://github.com/CAHLR/pyBKT) | Tutoring model concepts and possible future calibrated knowledge tracing; no installation or copying required. |
| S5 | [fast-check](https://github.com/dubzzz/fast-check) | Optional dev-only property-based generator tests; never replace fixed expected trace fixtures with self-comparison. |

Core literature and OATutor/JSAV documentation were checked at the reference/description level; other links are follow-up reading references from the research discussion. External source implementations have not been integrated or tested in MindTrace. Inspect actual source and licence at the chosen revision before copying code; default to original TypeScript. Record implementation reference paths/commit and attribution if used. Do not claim endorsement or formal replication.

### 22.3 Existing product and technical references

Product scope is based on the team's MindTrace design discussion (gameplay-first diagnosis, three programming topics, top-down pixel art, free browser implementation, polished ConstructEd demo) and the earlier pasted brainstorming transcript. The later decisions in this document supersede that transcript's platformer and arbitrary-upload emphasis. Technical choices and thresholds here are specifications, not measured outcomes.

- ConstructEd official page (verify live rules before submission): https://constructed-2026.devpost.com/
- ConstructEd reproduced description, tracks and approximate scoring breakdown: https://www.startupnetworks.co.uk/links/category/24-programmes-competitions/ (ConstructEd 2026 entry; official page takes precedence).
- Independent deadline listing (Dec 29 date only, exact time not confirmed): https://hackathontracker.com/hackathons/constructed-2026-1seb7/
- Official Phaser 3 React TypeScript starter: https://github.com/phaserjs/template-react-ts
- Phaser starter reference: https://phaser.io/news/2024/03/phaser-3-and-react-typescript-template
- Vite static deployment: https://vite.dev/guide/static-deploy
- Ninja Adventure CC0 asset pack: https://pixel-boy.itch.io/ninja-adventure-asset-pack
- Art inspiration: The Legend of Zelda: The Minish Cap, CrossCode, Pokémon Emerald (reference only; no copyrighted assets copied).

As of the v1.1 revision, the team reports initial Loops and Recursion implementation, but the repository, runtime, test results, pilot and deployment have not been independently inspected for this revision. This file specifies intended behaviour, not completed implementation. The official ConstructEd event requirements should be checked directly because the rubric used here was available through a reproduced listing, and the official deadline time was not independently confirmed. Exact package versions and selected asset files must be resolved during repository setup and recorded. All additional defaults are explicitly scoped to the prototype.

---

**Final build mandate:** Build a visually cohesive top-down game in which the player executes programming logic. When a committed decision reveals a possible misconception, stop semantic progression, confirm the reasoning, visually repair it, let the learner retry, generate a genuinely different targeted challenge, and finally verify independent understanding with unfamiliar C++ code. Deliver that workflow reliably, at zero required runtime cost, before expanding scope.


---

## 23. Adaptive Engine V2 — normative amendment (P0)

**Implementation status.** Implemented in Loops and Recursion. This section supersedes any conflicting wording in §§5, 7–8, 10–12, 14–17 and 20. Keep all unrelated requirements. Do not rebuild the existing game engine, introduce a third challenge, add a backend/LLM, or change the visual identity.

### 23.1 Educational objective and flow

Address ConstructEd's goal of deeper understanding, overcoming learning barriers and exploring knowledge in new ways: diagnose faulty execution reasoning, provide contextual correction, personalise fresh practice and verify independent application to unfamiliar C++. Two challenges per cycle remain mandatory when content is available. Discovery checkpoint → targeted/parallel Challenge 2 → practice checkpoint → optional fresh two-challenge replay or three-question final assessment → report. No forced replay, recommendations in the final report or claims of durable mastery.

### 23.2 Persistent learner evidence

Extend the existing Evidence, rankGaps, planPractice, testsGap, generateVariant and session controller contracts; no competing learner-model store. Derive a same-trial snapshot from linked archived cycles in chronological order plus active evidence; enforce skill applicability (§24). Preserve immutable separate run records, scores and events. Optional replay retains cumulative evidence; a new standalone session may start fresh. Namespace evidence IDs by run/variant/decision; deduplicate imported records. Keep each gap's skill/tag, open/verified/refuted state, confidence, distinct semantic error contexts, source evidence IDs and verification IDs. Track exposed gameplay/assessment signatures, chain ID, included run IDs and policy version. Rebuild deterministically from retained records; incomplete/pruned history must not imply success. Preserve legacy versions without retroactive repair credit. Clear local progress clears history. No accounts or network transmission.

### 23.3 Continuous independent verification

Snapshot open gaps before each fresh variant, including replay Challenge 1. At completion, evaluate every previously open gap using its discriminating predicate, or direct meaningful skill opportunities for a generic gap. Award linked repair_pass (specific) or independent verification (generic) only if the variant is unexposed and separate from the original error, at least one relevant opportunity exists, all relevant opportunities were independently correct on their first committed attempts, and no contradictory evidence occurred for that gap in the variant. Prefer two opportunities where natural; one is sufficient for a naturally single decision. Exclude hinted, guided, revealed, repeated, retry and one-option decisions. Emit once per gap/variant, linking original observations and successful decision IDs. No opportunity means unresolved, not failed. Refutation does not erase the original error. Later contradictory evidence reopens the gap. Assistance alone may guide practice but does not prove a misconception. Apply identical standards to selected and incidental gaps.

### 23.4 Deterministic adaptive selection

After Challenge 1, verify eligible prior gaps and rebuild the cumulative snapshot. Rank open actionable gaps: (1) supported specific misconception (confirmation or two distinct unassisted contexts), (2) suspected specific misconception, (3) generic unresolved skill error, (4) assistance-only practice need. Tie-break by descending distinct unassisted error contexts, stable topic skill order, then earliest evidence. Exclude verified/refuted tags unless new evidence reopens them. No raw click counts, speed or invented mastery probabilities.

Try ranked targets in order using bounded validated generation; select one highest-ranked feasible target. If a target is unavailable, log why and retain the gap. When no actionable gap remains, use fresh parallel equivalent practice. If no valid plan exists, use the existing honest practice-unavailable path and allow assessment or exit. No additional automatic variants. Log selected reason, ranked candidates, source IDs, seed, template/version, signature, validation and rejection reasons. At discovery checkpoint explain the actual target, including earlier-cycle evidence when applicable. At practice checkpoint show whether the target and other relevant gaps were independently verified, and what remains unresolved. No upcoming answers.

### 23.5 Discriminating generation

Keep the bounded semantic simulator and comparable difficulty. A target opportunity is valid only if canonical correct execution differs from the misconception's predicted outcome. Changing a seed alone is insufficient. Prefer more discriminating opportunities and incidental unresolved-gap coverage among comparable valid candidates, then seeded ordering. Allow isolated changes to already taught parameters/operations; never introduce an untaught operation to manufacture a weakness. Preserve existing iteration/depth and safety bounds.

| Target | Required feature |
|---|---|
| Inclusive/exclusive boundary | Exact equality with relevant comparator |
| Loop termination | Explicit false continuation check |
| Counter update | Distinct unchanged and updated values; non-unit only if taught |
| Accumulation overwrite | Nonzero prior sum, distinct correct and overwrite outcomes |
| Recursive base | Both recursive and terminal branches, reachable base |
| Child argument | Distinct correct and incorrect child arguments |
| Return expression | Relevant nonzero operands and distinct incorrect result |
| Return order | At least three live frames and distinct immediate/older caller |

Example: sum=5, i=2, sum+=i produces 7, not 2; a zero prior sum may conceal overwrite reasoning. Validate full traces, choices, map reachability, signature freshness and exclusion of all reserved assessment signatures. Use existing curated fallbacks only if equally valid and fresh. No hidden answer leaks through repairs or checkpoints.

### 23.6 Personalised independent assessment

Keep three questions per completed assessment, no hints, gameplay visualisation, edits or correctness feedback until all submitted. Preserve fixed A/B questions and keys as comparable pilot/regression fixtures. Build a separate reserved skill-tagged product bank, initially at least three distinct items per primary skill (12 per world for the current four-skill worlds). Direct L_UPDATE and R_CALL coverage is mandatory. Use authored items and/or bounded deterministic templates; verify keys independently, not solely with the runtime simulator. Each item records stable ID, topic, primary and optional secondary skills, direct misconception tags, semantic signature, template/version, comparable difficulty, code, prompt, distinct options, correct answer and explanation. A specific tag is verified only by a genuinely discriminating item; a generic skill item must not be labelled specific verification. Secondary tags are not direct credit.

At Start final assessment, freeze the three-item manifest from the cumulative snapshot. Do not select/expose items on replay. Filter by topic AND selected trial's eligible assessment/skill scope, taught operations, valid key, unseen semantic signature and no gameplay/repair/pilot-form overlap (§24). Select in this order:
1. Most recent actual Game 2 target, even if repaired, preferably direct misconception coverage; otherwise direct primary-skill coverage with limitation recorded.
2. Highest-ranked other unresolved gap, preferring distinct primary skill.
3. Other unresolved gaps, then unverified skills, then diverse broader topic coverage. Clean runs select diverse skills. Seeded tie-break among equally suitable items.

If a priority lacks coverage, log the limitation and choose the next eligible item. Three questions cannot guarantee complete coverage. Do not claim untested skills or tags verified. Reserve all finite generated assessment signatures from gameplay generation/fallback/repair. Track exposure on display, including incomplete attempts when detectable. If fewer than three fresh items remain, use clearly labelled repeated items to fill only available slots; repeated items provide no fresh transfer credit. Report mixed freshness honestly. If fewer than three valid distinct items exist overall, show unavailable/incomplete assessment; no duplicate or fabricated items.

Freeze selected IDs, signatures, primary skills, direct tags, reasons, source evidence IDs, seed, bank version, freshness and answer ordering. Grade the immutable manifest, not a mutable form index. Export actual coverage and unassessed priorities. Keep pilot A/B pre/post forms separate from personalised assessment, with no intervening answer feedback before pilot post-test.

### 23.7 Learning report and local persistence

Keep three user-facing statuses: Understanding demonstrated, Needs more practice, Not assessed. Derive them from cumulative evidence and fresh completed direct assessment results, not historical error totals. Fresh direct specific-tag transfer may verify that tag if it discriminates the misconception; generic skill success alone cannot clear a specific unresolved gap. Later contradictory evidence takes precedence. Correct gameplay evidence is distinguishable from independent code transfer; no claim of retention or durable mastery. Preserve separate current-cycle gameplay counts, actual assessment score, item freshness, evidence history and linked archives. No next-focus suggestions. Respect existing bounded local storage, privacy and clear/export behaviour.

### 23.8 Research and implementation references

- OATutor: https://github.com/CAHLR/OATutor — skill-indexed steps and adaptive tutoring; adapt cumulative evidence architecture, not its entire stack or uncalibrated BKT probabilities.
- OpenDSA/JSAV: https://github.com/OpenDSA/OpenDSA and https://jsav.io/exercises/exercise/ — gradeable semantic decisions against model solution.
- ProgMiscon: https://progmiscon.org/public/misconceptions/ — programming misconception inventory; inspect relevant language-specific entries, adapt to C++ and verify semantic equivalence.
- PrairieLearn: https://github.com/PrairieLearn/PrairieLearn and https://docs.prairielearn.com/question/server/ — deterministic parameterised questions, derived grading and content separation.
- Explain Trace: https://doi.org/10.3390/computers12100192 — empirical control-flow misconception taxonomy; see existing §22 research references for recursion and formative feedback.
- fast-check: https://github.com/dubzzz/fast-check — optional dev-only property testing; existing seed-sweep tests remain acceptable if equivalent coverage is demonstrated.
- pyBKT: https://github.com/CAHLR/pyBKT — future investigation only after sufficient representative longitudinal data. No training or mastery probability claims now.

These are architectural/research references, not integrated dependencies or validated MindTrace algorithms. Inspect relevant source/docs and licences before importing code or data. Default to original TypeScript. No unrelated training datasets, runtime AI, services or new paid dependencies.

### 23.9 Implementation and acceptance gate

Implement incrementally in existing src/learning, src/engine, src/session, src/content and src/storage modules; preserve Phaser and React routes and styling. Update checkpoints and report only as necessary to reflect actual evidence. Update policy/content/schema versions, migrations and docs/EVALUATION.md with actual results. Required new automated and browser scenarios (both shipped worlds):

| ID | Acceptance requirement |
|---|---|
| E25 | Multiple weaknesses survive replay; a clean entry that lacks relevant opportunities does not erase prior gaps; selected target uses cumulative evidence. |
| E26 | Fresh incidental gap opportunities verify independently under identical criteria to primary target; missing, failed, hinted or repeated opportunities do not clear gaps. |
| E27 | Verified gaps are not retargeted unless new evidence reopens them; archived records deduplicate and separate scores survive reload. |
| E28 | Two different misconception targets yield different discriminating task constraints; seed sweeps reject coincident outcomes, invalid traces, unreachable choices and reserved signatures. |
| E29 | Adaptive assessment includes recent target and other unresolved skill when covered, including direct counter-update and child-argument items; clean runs choose diverse skills. |
| E30 | Frozen manifest grades correct selected IDs; prior exposure, incomplete attempts, repeated items, insufficient coverage and exhaustion are handled honestly; no early feedback. |
| E31 | Reports reconcile cumulative and current evidence without duplicate statuses; specific untested gaps stay unresolved; no claims from secondary/repeated/assisted observations. |
| E32 | Optional replay remains two fresh challenges; no automatic third, no assessment exposure during replay, no forced replay; clean, mixed, unsuccessful and exhausted paths work. |

Run lint, strict typecheck, unit/integration tests, independent answer-key checks, at least 200 seeds per relevant family, production build and browser tests; inspect screenshots for readability. Record real outcomes and blockers. Phase 2 and the release gate require E25–E32 plus existing relevant E01–E24. No Pointers expansion before both existing worlds pass. Preserve fixed comparable pilot pre/post measures, separate from adaptive product results; if feasible compare equal-time adaptive and nonadaptive practice. Report real pilot sample, limitations and results, not invented gains. No claim that a small exploratory pilot proves causal effectiveness.

**Codex mandate (V2):** preserve implemented policy and regression coverage during approved §24 expansion; no unapproved scope.


---

## 24. Concept Trial System and future Question-to-Trial Engine — normative amendment

**Status.** Implemented for the five core trials. Supersedes conflicting world-only routing, scope and implementation priorities in earlier sections. Adaptive Engine V2 continues to govern practice selection and assessment within a trial. See [verification](docs/EVALUATION.md#concept-trial-system) for recorded results.

### 24.1 Objective and trial catalogue

ConstructEd seeks deeper understanding, overcoming learning barriers and new ways to explore knowledge. Expand actual programming semantics and misconception coverage, not cosmetic rooms. A world is a visual theme; a trial is a selectable educational concept; a challenge is one gameplay trace. Physical rooms (e.g. stack frames) are not additional challenges.

Flow: World → Trial → Challenge 1 (Discover) → diagnostic checkpoint → Challenge 2 (Practise) → practice checkpoint → optional fresh same-trial replay OR three-question independent assessment → report. No forced replay, automatic third challenge, locked skill tree or XP.

| World | Stable trial ID | Display title | Scope |
|---|---|---|---|
| Loopwood Forest | loops.for.basic | Basic For Loops | Existing; migrate without regression |
| Loopwood Forest | loops.for.advanced | Advanced For Loops | Core: non-unit and descending steps, boundaries |
| Loopwood Forest | loops.while | While Loops | Core: pre-condition, explicit body update, zero iterations |
| Loopwood Forest | loops.do_while | Do-While Loops | Core: first body unconditional, post-condition |
| Loopwood Forest | loops.control | Break & Continue | Approved §28; bounded early exit/skip |
| Loopwood Forest | loops.nested | Nested Loops | Approved §28; two bounded counters, inner reset/order |
| Recursive Depths | recursion.basic | Basic Recursion | Existing; preserve without regression |
| Recursive Depths | recursion.linear.advanced | Advanced Linear Recursion | Alternate base conditions and multiplicative returns (§25) |
| Recursive Depths | recursion.tail | Tail Recursion | Accumulator arguments and direct returns (§25) |
| Recursive Depths | recursion.branching | Branching Recursion | Two sequenced child calls and saved results (§25) |
| Array Ruins | arrays.index | Array Indexing | Approved §28; fixed-size integer arrays |
| Array Ruins | arrays.traverse | Array Traversal | Approved §28; element reads and accumulation |
| Array Ruins | arrays.modify | Array Modification | Approved §28; writes and swapping |
| Memory Vault | memory.address | Addresses & Dereferencing | Approved §9, §28; live local integer variables |
| Memory Vault | memory.alias | Pointer Reassignment & Aliasing | Approved §9, §28; separate bindings to shared cells |
| Memory Vault | memory.reference | References & Parameter Passing | Approved §28; simple value/reference parameters |

Implemented locally: registry/migration → advanced for → while → do-while → recursion expansion (§25) → beginner-friendly feedback (§11.2a) → Adventurer's Journal (§24.6). Pilot preparation, polish and evaluation remain in scope. Break/continue, nested loops, Pointers and source analysis remain optional later work. Expose only validated complete trials. Keep the 3–5 minute cycle design target and measure actual timing.

### 24.2 Architecture and ownership

```mermaid
flowchart TD
  UI[World and trial picker] --> Q[Typed TrialRequest]
  SRC[Future source import] --> AST[Future local parser]
  AST --> MATCH[Future concept matcher and journey planner]
  MATCH --> Q
  Q --> REG[Concept registry]
  REG --> MOD[Registered semantic module]
  MOD --> TRACE[Validated Program and trace]
  TRACE --> CTRL[Existing session controller]
  CTRL --> V2[Adaptive Engine V2]
  V2 --> MOD
  CTRL --> R[Existing world renderer]
  CTRL --> A[Trial-scoped assessment]
  CTRL --> L[Versioned local evidence]
```

Registry is the discovery/dispatch boundary. Separate world presentation (theme, map, sprites, props, audio) from trial semantics (code, state transitions, skills, misconceptions, generators, assessment). **All trials in a world MUST reuse the same map, sprite sheet, assets, Room scene, bridge, movement and controls.** Only semantic labels, active props, highlighted code and displayed state may vary. Add reusable adapters for genuine new operations; do not clone maps, scenes or assets. Keep pure engine independent of React, Phaser and storage. Reuse existing controller, evidence, checkpoint and assessment pipelines.

Suggested paths: src/content/trials.ts for metadata; src/engine/concepts/ for typed registry and builders reusing loops.ts/recursion.ts; src/learning/ for applicability, diagnosis and assessment; src/app/Journey.tsx, routing and Topics.tsx for trial navigation; src/storage/progress.ts for versioned trial identity; future src/import/ for parser/matcher/journey planning. Adapt to actual code; no forced rewrite.

### 24.3 Typed contracts

Illustrative TypeScript; adapt existing names:

```ts
type TrialId = string; // validated registry ID
type SourceSpan = { startByte: number; endByte: number;
                    startLine: number; endLine: number };
type TrialRequest =
  | { kind: 'curated'; trialId: TrialId; seed: number }
  | { kind: 'question-derived'; trialId: TrialId; seed: number;
      sourceRef: string; sourceSpans: readonly SourceSpan[];
      fidelity: 'concept-practice' | 'exact-supported';
      validatedConfig?: LevelConfig }; // future; reject until enabled

interface TrialDefinition<C extends LevelConfig> {
  id: TrialId;
  world: Topic;
  title: string;
  version: number;
  skills: readonly Skill[];
  misconceptionTags: readonly string[];
  entry: (seed: number) => C;
  validate: (config: C) => void;
  build: (config: C) => Program;
  candidates: (request: PracticeRequest<C>) => readonly C[];
  assessmentItemIds: readonly string[];
  signature: (config: C) => string;
}
```

Use typed discriminated configs and safe registry dispatch; never cast untrusted inputs to C. Stable trial, skill, tag, family, decision and assessment IDs; version content and include trial ID in sessions, variants, reports and exports. Validate registry uniqueness, world/skill compatibility, coverage and bounds. Canonical semantic signatures encode actual loop kind, control structure, scope, parameters and operations, not labels, seed or whitespace; relabelling cannot make exposed content fresh. Reuse Program/Step/Decision. If a shared bounded operation representation helps, implement only necessary checks, assignments, updates, accumulation, branch, loop control, call/return. No general interpreter or execution of arbitrary AST nodes.

### 24.4 Core semantic expansion

Preserve original for/recursion behaviour. Share comparison, update, accumulator and decision helpers without conflating execution order. Each trial requires reviewed C++ traces, distinct distractors, explicit misconception predicates, contextual repair and fresh discriminating practice.

| Trial | Supported semantics and fixtures (initial sum 0) |
|---|---|
| Basic for | Existing accumulator for; unchanged regression fixtures. |
| Advanced for | Non-unit and negative steps with supported comparators. i=2; i<=8; i+=2 → 2,4,6,8; sum 20. i=5; i>=1; i-=2 → 5,3,1; sum 9. Diagnose unit-step assumptions, wrong direction and boundary errors. |
| While | Explicit integer initialisation; while (i op bound) { sum += i; supported update; }. Pre-condition first. i=4, bound=4, '<' → zero iterations. i=1, bound=3, '<=', step 1 → sum 6. Diagnose body-before-check and skipped/unchanged update. |
| Do-while | Explicit initialisation; do { sum += i; supported update; } while (i op bound);. Body before first check. i=4, bound=4, '<', step 1 → one body, sum 4, then false. i=1, bound=3, '<=', step 1 → sum 6. Diagnose pre-check assumption, premature exit and incorrect update/check order. |

Render authentic C++ and exact executed lines; while/do-while i declared outside loop. While starts CHECK → BODY → UPDATE inside body → CHECK. Do-while starts BODY → UPDATE → CHECK → BODY or DONE. For retains original update placement. False precondition gives no body/update evidence. Use meaningful alternatives to test first-body semantics; forced one-option transitions earn no credit. Preserve maximum five body executions per simple loop and safe integer bounds; reject nontermination/overflow/unsupported configs. A specific misconception must predict a distinct incorrect action/outcome. Reuse shared skills only when semantically equivalent; create construct-specific tags/skills for new rules (e.g. L_WHILE.BODY_BEFORE_CHECK, L_DO.SKIP_FIRST_BODY, illustrative names). Never diagnose from syntax presence alone.

Optional later: break exits innermost loop; continue skips remaining body and for still executes update before condition, while/do-while follow their real condition/update structure. Start with bounded authored for-control families, reject nontermination. Nested loops: exactly two bounded counters, inner initialisation each outer iteration, independent termination, proposed ≤9 total inner-body executions; no arbitrary nesting. Require independent correct traces, misconception rules, targeted variants and assessment before exposure. Use shared UI counters and same map.

### 24.5 Adaptive Engine V2 and assessment

Every trial follows §23: one primary Game 2 target, cumulative linked replay evidence and continuous independent verification of all relevant gaps. Rank only applicable skills/tags and feasible families within selected trial. Never target unrelated or untestable prior weakness. Fresh opportunities verify only rules actually tested. Keep untested historical gaps; no inferred mastery. Standalone trial starts its own chain by default. Cross-trial evidence may be displayed later but do not merge adaptation or clear different constructs until explicit reviewed shared-skill equivalence/reconciliation policy is approved.

Each shipped trial needs diagnostic entries, feasible targeted/parallel variants and at least three reserved distinct assessment items per primary assessed skill (reuse existing items only where directly compatible). Three-item final manifest follows §23 ranking within selected trial: actual recent target, remaining weaknesses, diverse eligible coverage. No untaught operations or unrelated skills. Preserve independent keys, frozen manifest, item exposure, no early feedback, honest exhaustion and no repeated-item credit. Reserve all product and pilot assessment signatures across all trial generators. Fixed A/B pilot forms remain separate; use comparable evaluation forms, not personalised scores as equivalent pre/post measures.

### 24.6 UI, storage and Adventurer's Journal (My Learning)

World selection opens a simple trial picker using existing design and actual world art. Plain concept names and optional difficulty labels, not invented new locations. Same map/sprites/scene for every trial in a world. Preserve keyboard/touch, back navigation, progress indicator, checkpoints and report. Legacy world-only links resolve to default migrated trial or picker; validate invalid/unavailable IDs. Never show incomplete trials as playable.

Migrate compatible old reports to loops.for.basic / recursion.basic; retain original score, evidence and policy version, no retroactive credit. Trial ID alongside world; canonical exposure remains shared where content equivalent. Preserve storage limits, clear/export and privacy.

**Adventurer's Journal.** The read-only My Learning view presents a world index and field notes for each trial. It answers what has been explored, what the learner has shown without help and what still needs practice.

- **Art direction:** Reuse actual Loopwood Forest and Recursive Depths pixel-art previews, Silkscreen for display headings, system font for readable body text, the existing dark palette, gold focus accents and forest/dungeon world colours. Use a compact journal index, world tabs, selected-trial field notes, and pixel-inspired book/scroll/compass motifs. Avoid SaaS KPI tiles, gradients, unnecessary card nesting, generic dashboard charts or pixel body text. Reuse licensed assets or simple original icons, not third-party game artwork. Preserve gameplay scenes.
- **Navigation:** The main menu gives My Learning a prominent entry labelled Adventurer’s Journal. The world cards lead directly to their trial lists. The journal keeps one selected trial in a split layout on desktop and a stacked layout on narrow screens. A report opened from the journal returns to the same world and trial and restores focus to View session report.
- **Field notes:** Preserve Understanding demonstrated / Needs more practice / Not assessed with explicit text and distinct icons, not colour alone. Give each concept a familiar name and one-sentence definition from the Feedback Registry. Order unresolved difficulties first, then demonstrated and unassessed concepts. Distinguish error, assistance, suspected reasoning, independent correction and insufficient evidence with existing report summaries. Details are optional disclosure. Label trials without a saved record neutrally (No saved progress); missing history is not failure. If displaying exploration counts, count distinct trials with a saved record, with clear scope. No mastery percentages, XP, locked skill trees, rankings, inflated scores or invented learner history.
- **Actions:** Explore trial and Revisit trial launch the selected registered trial through its existing route. View session report opens that trial’s latest saved report. A standalone run starts its own evidence chain. The report continues to use the existing V2 assessment and reporting rules.

The journal groups field notes under the three existing concept statuses and shows challenge completion separately from assessment status. The report starts with a short session summary, then assessment progress and the My Learning and Play again actions. An assessment that was never opened displays “Assessment not started”. Gameplay statistics, answer review and progress tools use expandable sections. Answer review is available after assessment completion. Use clear labels, readable text and visible keyboard focus. [W3C clear content](https://www.w3.org/WAI/WCAG2/supplemental/objectives/o3-clear-content/) · [Xbox text display](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101) · [Xbox navigation](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112) · [Xbox focus handling](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/113)

**Evidence contract:** Populate from the Concept Registry dynamically. Reuse readProgress, validated reports, linkedPracticeCycles, summarizeLearningReport and conceptFeedback; share status derivation with Results rather than a duplicate learner model. Select the latest saved run for each trial using existing newest-first ordering, then include only its valid linked same-trial predecessors. Deduplicate runs, handle missing/truncated predecessors honestly, never merge independent chains or propagate a shared skill across trials/worlds. An unfinished assessment does not establish final results; label incomplete or gameplay-only evidence accurately. Do not treat assisted/repeated actions as fresh independent understanding or modify stored evidence, answers, reports or exposure.

**Storage/privacy:** Browser-local read-only projection, no accounts, transmission, separate persistence store or backend. Current storage retains at most 20 reports and may trim old events. Explain the scope (latest saved learning cycle per trial; older history may be unavailable). Historical examples stay at concept level if original data cannot be reconstructed. Handle empty, partially invalid, unavailable and cleared storage truthfully; keep navigation usable. Reflect newly saved reports on navigation/reload, no stale cached profile after clear. No schema or retention change without separate approval.

**Future compatibility:** The profile projection is independent of how a valid TrialRequest originated. Reserve a future Personal Quests section/route and source-to-quest association boundary in design only; no unfinished tab, upload control or placeholder quest now. When §24.7 ships, quest-derived runs use the same registry and evidence rules. A quest references several trial runs; world/trial/concept views still show the latest linked chain per trial. Quest progress separately reflects its own referenced runs, fidelity and unsupported portions, without averaging unrelated skills or silently merging evidence. Do not persist raw source by default. Global cross-chain adaptation remains deferred.

**Design references:** [Godot QuestJournal example](https://github.com/Marist-CMPT-GameProg/godot-examples/blob/main/systems/quest/quest/quest_journal.gd) (inspected source; quest index and status icons), [OpenMW Quest Menu](https://github.com/Roschl/openmw-quest-menu) (quest selection/details as design reference), [Kolibri](https://github.com/learningequality/kolibri) (clear labelled progress indicators), [W3C cognitive accessibility](https://www.w3.org/WAI/WCAG2/supplemental/objectives/o3-clear-content/) (clear language and structure). Adapt interaction principles, not engines or assets. No new runtime libraries; inspect licences before reuse. These references do not establish learner comprehension.

**Implementation boundary:** Implement journal only. Preserve all eight trials, Adaptive Engine V2, Feedback Registry, assessment policy, storage semantics and world visuals. E42 is the journal gate; run existing regressions and record actual checks in docs/EVALUATION.md. Pilot preparation continues in parallel. No Personal Quests, parser, upload, new concepts, deployment fixes or unrelated redesign.

### 24.7 Personal Quests / Question-to-Trial Engine v1 (next milestone)

**Status:** Implemented locally. [Verification and limits](docs/EVALUATION.md#personal-quests--question-to-trial-v1). Goal: turn the learner's own C++ code into a short personalised itinerary of relevant existing trials, diagnose their reasoning through gameplay and independently check transfer. This is concept-based practice, not an automatic answer generator or arbitrary program simulator. Preserve the eight shipped trials, Adaptive Engine V2 (§23), Feedback Registry (§11.2a), journal (§24.6) and bounded semantics (§25). Keep the current public pilot version stable while developing on a separate branch. No requirement to ship unfinished quests.

#### 24.7.1 Input and fidelity

Accept pasted C++ source and a small local UTF-8 .cpp text file; the file picker and paste box feed the same validated source pipeline. Support standalone function definitions and syntactically valid statement snippets (if a synthetic wrapper is needed, document it and map locations back to the original source). Initial source limit 2 KiB UTF-8; proposed additional limits 2,000 AST nodes, depth 64, 2 seconds parser-worker deadline, at most eight distinct supported trial allocations, and at most 20 saved quest metadata records. These are initial engineering defaults to validate, not research-derived optimal values. Reject oversized, malformed, non-UTF-8/binary and unsupported inputs with specific, simple messages; do not silently truncate. No natural-language-only question interpretation, screenshots, PDFs, OCR, multi-file projects, arbitrary execution, compiler services, server uploads or LLMs.

Only **concept-practice** fidelity ships in v1. Use existing reviewed trial templates with their own bounded values, not arbitrary extracted values, code execution or a claim of equivalent outputs. A label such as "Practice the concepts in your code; the game uses a different example" is visible in preview, quest detail and gameplay context. Identifying a concept does not identify a learner weakness. Exact-supported mode remains a disabled future contract requiring a strict whitelist, independently established equivalence, input validation and separate approval. Never offer an exact answer or mark original code correct/incorrect merely because parsing succeeded.

#### 24.7.2 Parser and library integration

Use **web-tree-sitter** (browser WebAssembly runtime) with **tree-sitter-cpp** grammar WASM. First prove a minimal C++ parse in a production-built Vite worker, then pin compatible runtime and grammar revisions, record licences, provenance, ABI and build/reproduction instructions in docs/LEARNING_REFERENCES.md. Do not invent versions or rely on an unverified CDN. Reference the actual library API at the pinned revision (initialisation, WASM location, Language.load, setLanguage, parse, error/missing nodes, node fields and cleanup). Bundle or self-host both WASM assets in the static build; load lazily when opening the quest creator. Respect the Vite base and real GitHub Pages subpath (and root-base builds); verify worker and WASM requests against the production preview, not merely localhost dev. No external runtime network dependency. Parser failure must not prevent curated gameplay.

Use a dedicated web worker with a bounded request/response contract, request IDs, cancellation/termination, resource limits and tree/parser cleanup. Reject malformed trees, ERROR/missing nodes and invalid/out-of-range spans before accepting matches. Walk actual syntax nodes/fields, not keyword searches in raw source. Use the exact node types from the pinned grammar's src/node-types.json and grammar corpus. Verify byte/line/column indexing against the binding using Unicode and CRLF fixtures; never confuse UTF-8 byte offsets with JavaScript UTF-16 indices. Return original-source spans and deterministic results; no raw source in telemetry, logs, error messages or URL. Keep source in transient browser memory, release it on leaving/clearing the creator; no persistent raw source, filename or code excerpts by default.

Keep the analysis interface explicitly language-aware (language: 'cpp' for now). Separate parser adapter, normalised source-span/construct observations, conservative matcher, allocation and quest orchestration. Future language adapters may supply different constructs and trial mappings; do not pretend Python/Java are already supported, translate syntax blindly or refactor existing semantic engines for hypothetical languages during this milestone.

#### 24.7.3 Concept matching and allocation

Use the Concept Registry as authority for available trial IDs, world, skills and semantics. Map to the most specific compatible existing trial; match syntax plus bounded structural rules, not just a node name. Detection may be broader than exact template equivalence but preview must distinguish general concept practice from unsupported constructs/operations.

| Source pattern | Existing trial | Matching and caveat |
|---|---|---|
| Conventional counted for, ascending unit step and ordinary comparison | loops.for.basic | Inspect initializer/condition/update and consistent counter; no range-for mapping by default |
| Counted for with supported larger constant step and consistent direction/comparison | loops.for.advanced | Current registry requires magnitude >1; unsupported descending unit step must not be described as an exact supported form |
| while with recognisable condition | loops.while | General pre-check practice; disclose unsupported update/body semantics |
| do statement with condition after body | loops.do_while | Post-check practice; disclose unsupported operations |
| Direct single self-call with additive return / basic stopping pattern | recursion.basic | Resolve simple unqualified self-call conservatively; complex dependent return is concept practice only |
| Direct single self-call with alternate base/multiplicative return pattern | recursion.linear.advanced | Match base/return structure; do not infer runtime equivalence |
| Direct self-call in tail return position, supported accumulator-like arguments | recursion.tail | No claim of compiler tail-call elimination |
| Two definite sequential direct self-calls with distinct stored results and combination | recursion.branching | Distinguish mutually exclusive call sites, loops containing calls and unsequenced expressions; do not invent an execution order |

Verify concrete match rules against src/engine/concepts/registry.ts, src/engine/types.ts, validation, loop/recursion builders and current trial content. Scope v1 to simple free-function definitions and statically recognisable unqualified same-name calls with matching arity and no ambiguous shadowing, overloads, indirect targets or unresolved namespaces. Ordinary calls, comments, strings, mutual recursion and ambiguous calls are not direct recursion. Count self-call sites only in the relevant function body, exclude nested function-like scopes, and distinguish branch control flow. Do not infer termination from syntax. Nested loops, break/continue, range-for, pointer semantics, unsupported loop forms, macros/conditional preprocessing and unsupported recursion structures must be identified as unsupported or uncertain. Where a separately supported concept can be safely recognised, offer it as partial practice with a visible caveat; otherwise no match. Never silently route an unsupported construct to an unrelated trial.

Group repeated occurrences by trial ID, retaining all original spans. Use deterministic source order or a clearly stated proposed dependency order where justified; order is a learning itinerary, not a reconstruction of program execution. If code has interacting constructs, state that they are practised separately and their combined behavior is not simulated. Allow learner to select/deselect detected supported trials before confirmation, with at least one required. Display the actual matched source lines, plain-language concept and why it was detected; mark unsupported/uncertain portions separately. Zero supported matches means no quest creation, with existing curated trial navigation still available.

Required reference case:
```cpp
int f(int n) {
    if (n == 0) return 0;
    int sum = 0, i = 0;
    while (i < n) {
        sum += i;
        i++;
    }
    return sum + f(n - 1);
}
```
Recognise While Loops and Basic Recursion as concept-practice candidates, preserve the two source spans and explicitly explain that the return depends on the loop's calculated sum. Offer separate forest and dungeon practice; do not claim exact reproduction. Additional fixtures must exercise all eight registered trial types, decoys, ambiguity, unsupported forms, malformed source, UTF-8/CRLF and mixed supported/unsupported constructs.

#### 24.7.4 RPG quest UI and flow

Main menu: add "Create a quest" / "Practise from your code" with a concise explanation; keep both world cards and My Learning directly accessible. Quest creator: paste or select .cpp → Analyse code → preview detected concepts (world, trial, source location, plain-language reason) and unsupported portions → confirm selected trials → Begin quest. Use current pixel assets, Silkscreen display headings, accessible body font, forest/dungeon colours, gold accents and existing journal styling. Avoid a generic analytics dashboard, mock functionality or mandatory extra screens.

Each quest stage is one existing trial, not one additional gameplay challenge. Display quest title, current trial and itinerary position without disrupting gameplay. Each stage uses the exact same Discover → checkpoint → Practise → checkpoint → optional replay OR three-question independent assessment → report workflow. At the report, offer Next trial / Return to quest; never auto-skip the report, introduce forced replay, shorten assessment, or carry a weakness from one trial into another. A learner may leave and later restart an unfinished stage; do not claim mid-room resume unless actually implemented. Mark a stage complete only after a valid linked completed assessment report; if assessment unavailable, label it separately and allow exit without fabricating completion. Show all selected stages, completed/unstarted/incomplete and unavailable states, and unsupported-source limitations in the quest summary. Quest completion is completion of selected runs, not mastery or solution of the original question.

Add a real Personal Quests section in the existing Adventurer's Journal only when creation, navigation, persistence and progression work. Show user-readable quest title (default generated, optional bounded plain-text rename), trial itinerary, actual stage status, return/revisit controls and delete quest confirmation. Keep normal world/trial notes and latest saved report projection unchanged. No unfinished tabs, locked achievements, XP or fabricated progress.

#### 24.7.5 Integration and persistence

Inspect src/app/Journey.tsx, src/session/controller.ts, src/engine/types.ts, src/engine/concepts/registry.ts, src/storage/progress.ts, src/learning/mastery.ts and src/pages/Journal.tsx. The current TrialRequest union already includes question-derived, but buildTrialRequest rejects it and ActiveJourney creates curated sessions. Enable only validated concept-practice requests; verify trial ID, seed, sourceRef, original spans, quest/stage association and fidelity. Use registry entry/candidate/assessment logic and validated authored templates. Reject exact-supported and unknown/forged requests. Keep curated routes compatible, and preserve assessment/pilot signature reservations, exposure checks and same-trial linked replay. Do not accept arbitrary validatedConfig from untrusted request data. Preserve current adaptive selection and evidence attribution; no new semantic or learner engine.

Persist bounded quest metadata in a validated, explicitly versioned browser-local storage extension: quest ID, title, language, fidelity, selected ordered stage IDs/trial IDs, non-sensitive allocation summary and references to the actual associated run/chain IDs. No raw source, code excerpts or original filename by default. Link new runs at creation; preserve the stage link through optional replay and report save. Do not infer quest completion from latest report for the same trial. Derive stage status only from validated linked records; deduplicate IDs and handle missing/evicted/corrupt reports as unavailable history, never completed or failed by assumption. Existing progress retains up to 20 reports; disclose retention and keep quest metadata bounded. Keep clear-progress semantics consistent (clearing all learning progress clears quest associations/metadata too); deleting a quest removes its metadata, not independent learning reports. Handle storage unavailable/quota errors and reload/Back/duplicate submissions without phantom completion; expose clear user-facing recovery. No accounts, server, source upload or cloud sync. Export existing learning evidence without raw source; any future raw-source retention/export requires separate consent and approval. Document migration and backward-compatibility tests.

#### 24.7.6 Implementation references and order

Read actual API/docs/source at pinned revisions, not third-party tutorials alone:
- [web-tree-sitter browser bindings](https://github.com/tree-sitter/tree-sitter/tree/master/lib/binding_web): README/API examples, WASM initialisation and loading, parser/tree lifecycles.
- [Tree-sitter official documentation](https://tree-sitter.github.io/tree-sitter/), [WASM build command](https://tree-sitter.github.io/tree-sitter/cli/build.html), [static node types](https://github.com/tree-sitter/tree-sitter/blob/master/docs/src/using-parsers/6-static-node-types.md): grammar/runtime compatibility and structured nodes.
- [tree-sitter-cpp grammar](https://github.com/tree-sitter/tree-sitter-cpp), [node-types.json](https://github.com/tree-sitter/tree-sitter-cpp/blob/master/src/node-types.json), [test corpus](https://github.com/tree-sitter/tree-sitter-cpp/tree/master/test/corpus): verify exact node/field names and syntax fixtures, including comments/strings and control-flow forms.
- [Blockly](https://github.com/google/blockly): modular language adapters and construct definitions as architectural reference, not dependency.
- [PrairieLearn](https://github.com/PrairieLearn/PrairieLearn), [question generation documentation](https://docs.prairielearn.com/question/server/): parameterised reviewed examples and reproducible grading; reuse our own registry rather than their platform.
- Existing journal/feedback references in §§11.2a, 24.6 and docs/LEARNING_REFERENCES.md: game-native itinerary design and clear learner-facing explanations.

Only the compatible parser runtime and C++ grammar artifacts are proposed new runtime dependencies. Other projects are references, not integrated libraries or proven educational outcomes. Verify licences, exact revisions and API compatibility, record them before reuse. No copied third-party code/data without licence review. No training data or model needed.

Order: (A) pinned browser-worker parse spike and production asset checks; (B) conservative matcher plus labelled fixtures and negative cases; (C) preview/confirmation UI; (D) validated request and quest-linked existing journeys; (E) journal/persistence and recovery; (F) full regressions, accuracy review and pilot preparation. If parser or matching cannot meet the gates, keep current stable curated version and disclose limitation. Do not trade actual learner evaluation for breadth. No further languages, exact simulation, OCR or other input formats until separately approved.

### 24.8 Research and open-source references

- Tree-sitter C++: https://github.com/tree-sitter/tree-sitter-cpp ; inspected node definitions https://github.com/tree-sitter/tree-sitter-cpp/blob/master/src/node-types.json ; grammar test corpus for syntax fixtures.
- Browser bindings: https://github.com/tree-sitter/tree-sitter/tree/master/lib/binding_web ; future local parser, not current dependency.
- Blockly: https://github.com/google/blockly ; modular construct definitions and generators as inspiration, not replacement for Phaser.
- PrairieLearn: https://github.com/PrairieLearn/PrairieLearn and https://docs.prairielearn.com/question/server/ ; parameterised content and reproducible grading.
- ProgMiscon: https://progmiscon.org/ ; adapt relevant misconception entries to C++ only after semantic review.
- Explain Trace: https://doi.org/10.3390/computers12100192 ; observable control-flow misconceptions; §22–23 retain model tracing and formative feedback references.

These are research/design references, not integrated dependencies or validated MindTrace methods. Inspect specific source and licence before copying code or data. Original reviewed TypeScript and C++ fixtures by default. No model training dataset required. Later parser tests use licensed grammar corpus cases plus original labelled C++ snippets and expected trial allocations; syntax corpus alone does not validate pedagogy.

### 24.9 Acceptance gates

Core only: registry/migration → advanced for → while → do-while → regression, accessibility, polish and evaluation. Keep every increment runnable. Do not build parser/import, profile, Pointers, nested loops or break/continue during this milestone. Preserve E01–E32.

| ID | Requirement |
|---|---|
| E33 | Registry resolves valid trial/world/config, rejects mismatches, existing basic for and recursion survive migration. |
| E34 | World/trial navigation desktop, narrow and keyboard; same loop map, scene, sprites and controls; legacy links usable. |
| E35 | Trial-scoped replay/evidence, storage migration, report and canonical exposure; no unrelated credit. |
| E36 | Advanced for reviewed descending/non-unit/equality traces, accurate feedback and fresh discriminating variants. |
| E37 | While correct pre-condition, zero iterations and explicit update; distinguish false check and skipped update. |
| E38 | Do-while first body even with initially false condition, correct post-condition; discriminate pre-check misconception. |
| E39 | Every shipped trial passes two-game V2 flow, replay, applicable ranking, independent verification, assessment and unavailable paths. |
| E40 | Per-trial assessment keys independently checked; no untaught constructs, repeated credit, early answers or cross-trial signature leakage; ≥200 seeds per relevant family, valid/reachable traces. |
| E41 (optional) | Break/continue and nested loops meet full semantic, adaptive and assessment gates before exposure. |
| E42 (journal) | All registered trials appear under correct worlds; empty/partial/complete, latest linked chain, unrelated runs, legacy/evicted/corrupt/unavailable data and reload/clear preserve existing statuses. Test shared skills across trials, repeated/assisted evidence, report links and validated trial launch. Desktop/375px and keyboard checks verify game-styled index/details, actual pixel assets, readable status labels, focus and no overflow. No fake progress, misleading mastery, unfinished Personal Quests controls or adaptation/assessment changes. Document actual tests and pilot limitations. |
| E43 (Personal Quests v1) | Pinned browser WASM parser and C++ grammar load on production root/subpath; worker bounded, cancellable, lazy and local. Test paste/.cpp parity, malformed/oversize/deep/binary inputs, Unicode/CRLF spans, decoys, missing WASM and curated-play isolation; no arbitrary execution or source transmission. |
| E44 (Personal Quests v1) | Independently labelled positive/negative fixtures cover all eight trials, mixed while/recursion, repeated constructs, ambiguity, unsupported patterns, zero matches and truthful source spans/dependency caveats. Report actual correct/incorrect allocations and limitations; no unsupported exact claims or inferred learner weakness. Preview requires confirmation; only validated registered trials launch. |
| E45 (Personal Quests v1) | Validated question-derived concept-practice requests share existing full V2 cycle, assessment and freshness rules; exact requests rejected. Browser-test single/multi-world quests, replay, next-stage navigation, incomplete/unavailable assessment, reload, Back, restart, quest-specific report links, deletion/clear, legacy/evicted/corrupt/unavailable storage, and desktop/375px keyboard readability. No raw source persisted/exported. Run lint/typecheck/unit/integration/native fixtures/build/browser regressions and record actual outcomes in docs/EVALUATION.md. Pilot remains pending until real learner data exists. |

Run lint, strict typecheck, existing and new unit/integration tests, independent trusted C++ fixture checks, generator sweeps, production build and Playwright; inspect canvas and screenshots at desktop/narrow sizes. Record actual results in docs/EVALUATION.md and reference use in docs/LEARNING_REFERENCES.md. Technical tests do not establish educational gains. Prioritise pilot and submission quality over optional breadth. If expansion cannot safely complete, retain polished existing worlds and omit unfinished trials with disclosure.

**Completed §24 core mandate:** preserve the Concept Trial System, Adaptive Engine V2 and the typed registry/request boundary. Section 25 extends that contract to Recursive Depths.


---

## 25. Recursive Depths expansion — normative amendment

**Status:** Implemented locally. Extends §§5, 8, 10–12, 15, 17, 23 and 24 with three registered Recursive Depths trials. See [evaluation and limitations](docs/EVALUATION.md#recursive-depths-expansion) for E46–E54. The shared invocation trace preserves the Basic Recursion fixture behavior and legacy routes.

### 25.1 Educational objective and scope

Address ConstructEd's goals of deeper understanding, overcoming learning barriers and exploring knowledge differently: make invisible calls, local state, pending expressions and returns observable; diagnose reasoning errors; repair them in context; verify independent near transfer.

| Trial ID | Display title | Learning focus |
|---|---|---|
| recursion.basic | Basic Recursion | Preserve existing base check, call argument, frame-local value, return expression and immediate caller |
| recursion.linear.advanced | Advanced Linear Recursion | Alternative base predicates/values, multiplication and deferred computation |
| recursion.tail | Tail Recursion | Multiple arguments, accumulator propagation, direct return without further computation |
| recursion.branching | Branching Recursion | Two sequenced child calls, distinct invocations, saved first result and combining both results |

Reuse the exact Recursive Depths map, sprite sheet, portals, altar, return rune, Room scene, controls, theme and shared React journey. Only semantic interaction labels, active code, state, stack inspector and prompts change. No new environment, combat, timing challenge or third gameplay challenge. Show active invocation, local arguments and pending statements/available child results. Physical chambers remain within one gameplay trace.

Each trial follows existing V2 World → Trial → Discover → checkpoint → one targeted/parallel Practise → checkpoint → optional fresh same-trial replay OR three-item independent assessment → report. No new global learner model, forced replay, automatic progression or recommendations. Keep all applicable weaknesses, select one strongest feasible unresolved target, retain untested gaps and verify fresh incidental opportunities under §23.

### 25.2 Supported C++ families and reviewed fixtures

Advanced Linear Recursion starts with factorial-style computation:

```cpp
int f(int n) {
    if (n <= 1) return 1;
    return n * f(n - 1);
}
```

Bounded nonnegative integer input, explicitly authored base predicates (<=1 or valid descending ==0), small base constants and approved add/multiply expressions. Preserve basic trial semantics. Required independent fixtures: f(4)=24, f(1)=1, f(0)=1 (distinguishes <=1 from ==1); alternate <=1 base constant 2 gives f(3)=12 (not standard factorial). Caller retains n and evaluates its pending expression after child's return. Select operands that distinguish multiplication, addition and dropped operands.

Tail Recursion starts with accumulator-style computation:

```cpp
int f(int n, int acc) {
    if (n == 0) return acc;
    return f(n - 1, acc + n);
}
```

Required fixtures: f(3,0)=6, f(3,2)=8, f(0,7)=7. Compute both child arguments from unchanged caller locals. Each invocation owns its own locals. Base returns its accumulator; waiting callers return the child's result unchanged. Teach source-level call/return semantics, not compiler optimisation: C++ does not guarantee tail-call optimisation. The visual stack is conceptual. Nonzero accumulator and n distinguish replacement, omitted accumulation and erroneous extra addition on return. No arbitrary argument expressions or implicit mutation.

Branching Recursion starts with explicitly sequenced Fibonacci-style computation:

```cpp
int fib(int n) {
    if (n <= 1) return n;
    int a = fib(n - 1);
    int b = fib(n - 2);
    return a + b;
}
```

Required fixtures: fib(0)=0, fib(1)=1, fib(3)=2 with five total invocations, fib(4)=3 with nine. For fib(3), first call fib(2), which calls fib(1) then fib(0); after fib(2) returns, root calls its own fib(1). Same argument does not mean same invocation. Do not memoise or merge repeated calls. Store a before calling second child; store b after second return; combine only with both results. Return to immediate caller and exact pending statement. Separate C++ statements guarantee sequencing; do not assume left-to-right evaluation of arbitrary operands. Optional compact call-tree view must derive from actual trace events; active stack remains primary.

Enforced engineering bounds are at most five live frames, five total linear or tail invocations, nine total branching invocations, and 60 semantic decisions. Returns must be safe integers with magnitude at most 999. Advanced linear supports `n <= 1` or `n == 0` with a constant base return from 1 to 6. Tail accepts initial `n` from 0 to 4 and `acc` from 0 to 29. Branching accepts `n` from 0 to 4 and base returns `n` or `n + offset` for offsets up to 9. Separate statements for `a` and `b` retain the same order in each variant. These bounds constrain authored challenges.

### 25.3 Invocation engine and registry architecture

Refactor incrementally using existing Program, Step, Decision, typed config union, registry, session controller, renderer. No arbitrary C++ interpreter. Preserve legacy fixtures and isolate new families with discriminated configs. Illustrative frame contract (adapt to actual types):

```ts
type InvocationFrame = {
  invocationId: string;
  parentId: string | null;
  args: Readonly<Record<string, number>>;
  locals: Readonly<Record<string, number>>;
  pc: string; // authored statement/state
  pending?: { childId: string; destination: string; resumeAt: string };
  childResults: Readonly<Record<string, number>>;
};
```

Deterministic unique IDs derive from variant + call ordinal/path, never just n. Preserve parent relationship, active invocation, exact continuation and immutable state snapshots. Calls evaluate supported arguments, suspend caller, push one child. Return pops one child and resumes recorded caller in designated result slot. Tail continuation returns unchanged result; branching first return advances to next call, not final sum. Keep correct source-line mapping and locals. No forced one-option decision earns independent credit; use meaningful decisions. Audit frame.n/frameId consumers in renderer, HUD, receiver choices, signatures and tests before refactor; preserve basic appearance.

The shared executor uses `variantId/ordinal`, a parent ID, immutable arguments, an active source line, a pending child with its resume line and phase, and the completed `child`, `a` and `b` result slots. Advanced Linear and Basic Recursion use the same decision builder. Tail and Branching use the same invocation transitions through their own registered builders. Legacy Basic choice labels and semantic signatures remain compatible with saved reports.

Register new trial IDs with typed entry/accepts/build/candidates/assessment/signature, skill and misconception metadata. Reuse registry-aware V2 generation, validation, diagnosis, repair, assessment and persistence. Canonical signatures encode actual predicate, call expressions, ordered statements, return operands and inputs, not seed/title/transient invocation ID. Preserve legacy signatures or recognise migration aliases. Reserve assessment/pilot signatures across all trials. Keep immutable historical reports and per-trial evidence, explicit schema/content/policy migrations where necessary. No cross-trial credit by default.

### 25.4 Diagnostic rules and targeted practice

Reuse R_BASE, R_CALL, R_RETURN, R_LIFO only for equivalent rules. Introduce narrowly scoped skills/tags for new semantics; example IDs below are proposed, not present implementation. Every tag needs a distinct predicted wrong action, contextual reasoning confirmation/repair, discriminating fresh candidate and direct assessment evidence.

| Target | Misconception | Required discriminating opportunity |
|---|---|---|
| Advanced base (R_BASE) | Treats n<=1 as n==1 | n=0, <=1; correct condition differs |
| Deferred multiplication (R_RETURN) | Adds, drops local or child operand | Noncoincident correct vs incorrect values |
| Accumulator propagation (R_TAIL_ARGS) | Replaces acc, omits acc+n or changes caller locals | Nonzero acc/n, distinct child argument pair and caller locals |
| Tail return (R_TAIL_RETURN) | Adds n again on unwind | Nonzero waiting n and child result |
| Branch sequencing (R_BRANCH_ORDER) | Skips second child or calls it before first return | Two distinct pending statements and both required children |
| Saved result (R_BRANCH_RESULT) | Overwrites a with b or ignores a child | Distinct child results, both nonzero where appropriate |
| Invocation identity (R_BRANCH_FRAME / R_LIFO as applicable) | Reuses same-valued completed call, skips correct caller/slot | Real repeated argument with different invocation identity, or meaningful pending receiver choice |

Repeated n need not be live simultaneously: do not invent simultaneous frames. Test a new invocation vs reusing previous result, or actual pending caller choice. Do not diagnose memoisation from correct numeric answers alone. Ambiguous distractors retain uncertainty. Explicitly correct wrong reasoning confirmations before retry. V2 ranks applicable gaps, tests predicted misconception versus canonical execution, retains untested/unselected gaps; assisted, repeated, one-option and retry choices never prove independent understanding. Same taught family and comparable difficulty in Game 2. Honest unavailable path if no valid fresh variant.

### 25.5 Assessment, future import and reporting

For each trial, at least three distinct reserved items per primary assessed skill. Independent trusted C++ answer/trace verification; direct discrimination for claimed misconception credit. Three-question manifest frozen at start: actual recent target, strongest remaining applicable gap, other eligible coverage under §§23–24. No branching items in linear/tail trials, no out-of-scope content, early feedback, hints or repeated credit. Global signature reservation across all trials and pilot forms. Three items sample, not exhaust skills. Report existing statuses Understanding demonstrated / Needs more practice / Not assessed, no next-topic recommendation. Preserve separate run records and optional replay.

Future AST matcher (§24.7) may recognise direct self-call, tail-position returned self-call and two sequential self-calls, then validate supported base/argument/return templates. Syntax alone cannot establish termination, runtime call count, tail-call optimisation or exact equivalence; distinguish mutually exclusive call sites from genuine branching. Unsupported/dependent fragments get concept-practice label or rejection. No parser dependency or upload UI in this milestone.

### 25.6 Research and open-source references

- OpenDSA: https://github.com/OpenDSA/OpenDSA ; recursion chapters RST/en/MengBridgeCourse/2114Recursion.rst and RST/en/PL/RecursiveFunctions.rst as educational tracing references.
- Python Tutor: https://github.com/pythontutor-dev/pythontutor ; per-frame locals and visualisation design, not a runtime execution backend.
- VisuAlgo: https://visualgo.net/en/recursion ; call-tree and repeated-subproblem visualisation reference.
- Kiesler recursion research: https://www.ppig.org/papers/2022-ppig-33rd-kiesler/ ; review actual study when defining misconception labels; distinguish study observations from proposed MindTrace rules.
- C++ evaluation order: https://en.cppreference.com/w/cpp/language/eval_order ; explicitly sequence child calls.

These are design/research references, not tested integrations or validation of MindTrace efficacy. Review exact relevant source/papers and licences before reusing code/data. No additional runtime library or training dataset required. Write original bounded TypeScript and reviewed fixtures. Independently compile trusted authored C++ snippets during development only, never learner uploads. Preserve existing references in §§22–24.

### 25.7 Milestones and acceptance gates

Order: A shared invocation/continuation contract and basic regression; B advanced linear; C tail; D branching; E full regression, accessibility, polish and learner evaluation. Each increment stays runnable and passes full trial gate before exposing card. Defer mutual recursion, memoisation, backtracking, arbitrary recursion, additional loop trials, profile, Pointers and question upload. Preserve E01–E40; E41–E45 retain optional/future scope.

| ID | Acceptance requirement |
|---|---|
| E46 | All five existing trials, routes, saved reports and V2 replay/assessment survive refactor; deterministic unique invocation IDs and immutable frames. |
| E47 | Advanced linear traces match independent fixtures including <=1, n=0, alternative base values and multiplication; accurate repair and fresh targeted variants. |
| E48 | Tail arguments and caller locals correct with zero/nonzero accumulator; base returns acc, callers propagate same value; no false optimisation claims. |
| E49 | Branching fib(3)/fib(4) yields five/nine invocations, correct sequence, distinct repeated-argument identities, saved results and return slots. |
| E50 | Every new misconception has discriminating diagnosis and fresh verification fixtures; ambiguity and unavailable opportunities do not imply mastery; bounded exhaustion honest. |
| E51 | Each new trial passes full V2 two-game, checkpoint, replay, independent verification, assessment and reporting flow; no cross-trial or exposed-signature credit. |
| E52 | Independent trusted C++ keys/traces, ≥200 seeds per relevant family, validated depth/invocation/value/decision budgets, valid reachable choices; verify every reserved item. |
| E53 | Same dungeon map/assets/scene/controls; inspect actual stack, active source and child slots at desktop/375px; keyboard usability, no answer leak or fake states. |
| E54 | Record actual lint/typecheck/unit/integration/build/browser results and limitations in docs/EVALUATION.md; document reference usage; no unmeasured learning claims. |

Run regression and trusted C++ checks at each increment, then complete browser flows with wrong decision and confirmation, repair, targeted practice, replay, assessment and reload. Keep production build working. Existing remote deployment failure is outside this milestone by explicit user decision; do not claim deployment fixed or latest version public. Release/pilot requirements still apply. If branching or any trial cannot pass in time, retain earlier validated trials and omit incomplete ones with disclosure. Protect pilot time.

**Scope boundary:** §25 retains the existing V2 contracts, worlds, assets and report format. Question-to-Trial retains its typed request and validation boundary. Learner uploads and remote release are outside this milestone.

---

## 26. Learning-Aware Audio — approved P1 polish milestone

**Status:** Implemented locally with all three selected tracks. Technical checks and pending listening and learner evaluation are recorded in [Evaluation](docs/EVALUATION.md#learning-aware-audio). The shared manager handles optional audio across both worlds and Personal Quests.

### 26.1 Research and educational rationale

- [Cheah et al., Background Music and Cognitive Task Performance: A Systematic Review of Task, Music, and Population Impact](https://doi.org/10.1177/20592043221134392): evidence varies by task, music and listener; lyrics and demanding cognitive tasks warrant particular caution. The review covers 95 articles and 154 experiments. Prefer instrumental, low-distraction music, and preserve silence.
- [Kiss & Linnell (2021), The effect of preferred background music on task-focus in sustained attention](https://doi.org/10.1007/s00426-020-01400-6): 40 students performing a low-demand attention task reported less mind-wandering with preferred music; overall reaction time did not significantly improve. Self-selected music on a vigilance task is not evidence that our selected tracks improve C++ performance. The study data are available from the corresponding author on reasonable request, not a presumed downloadable open dataset.
- [Should We Turn off the Music? Music with Lyrics Interferes with Cognitive Tasks (2023)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10162369/): supports avoiding lyrics and not assuming instrumental music provides cognitive benefits.
- [Natural sound exposure meta-analysis](https://pubmed.ncbi.nlm.nih.gov/38373459/): additional reference for environmental ambience; verify the population, outcomes and limitations before making claims.

Use these sources as design rationale, not evidence of MindTrace efficacy. Neither the individual soundtracks nor the proposed volume settings are scientifically established concentration enhancers. No claims about ADHD treatment, guaranteed focus, optimal frequency/BPM, binaural beats or improved grades. No model, training data or external inference service required. Use the research articles' actual data availability statements and permitted supplementary material; never invent or scrape a dataset. Record actual references, licensing and evaluation in docs/LEARNING_REFERENCES.md and docs/EVALUATION.md.

### 26.2 Soundtrack selection and asset references

Shortlist the following previously proposed assets. Check the original creator's page and licence for each exact downloaded file before incorporating it; OpenGameArt direct access was restricted during this specification update. CC0 is the intended licence for the shortlisted tracks, not a substitute for verification. Listen to the entire track, check absence of vocals/sudden transients, loop boundaries, dynamic consistency and suitability for reading code. If a candidate fails licence/access/quality review, use a verified CC0 alternative of the same character or silence; document the decision, not an invented asset.

| Location | First-choice candidate | Source and intended character |
|---|---|---|
| Main menu / world selection | Yoiyami Core Theme – Deep Blue Ambient Piano | https://opengameart.org/content/yoiyami-core-theme-%E2%80%93-deep-blue-ambient-piano — soft atmospheric piano |
| Loopwood Forest | A Dreamy Forest (Sen) | https://opengameart.org/content/a-dreamy-forest — calm forest fantasy |
| Recursive Depths | Exploration Theme (Cleyton Kauffman) | https://opengameart.org/content/exploration-theme — restrained mysterious exploration music |
| Optional fallback, forest | Forest Ambience (TinyWorlds) | https://opengameart.org/content/forest-ambience — environmental ambience |
| Optional fallback, dungeon | Loopable Dungeon Ambience | https://opengameart.org/content/loopable-dungeon-ambience — restrained environmental ambience |

Select sound effects from [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds), [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio), and [Kenney Music Jingles](https://kenney.nl/assets/music-jingles), verifying licence and exact source filenames. Reuse existing step.wav and retry.wav if they pass listening and provenance review. Select one soft menu/interaction cue, one positive committed-decision cue, one gentle corrective cue, one short trial victory jingle and one quest achievement jingle. Avoid constant footsteps, harsh failure buzzers, layered fanfares or audio that reveals answers. Prefer roughly 1–3 second completion jingles as a starting design constraint; audition rather than assuming duration or asset names.

Store only selected compressed, locally hosted files under public/assets/audio/ (music and sfx subdirectories if useful). Use Ogg/MP3 or other browser-tested supported encodings; preserve seamless loops and check codec compatibility, actual transfer size and loudness. The raw piano WAV is large; do not ship it uncompressed. Record exact author, original filename, source URL, licence evidence, conversion/trim, duration, size, local path and intended use in docs/ASSET_MANIFEST.md. Do not use copyrighted commercial RPG music or remote streaming. Keep §15.3 performance budgets; lazy-load music so silent users need not download tracks.

### 26.3 Approved playback behaviour

Music and sound effects both default on when the corresponding preference is absent (approved 15 December 2026; see §30.6). Attempt permitted menu music playback on page load and unlock/retry on a trusted click or keypress if blocked by browser policy. Play SFX only for actual eligible committed events after playback is permitted; do not emit a sound merely to demonstrate the default, queue obsolete cues, or force autoplay. Preserve any explicitly saved boolean including false, legacy sound preference when a valid modern effects preference is absent, and saved independent volumes including zero. The percentages below are linear playback gain targets at full user volume. Zero means silent. All world soundtracks share the same gain policy.

| Actual MindTrace state | Music behaviour |
|---|---|
| Main menu / world and trial selection | Menu soundtrack at 30% |
| Loopwood Forest active gameplay | Forest soundtrack at 15% |
| Recursive Depths active gameplay | Dungeon soundtrack at 15% |
| Misconception confirmation/explanation/repair | Gradually fade current music to silence |
| Independent transfer assessment | Completely silent: music AND SFX, including no answer-dependent cues |
| Trial or quest completion | Brief one-shot victory/achievement jingle, subject to SFX preference; no overlapping background track |

**No separate exploration versus code-tracing state:** movement, reading C++ and committing decisions occur together. Keep music steady throughout an active room (orientation, discovery/practice and retry as applicable), regardless of movement, hover, highlighted line or individual correct actions. Only transition on meaningful route/learning phase changes. Return to the same world music smoothly on resuming active gameplay, without restarting on every render or step.

The menu track also applies to the quest creator and journal when music is enabled. Keep pause, help and leave dialogs and interim learning checkpoints quiet. Resume the appropriate track when gameplay resumes. Results remain quiet apart from the eligible one-shot completion event. Use a short smooth fade (initial 300–500 ms, verify by listening), but ensure assessment audio stops immediately at entry even if a fade was running. An incorrect committed decision may trigger one gentle corrective cue on entry to feedback, then silence for reading/answering the explanation; do not repeatedly cue confirmation answers. Trial jingle only after the actual valid completed independent assessment, regardless of score; no mastery implication. Quest jingle only after actual linked quest completion; on the final quest stage prefer the quest cue rather than playing both jingles. No celebration on reload, history navigation, incomplete assessments, abandoned trials or mere re-render. Preserve text/visual feedback and accessibility, regardless of mute state.

### 26.4 Technical implementation

Inspect current src/app/App.tsx, src/pages/Play.tsx, src/pages/Transfer.tsx, src/pages/Results.tsx, src/session/controller.ts, quest progression, src/game/config.ts, src/storage/preferences.ts and src/storage/progress.ts first. Current inspected Play implementation creates HTML Audio per lastAction; Phaser has audio.noAudio enabled. Replace fragmented playback with one lifecycle-aware app-level audio manager, not a competing Phaser audio system.

- Preferred library: [Howler.js](https://github.com/goldfire/howler.js), MIT, [official API and usage](https://github.com/goldfire/howler.js#documentation). Inspect pinned source/API for Howl, play/pause/stop, loop, volume, fade, unload, loaderror/playerror and unlock handling; verify current compatible release and licence before installing. Use a typed adapter and appropriate pinned types if needed. Browser audio fallback is acceptable if justified and equivalent; do not add multiple competing libraries.
- Separate pure state-to-audio policy from playback and UI. Derive scene and phase from actual router/session/quest state, not key presses, DOM guessing or a new semantic engine. Centralise BGM and SFX channels, keep at most one audible BGM track, cancel stale fades/loads and prevent overlapping effects or duplicate completion events. Use stable event identity (run/stage/action/quest as appropriate) and existing completion evidence.
- Provide clearly labelled independent Music and Sound effects controls, adjustable volume, keyboard-accessible controls with visible state and immediate mute. Persist bounded preferences locally and map the legacy sound boolean to sound effects. Respect stored mute. If the browser blocks autoplay, retry on a trusted click or keypress. Handle rejected or unavailable playback without blocking gameplay.
- Pause/cancel pending audio on hidden tab/window blur as appropriate, navigation, teardown and errors; resume only if visible, permitted and appropriate to current state. Never resume stale world music during assessment. Clean up listeners, sounds and asynchronous tasks; React StrictMode and rapid navigation must not multiply playback.
- Use Vite BASE_URL or resolved import URLs; test production GitHub Pages subpath and root-base builds. No backend, paid API or external runtime dependency. Keep reduced-motion and keyboard fixes intact; no audio-only instruction or feedback.

### 26.5 Validation, evaluation and release gates

Implement in order: (1) verify/audition and document exact assets, (2) central audio policy/manager and preference migration, (3) route/learning-state integration and accessible controls, (4) browser and listening tests, (5) optional separate audio evaluation. Develop on a feature branch and preserve the stable pilot until tests pass. Do not merge/deploy automatically or broaden scope to other worlds/languages.

| Gate | Required verification |
|---|---|
| A01 — Asset provenance and quality | Exact audio licence, creator, source and conversion documented; actual files auditioned for vocals, level, abrupt effects, clipping and loop seams. Verify local compressed production asset URLs and transfer sizes. Unavailable/failed asset falls back gracefully to silence or documented licensed alternative. |
| A02 — Playback policy | Unit-test menu 30%, both worlds 15%, no transitions on movement/code tracing, feedback fade and retry resume, silence in independent assessment, pause/checkpoint policy, route changes and settings scaling. Test completion event identity, no premature or duplicate cues and no stacked trial/quest jingles. |
| A03 — Controls and lifecycle | Browser-test autoplay on page load, gesture fallback, persisted mute, independent music/SFX toggles and volumes, migration, missing assets, hidden-tab/pause/resume, rapid transitions, StrictMode/teardown and root/subpath builds. No overlapping audio, no stale resume; no manual focus requirement or keyboard regression. |
| A04 — Learning integrity | Test both worlds and Personal Quests, feedback and replay, checkpoints and independent assessment (all audio silent, no answer cue), completed/incomplete/abandoned/history routes. Existing educational decisions, assessment and reporting unchanged. Run lint, typecheck, unit/integration tests, production build and full browser suite; record actual results and manual listening checks. |
| A05 — Evidence and limitations | Keep main educational pilot audio condition fixed (prefer silence), record condition. Optional separate consented, counterbalanced music-on vs silence comparison with equivalent unseen tasks, identical SFX condition, record prior experience, accuracy, completion time, perceived focus/distraction/enjoyment; report actual N and paired outcomes and limitations. No causal/ADHD-specific claims from small uncontrolled samples or subjective preference alone. No fabricated data; if no audio study occurs, label benefits unvalidated. |

Record implementation status, actual test outcomes, licence manifest, unresolved audio issues and pilot status in docs/EVALUATION.md. Audio may be scope-cut if it threatens release stability, accessibility or the educational pilot. Judges should be able to complete the entire product silently. Pitch language: evidence-informed optional audio designed to balance immersion and cognitive demands, not scientifically proven to improve programming comprehension.

---

## 27. First-time Adventurer's Guide and readable learning reports — approved P0 usability milestone

**Status:** Approved 14 December 2026. Implemented locally on branch `feat/p0-guide-and-report-clarity` (not merged or deployed): `src/components/AdventurerGuide.tsx` (reusing `Dialog.tsx`), the guide state inside Play's existing `dialog`/paused state, additive `tutorialSeen` in `mindtrace:v1` with an in-memory fallback, reviewed practice rules in the Feedback Registry (`conceptFeedback().practice`) and a shared `ConceptNote` used by Results and the Journal. Automated gates E60–E63 and the automated part of E64 pass; physical-device checks and the E64 consenting-tester session remain pending. See [EVALUATION](docs/EVALUATION.md#first-time-adventurers-guide-and-readable-reports). Original brief: implement before the next round of user testing. An early tester reported confusion about the objective and interactions on first entry, perceived improved understanding after playing, and found the report phrase "Correct on a new assessment question" unclear. This is qualitative feedback, not measured learning improvement. Do not publish identifying details or private messages. Preserve the two worlds, eight trials, Personal Quests, Adaptive Engine V2, learning checkpoints, assessment and audio policies. No new runtime dependencies, backend, language model, worlds or curriculum expansion.

### 27.1 First-time Adventurer's Guide

**Experience:** World selection → trial selection → actual room loads → a single RPG-themed instruction poster overlays the visible room with gameplay paused → Begin Adventure → normal unscored sign interaction. This is not a separate tutorial level, guided answer, multi-step tour or replacement for orientation. The same guide applies on initial entry from a Personal Quest, direct valid room route or curated trial. Automatically show once per browser, shared across both worlds and all trials; returning players go straight to the room. Help reopens it whenever needed. Aim for roughly 20–30 seconds of reading (a usability target, not measured).

**Poster content and hierarchy (approved design):**

| Element | Copy / purpose |
|---|---|
| Title | Adventurer's Guide — Learn to read code through adventure |
| Objective | Read the code and choose what happens next. |
| Move | WASD or arrow keys; on-screen arrows on touch devices. |
| Interact | Approach a marked object and press E (or Space when the map has focus), or use the named action buttons. |
| Solve | Check the highlighted C++ line and current values before choosing an action. Explain that wrong choices receive feedback and a retry. |
| Learning journey | Discover: trace the code. Practise: try a new challenge adapted to your performance. Assessment: answer three questions without gameplay help, then read your report. |
| First task on initial entry | Read the sign in your room. The Read the sign button is an equivalent action. |
| Primary action | Begin Adventure |
| Footer | Reopen this guide anytime through Help. |

Use existing room art behind the poster; do not replace the room with an illustration or generate unrelated assets. Reuse DESIGN.md tokens, dark panel #192530, gold focus/accent #F2D58A, world-specific green/purple accents, existing pixel art and Silkscreen for a short display heading only if legible. Body uses the existing system font, short sentences, small labelled control diagrams/keycaps, visible hierarchy, one primary action and no decoration competing with instructions. Use a subdued backdrop, 44 px minimum controls, sufficient contrast, responsive width and bounded internal vertical scrolling on small screens; ensure the dismissal action is reachable on 320–375 px and in landscape. Show both touch and desktop alternatives or adapt emphasis to input capabilities; never hide a working alternative on hybrid devices. No correct code answer or score in the poster.

**Implementation contract:**
- Add reusable src/components/AdventurerGuide.tsx. Inspect and reuse src/components/Dialog.tsx (native HTML dialog/showModal and focus management), Play.tsx, GameHost.tsx, LearningProgress.tsx and the existing design system. Render over the real mounted room, not a separate route. Coordinate room readiness via actual GameHost lifecycle if needed; show loading/error fallback gracefully without trapping a learner.
- Treat tutorial visibility as part of Play's existing paused/blocked state from the initial render. Use one modal at a time; existing leave, pause, restart, audio and Help behavior must remain usable. Block Phaser keyboard/pointer, on-screen movement, accessible action commits, and pending movement while open; do not merely cover canvas with CSS. Opening or closing the guide must not dispatch orient, commit, hint or any learning evidence. Preserve current session revision, position and phase. Clear held keys, restore appropriate focus after dismissal, and use the existing quiet Help/pause audio policy (§26); no stale audio playback.
- Keep existing native dialog accessible naming, focus containment, Escape/cancel handling and focus restoration. Initial guide may close with Begin Adventure or Escape (both count as dismissal, not a completed learning activity). No automatic timeout. Help reuses guide content, with Back to room and the existing context-eligible explicit hint action; first-task instruction only while orienting. Reopening Help must not reset progress or silently give hints.
- Extend existing mindtrace:v1 progress schema additively with a bounded boolean guide-dismissed preference (e.g. tutorialSeen). Missing/invalid value defaults to false; preserve existing reports, quest data, audio preferences and exposure history on reads/writes. Persist on intentional dismissal only, not on render. Read-modify-write against current storage; preserve other tabs' latest valid data. Clear local progress resets the flag. If storage is blocked, allow play and remember dismissal in memory for the current app lifetime; do not trap the learner or claim persistence succeeded. No account, tracking, external calls or new learning events.

### 27.2 Learning report clarity and actionable concept explanations

**Goal:** A learner should understand what each result means, how MindTrace knows it, and the relevant rule to practise, without reading diagnostic jargon. Keep the existing report structure, scores, one status per concept, same-trial linked evidence and expandable detailed answer review. Update the Adventurer's Journal through the same shared presentation source.

Inspect src/learning/learningReport.ts (summarizeLearningReport, conceptStatusLabels), src/learning/feedback.ts (conceptFeedback), src/pages/Results.tsx, src/pages/Journal.tsx and tests/learningReport.test.ts. Keep all 15 currently registered Skill definitions covered. Extend the existing Feedback Registry with typed, reviewed concept/rule-specific explanations or practice reminders; no duplicated catalogue, generated advice or new diagnosis policy.

**Wording contract (examples, conditionally selected from actual evidence):**

| Existing meaning | Proposed student-facing wording |
|---|---|
| Correct fresh primary assessment item(s) | You answered a new question about this concept correctly, without help. Use plural/count only if supported. |
| Incorrect fresh primary assessment item | You got a question about this concept wrong in the final assessment. |
| Independent gameplay success only | You used this concept correctly during the game, without hints. |
| Insufficient evidence | We haven't tested this concept enough yet. |
| Supported unresolved specific gap | You still need to practise [plain-language operation] without hints. |
| Possible unresolved gap | An earlier answer suggests you may need more practice with [operation]. |
| Verified earlier repair | You corrected an earlier mistake about [operation] in a new challenge without help. Only say assessment instead when verified there. |
| Help used | You used hints or guided steps during the game. |
| Earlier mistake with no open gap | You made a mistake earlier in the game. |

Use accurate terminology: loop boundaries concern which values satisfy the limit (not necessarily the distinct loop-stop skill). Show a concrete actual example only if reliably reconstructable from stored evidence; otherwise use a reviewed concept-level rule. A generic example must be labelled as such, not presented as the learner's actual choice. Prefer short direct statements, explain technical terms, avoid redundancy between a summary and its evidence.

**Layout per concept:** name + existing textual status; one concise explanation of the concept; current result in plain language; a relevant "What to practise" rule when needs_practice is supported; optional expandable "How we know" / earlier practice details for additional evidence and history. Keep important unresolved difficulties visible without opening details. Pair status with readable text, not colour alone. Use the existing responsive report panel styling, typography and native details/summary pattern. Keep session summary, assessment score, journal navigation, replay and existing export controls. No answers or grades before assessment completion.

**Evidence invariants:** Understanding demonstrated / Needs more practice / Not assessed remain exactly the existing status derivations (§12.3, §23, §11.2a). Do not convert untested, repeated, assisted or one-choice steps into independent evidence; do not conflate gameplay with assessment, or suspected with confirmed misconceptions. A perfect assessment may coexist with an unresolved specific gameplay gap: show the correct fresh answer AND the precise remaining difficulty in one Needs more practice row. An earlier verified repair remains history if a later mistake reopens the gap. No new mastery percentages, aggregate gain estimates, next-topic ranking, mandatory replay, learning pathway or recommendations about which trial to play. **Narrow amendment to §§11.2a and 12.3:** permit concise rule-level "What to practise" guidance within a currently evidenced concept row only; this is explanatory feedback, not a new recommendation system. Preserve raw events, stored report schema, JSON export, assessment freshness and grading. Existing saved reports benefit from the new presentation on read without rewriting evidence.

### 27.3 References and implementation sequence

Research/design references, not additional dependencies or evidence of MindTrace efficacy:
- [Driver.js](https://github.com/kamranahmedse/driver.js) and [documentation](https://driverjs.com/) — open-source overlay/onboarding pattern; use the existing single native dialog instead of adding a multi-step tour library.
- [React Joyride](https://github.com/gilbarbara/react-joyride) — reference for dismissible, keyboard-accessible React onboarding; do not install for this single poster.
- [W3C modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and [native dialog technique H102](https://www.w3.org/WAI/WCAG22/Techniques/html/H102) — focus management, modal isolation and keyboard operation.
- [Xbox Accessibility Guidelines: objective clarity](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/109) — clear gameplay objectives and instructions.
- [W3C clear content guidance](https://www.w3.org/WAI/WCAG2/supplemental/objectives/o3-clear-content/) — short readable explanations.
- [Education Endowment Foundation: Feedback](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/feedback) — specific task-focused actionable feedback.
- [GOV.UK Frontend](https://github.com/alphagov/govuk-frontend) and [Details pattern](https://design-system.service.gov.uk/components/details/) — progressive disclosure of secondary information.

Review the actual source/docs and licence before any reuse; implement original React/TypeScript/CSS using existing dependencies. Record exact reference usage in docs/LEARNING_REFERENCES.md and align DESIGN.md with final UI during implementation. Do not claim these sources validate the specific poster, report or learning benefit.

Order: (1) guide component, storage migration and modal/game lifecycle; (2) shared evidence-grounded report copy and concept-level rules, Results/Journal layout; (3) automated regressions and real desktop/mobile walkthrough; (4) follow-up usability testing. Keep changes targeted; preserve stable features and pilot time. Do not merge/deploy implementation automatically.

### 27.4 Acceptance gates (preserve E01–E59 and A01–A05)

| ID | Required verification |
|---|---|
| E60 — First-run lifecycle | Fresh browser enters any first trial in either world or Personal Quest: one guide, actual room behind it, no automatic orientation. Dismiss, navigate, restart, replay, switch worlds, reload: no repeat. Help reopens; clear progress resets. Test legacy/malformed flag, storage denial, concurrent preference writes and direct routes; preserve reports, quests, exposures and audio. |
| E61 — Interaction and layout | While poster is open no keyboard, pointer, touch, queued movement or action button can mutate gameplay/session. Test focus containment, Escape, Enter/Space, held keys, restoration, Help/hint behavior, no stacked dialogs, loading/error, audio quiet/resume. Inspect actual room at desktop, 375 px, 320 px and landscape; no clipped dismissal, horizontal overflow or hidden controls. Test WebKit/Chromium touch as feasible and manually verify on actual devices; disclose untested physical devices. |
| E62 — Report correctness | Cover all 15 skills across eight trials; fresh correct/missed, mixed/repeated/incomplete/unavailable assessments, independent gameplay, help-only, possible/supported/refuted difficulty, earlier repair and later relapse, legacy/evicted history and perfect score with unresolved specific gap. Assert unchanged status/score/evidence and accurate distinct wording; preserve export and linked trial/quest scope. |
| E63 — Report usability | Results and Journal share feedback; one concept row, visible unresolved gap, plain-language rule, accessible expandable evidence, no invented historical details or premature answers. Desktop/mobile/keyboard checks; keep navigation and saved report replay functional. Update existing text assertions deliberately, not by removing semantic coverage. |
| E64 — Verification and learner feedback | Run npm run lint, npm run typecheck, npm test, npm run build and npm run test:e2e, including new tests and existing audio/quest regressions. Record actual outcomes, screenshots and limitations in docs/EVALUATION.md. Ask new consenting testers to enter a trial without coaching, record time/attempts to understand objective and complete first interaction, then explain a concept result and what its evidence means in their own words. Record actual responses, device and prior experience separately from §16 learning-gain pilot. Do not fabricate data or treat subjective improvement as proof of learning. |

**Release boundary:** Both improvements are P0 usability work, not a new learning engine. Mark implemented only after actual checks; follow-up user testing remains pending until conducted.


## 28. Four-world expansion and Personal Quests V2 — approved normative amendment

**Status (14 December 2026): implemented locally across four worlds and sixteen trials.** Full GitHub Actions regression, physical-device checks, the §16 learner pilot and a deployed-demo walkthrough remain pending. See [E65–E71 local verification](docs/EVALUATION.md#four-world-expansion-and-personal-quests-v2). This section supersedes earlier deferrals of Arrays, Memory Vault, nested loops, break/continue, the earlier two-world-only catalogue, and conflicting requirements to run all browser tests locally. Earlier sections describe existing behaviour or historical plans where not amended. Preserve §23 Adaptive Engine V2, §24 registry and quest contracts, §25 invocation semantics, §26 audio and §27 guide/report behaviour. The current baseline is eight registered trials across Loopwood Forest and Recursive Depths; the approved upper target is sixteen across four worlds. No unverified feature or incomplete trial is exposed merely to reach that count. No additional runtime dependency, server, LLM, arbitrary code execution, other language, PDF/OCR, OOP, general interpreter, or exact simulation of uploaded code. Keep S$0 core runtime. Release existing verified functionality if expansion threatens pilot, stability or submission.

### 28.1 Deliverables and order

| Stage | Priority | Deliverable | Release gate |
|---|---|---|---|
| A | P0 | Shared integration foundation and broader existing-loop/recursion matching | E65–E66 |
| B | P0 | Array Ruins: indexing, traversal, modification | E67, E69–E70 |
| C | P1 | Memory Vault: address/dereference, reassignment/aliasing, references/parameter passing | E10, E68–E70 |
| D | P1 | Loopwood: nested loops, break/continue | E41, E68–E70 |
| E | P0 | Matcher benchmark, physical-device smoke checks, pilot, pitch and release | E69–E71, §16, §20 |

Proceed one independently verifiable stage at a time. Pilot recruitment and fixed pre/post preparation start immediately in parallel; no requirement to wait for all sixteen trials. Freeze features before submission; omit an unfinished stage rather than weaken correctness, accessibility or learning evidence. Stage C/D are approved expansion, conditional on schedule and stable preceding gates. World names: Loopwood Forest, Recursive Depths, Array Ruins (approved working title), Memory Vault (retain §9). Stable new trial IDs proposed in §24.1 are implementation defaults; preserve existing IDs. All six Array/Memory trials and two loop trials share the established game loop: direct selection OR Personal Quest → Discover → diagnostic recap → one fresh targeted/parallel Practise challenge → practice recap → optional same-trial replay or three independent assessment items → Learning Report and Journal. No forced replay, cross-trial mastery inference, or superficial extra rooms counted as trials.

### 28.2 Shared integration foundation (before new worlds)

Source inspection found current Topic/Skill/LevelConfig/SemanticState unions in src/engine/types.ts, two-world checks in src/content/worlds.ts and src/storage/progress.ts, fixed maps and choice placement in src/content/maps.ts, topic branches in Play.tsx, and legacy assessment lookups in src/learning/assessment.ts. Registry-driven practice (src/learning/adaptive.ts), trial-scoped report summaries and quest stage metadata already provide useful extension points. Do not claim adding a registry row alone is enough.

- Extend typed topic, skill, configuration and semantic-state contracts with bounded discriminated unions. Keep existing Program/Step/Decision and seeded choice helpers. Introduce only the operations needed by each trial; pure engine independent of UI/storage. Use exhaustive dispatch, validated configurations, stable IDs, semantic signatures and meaningful distinct distractors. Review any existing two-topic ternaries or maps, including route guards, menu, code/HUD/state rendering, Phaser scene/bridge/prop placement, assessment, diagnosis, feedback, persistence, export, quests, audio, CSS and accessibility. Prefer a single typed world catalogue/metadata boundary instead of duplicated hardcoded allowlists where appropriate. Do not rewrite the working controller or introduce a plugin framework.
- All trials within a world reuse the same map/art/Room scene, protagonist, controls and lifecycle. New render adapters translate committed semantic states into indexed cells, pointer links or loop counters. No independent simulated state in Phaser. React accessible state/action alternatives remain equivalent to map actions, keyboard and touch. Clear labels, focus and status, no reliance on colour; retain tutorial, modal blocking, input recovery, responsive design and Journal compact presentation. Actual new room/preview compositions must use the existing CC0 Ninja Adventure asset family; use distinct warm sand/amber Array Ruins and blue/teal Memory Vault palettes, 20×12 logical grid and readable system-font state labels. Preserve existing art. Record exact assets in manifest; do not invent provenance. Reuse already licensed soundtrack or silence for new worlds rather than source extra tracks by default; preserve settings, feedback/assessment silence and completion cues, no invalid audio URLs. Final asset selections/layouts are implementation decisions subject to screenshot checks.
- Preserve all legacy reports, quest stages, trial IDs, preferences, tutorialSeen, exposure histories, raw events, exports and existing local storage boundaries. Extend runtime validators and exposure loading for all registered topics; no loss of old data or accidental acceptance of unknown topics/configs. Legacy A/B forms only for existing legacy topics; new worlds use trial-scoped frozen adaptive items, not invented legacy fallbacks. Explicitly handle unsupported legacy records. Keep current bounded retention and show unavailable history honestly; do not change retention policy without approval. Verify cross-tab writes and clear-progress behavior.
- Every trial declares reviewed skills, misconception tags, entry and candidate generators, assessment bank and feedback definitions. Same shared diagnosis, adaptive selection, checkpoint, report and Journal functions; preserve supported vs possible vs generic vs assisted evidence and §23 freshness rules. Register at least three distinct reserved assessment items per primary assessed skill; generate fresh discriminating variants for each supported misconception, test coverage and honest fallback. A correct answer never clears an untested specific gap, and no credit from one-choice, repeated or assisted steps. Preserve no early answers, frozen manifest, exact scoring and independent verification. The existing report and Journal need data/metadata integration, not separate new systems.

### 28.3 Array Ruins (three trials)

Reference pattern: indexed cells, selection/highlighting and step-wise mutations from Algorithm Visualizer/Array1DTracer. Original RPG adaptation: row of labelled storage chests with index badges separate from values, highlighted active index/element and clear before/after changes. Same map for all three trials. Use small fixed one-dimensional int arrays (suggested 3–5 elements), bounded integer values, explicit initialisation, no pointer decay, multidimensional arrays, vector, dynamic allocation or unsafe memory accesses. Never execute out-of-bounds reads/writes; where a question tests an invalid index, learner identifies it as invalid and the game stops/skips the attempted operation without assigning any value. No claim of a predictable C++ result for undefined behaviour.

| Trial | Bounded semantics / gameplay | Candidate skills and misconceptions (names illustrative; use reviewed stable tags) |
|---|---|---|
| arrays.index | Read a constant or known index; distinguish index from value; choose valid indices or identify invalid access | A_INDEX: one-based indexing / index-as-value; A_BOUNDS: last index is size / negative index valid |
| arrays.traverse | Bounded ascending loop over actual elements; condition, index update and sum += arr[i]; visit chests and update total | A_TRAVERSE: skip/repeat elements, off-by-one; A_VALUE: add i rather than arr[i]; A_ACCUM: overwrite running total rather than accumulate |
| arrays.modify | Assign to a chosen index, read current values; explicit temporary-variable swap in sequenced statements | A_WRITE: wrong destination or other cells change; A_SWAP: overwrite old value / lose temporary / incorrect sequence |

Suggested pure ArrayConfig/ArrayState: array values, known index, accumulator, temporary/result slots, operation/phase, bounded traversal state; immutable snapshots. Each accepted decision changes only the specified state; show actual highlighted C++ line and matching accessible controls. No unsupported code emitted. Use distinguishable values where needed; equal values must not produce misleading diagnostics. Fixtures (verify against native C++ for defined behaviour): [4,7,2,9], arr[1] = 7; valid 0–3, index 4 invalid (classification only, do not execute); [4,7,2], sum starts 0, traversal yields 13; arr[1]=5 gives [4,5,2]; tmp=arr[0]; arr[0]=arr[2]; arr[2]=tmp gives [2,5,4]. Different unseen values, indices, start totals and swap positions; meaningful alternatives and fresh variants for every taught rule. For mixed array/loop input allocate both only when both actual construct matches are supported, warn that stages teach separately.

### 28.4 Memory Vault (three trials)

Build on §9 exact pointer semantics, symbolic addresses A/B, p/q bindings, fixtures P-ENTRY through P-ALIAS-REASSIGN, and four P_* skills. Use a shared blue/teal vault map: two labelled variable cells with distinct address badges and values, separate pointer pedestals with labelled directional arrowheads; alias writes change the one shared cell; pointer reassignment changes only one arrow. SeePlusPlus is a design reference, not an execution backend. Preserve bounded ≤6 pointer operations per level unless a separately reviewed bounded reference-call template requires additional steps.

| Trial | Supported operations | Target misconceptions |
|---|---|---|
| memory.address | Bind to live local int, read and write through pointer | P_ADDRESS, P_DEREF: address vs value, wrong target, dereference mutation |
| memory.alias | Copy pointer binding, rebind, read/write/increment shared target | P_REASSIGN, P_ALIAS, applicable P_DEREF: rebind vs mutation, copy value vs address, rebind p also rebinds q |
| memory.reference | Bind local int& once; assignment through reference; simple single-parameter function calls by value or int& with bounded body and return | New reviewed reference/parameter skills: assignment through alias vs rebinding, independent value parameter vs shared reference, caller state after call |

Reference state: explicit immutable reference binding to a live cell, separate value-parameter local cell with bounded lifetime, call/return phases and caller/callee labels; do not depict a reference as reassignable or promise a physical stack address. Example int a=3,b=7; int& r=a; r=b; => a=7,b=7, r still aliases a; void changeValue(int x){x=9;} leaves caller a unchanged; void changeRef(int& x){x=9;} changes caller a to 9. Include contrast with pointer rebind; use §9 pointer fixtures and native C++ oracle for defined states. No null/dangling access, pointer arithmetic, pointer-to-pointer, dynamic allocation, pointer/reference returns, overload resolution, complex calls or general memory model. Never diagnose from mere presence of &/* tokens. Label addresses symbolic and distinguish them from stored values.

### 28.5 Loopwood additions and existing trial recognition

Use §24.4 bounded loop rules and original forest map. Add typed configs/states and pure builders (or extend appropriate existing builders without breaking simple loops).

- loops.nested: exactly two bounded for counters, inner initialisation every outer iteration, separate checks/updates, suggested ≤9 inner-body executions, no arbitrary depth or mixed control in this initial family. Grid representation shows outer/inner counter and active cell; count actual inner-body executions and optionally accumulate a reviewed expression. Test inner reset, loop order and total iterations rather than guessing multiplication in arbitrary dependent bounds. Fixture i=0..1, j=0..2, count++ gives six executions, j resets to 0 on second outer pass. Include zero-inner-iteration case, asymmetric bounds and fresh discriminating repairs.
- loops.control: bounded authored for with one reviewed if predicate and break or continue, explicit code line and control destinations. break exits innermost loop (only one in this family); continue skips remaining body but executes for update before next condition; distinguish normal iteration, skip, exit. Fixture i=0..4, if(i==2) continue; sum+=i yields 8; replacing continue with break yields 1. Include first/last/no-trigger cases where meaningful. No general nested control, switch fallthrough or nonterminating loop. Use shared rules only when equivalent; new tags for actual control errors.
- Extend existing descending unit-step variants coherently: current advanced trial accepts abs(step)>1, so matcher cannot simply route i-- without updating accepts/generators, signatures, diagnostic distractors (no duplicate correct/assumed step), assessment eligibility and native fixtures. Cover descending -1, pre/post increment/decrement, constant i += k / i -= k, i = i + k / i = i - k and safely resolved previously declared counter where shape is supported. Reject ambiguous identifiers, incompatible comparison/direction, zero or unknown step and unsupported side effects. Preserve simple loop semantics and existing assessment signatures.
- Broaden direct recursion matching for braced single-return base cases, reviewed accumulator argument variations and conventional Fibonacci addition of two pure direct self-calls. Source match only allocates concept practice; C++ plus operands are not guaranteed left-to-right. Existing branching gameplay remains explicitly sequenced child calls with distinct result slots; tell learner that exact call order of uploaded expression is not simulated. Reject ambiguous overload/shadowing, mutual or conditional calls and side-effect-dependent unsequenced expressions. Do not expand general recursion interpreter.

### 28.6 Personal Quests V2 allocation and benchmark

Retain §24.7 browser-local worker, pinned web-tree-sitter/tree-sitter-cpp WASM, 2 KiB UTF-8, 2,000 nodes, depth64, two-second deadline, source spans, preview confirmation, no stored raw code/filename, validated concept-practice request, bounded quest storage and stage-specific reports. No external execution or LLM. Expand matcher alongside each verified trial, not ahead of playable capabilities. Use typed AST nodes, field names and scoped identifier checks; inspect actual pinned grammar/node-types, do not rely on regex token presence or assert general semantic/type analysis.

Match fixed int array declarations and supported subscript reads/writes, bounded traversal and explicit temp swaps; distinguish array declaration brackets from access and unrelated overloaded subscripts. Match simple live local int pointer declarations/bind/copy/rebind/dereference reads/writes and int& bindings or simple direct value/reference function definitions/calls with unambiguous known parameters. Reject ambiguous types, lifetimes, aliases or unsupported syntax; warn partial coverage, do not silently allocate an unrelated trial. Nested/control-specific match uses actual ownership/structure; do not silently label a nested loop as equivalent to ordinary for or imply break/continue semantics before its trial is shipped. Preserve useful separately recognised portions with explicit limitations. Mixed supported constructs deduplicate trial IDs, retain source spans, stable source order and user selection; explain that stages practise concepts separately, not combined program behaviour. Unrecognised/malformed inputs have clear no-match or manual review states. Add representative paste examples for each implemented family, include unsupported limits in UI.

Create 30–50 independently labelled representative snippets across existing syntax, new supported forms, mixed examples and negatives (including comments/strings, overloaded/member forms, unsafe memory, unsupported nesting/side effects). Preserve prior fixtures and report actual sample composition; avoid choosing only obvious positives or tuning every held-out item. Separate development fixtures from held-out benchmark where feasible; independently review expected trial sets and partial warnings before measuring. Report exact allocation-set accuracy, per-trial precision/recall with denominators, false allocations/missed matches, correct rejection and partial-coverage handling; do not claim general C++ accuracy. Benchmark on actual implemented scope if a stage deferred. No invented measurements.

### 28.7 Research, implementation references and licensing

Design references, not runtime dependencies or validation of MindTrace learning efficacy:
- [Algorithm Visualizer](https://github.com/algorithm-visualizer/algorithm-visualizer) (MIT), [Array1DTracer](https://github.com/algorithm-visualizer/algorithm-visualizer/wiki/Array1DTracer), [Array2DTracer](https://github.com/algorithm-visualizer/algorithm-visualizer/wiki/Array2DTracer): indexed state, selection and grid progression. Implement original chest/grid presentation rather than import its backend.
- [SeePlusPlus](https://github.com/knazir/SeePlusPlus): memory/reference visualization, symbolic cells/arrows. Application code MIT; separate Valgrind derivative GPL per project README. Do not copy or integrate the Valgrind backend or GPL components. Visual patterns only.
- [Tree-sitter C++ grammar](https://github.com/tree-sitter/tree-sitter-cpp) (MIT), [Tree-sitter](https://github.com/tree-sitter/tree-sitter): inspect pinned grammar for AST matching and retain existing worker.
- [Phaser examples](https://github.com/phaserjs/examples) (MIT) and [Phaser examples site](https://phaser.io/oss/examples): reuse compatible Phaser 3 patterns only; do not migrate engine or use incompatible Phaser 4 code.
- [Ninja Adventure asset pack](https://pixel-boy.itch.io/ninja-adventure-asset-pack) (CC0; existing asset manifest): existing 16px art family and original compositions.
- [ACM CS2023 Software Development Fundamentals](https://csed.acm.org/sdf-cs-core/): introductory control flow, arrays, recursion, parameter passing and program reasoning scope. Not evidence of measured learning benefits.
- C++ language reference: [arrays](https://en.cppreference.com/w/cpp/language/array), [pointers](https://en.cppreference.com/w/cpp/language/pointer), [references](https://en.cppreference.com/w/cpp/language/reference), [break](https://en.cppreference.com/w/cpp/language/break), [continue](https://en.cppreference.com/w/cpp/language/continue), [evaluation order](https://en.cppreference.com/w/cpp/language/eval_order). Verify actual defined C++ traces using existing native C++ regression approach, including state/side effects rather than final answer alone. No execution of user-uploaded source.

Review exact upstream source/version and licence before any reuse; document actual usage in docs/LEARNING_REFERENCES.md, asset provenance and THIRD_PARTY_NOTICES.md if relevant. No new dependencies proposed. Retain existing pinned versions and original code; do not copy third-party game art or infer licence of arbitrary external assets. Update DESIGN.md only to reflect actual final UI, docs/PERSONAL_QUESTS.md for supported grammar and limitations, README for current shipped scope, docs/EVALUATION.md for actual results. These references and designs do not establish implementation, performance or learning effectiveness.

### 28.8 Acceptance gates and efficient verification

Preserve all E01–E64, E10/E41 and A01–A05 semantics. New gates are additive; no weakening previous tests.

| Gate | Required verification |
|---|---|
| E65 — Foundation | Existing eight trials, routes, legacy reports, quest stages, preferences, exposure and adaptive behaviour unchanged. Verify all supported topics from catalogue to routing, renderer, assessment, report, storage and audio; reject invalid topics/trial/config. No incomplete public trial. |
| E66 — Existing syntax | Reviewed positive/negative fixture pairs for descending unit-step, alternative updates, prior declaration, braced base, accumulator variants and pure Fibonacci allocation; confirm accurate warnings and matching gameplay/assessment semantics. Native C++ checks for new defined variants. |
| E67 — Arrays | Three trial entries, native trace fixtures, boundary classification (never execute invalid access), distinct distractors, misconception checks and fresh targeted variants; direct and quest paths, three-item independent assessment, report and Journal; exact state after writes/swaps. |
| E68 — Memory and loop additions | §9 pointer fixtures, reference/value-parameter contrast, immutable reference bindings, nested reset/count/zero cases and break/continue update semantics; defined native C++ oracles, valid bounded configs, targeted diagnosis and fresh assessment per shipped trial. Preserve E10/E41. |
| E69 — Full learning integration | Each new trial direct and question-derived, Discover → diagnosis → appropriate Game2 (or documented feasible fallback) → optional replay → frozen independent assessment → report/Journal, reload saved run and return links. Verify two different actual misconceptions select distinct meaningful targeted practice when feasible; history, assistance, unresolved specific gaps and freshness behave as before. Mixed multi-world quest progression, per-stage report linkage, invalid/evicted records and data privacy. |
| E70 — Usability and platform | Real room and preview assets, accessible keyboard/touch controls and state labels, tutorial/help/modal lifecycle, audio defaults and quiet assessment; desktop and 320/375px/landscape screenshots, no horizontal overflow, accessible alternatives for all decisions. Record real-device checks separately from emulation. |
| E71 — Evaluation and release | Actual held-out matcher metrics with limitations, §16 learner pilot or explicit uncompleted status, README scope and provenance accurate, deployed demo walkthrough, full CI passes. No fabricated gains or guaranteed judging outcome. |

**Testing policy (normative across BUILD.md, including §15 and E64):** During development, run only affected unit/integration/native C++ and targeted Playwright tests. At the end of each coherent stage run lint and production build (includes typecheck), affected tests and a focused browser smoke with screenshots; run full unit suite once if shared infrastructure changes justify it. Reuse passing results only if relevant code and environment have not changed. Do not repeatedly run the entire E2E suite locally, reinstall unchanged dependencies or retry passing cases without cause. Full lint/unit/build and full Playwright regression remain mandatory in GitHub Actions before merge/deployment, not optional or waived. Fix genuine CI failures with targeted reproduction and rerun CI; never delete, skip, weaken or bypass existing gates to save time. Existing workflow is the release gate; CI parallelisation/sharding is a separate optimisation only if measured and separately approved. Record exact commands, outcomes, changed tests, pending CI and physical-device limitations, not inferred success. No automatic merge/push/deployment by implementing agents without user instruction.

**Final scope boundary:** Four worlds/16 trials is the approved target, not an unconditional shipping promise. Retain the validated eight-trial build and complete §16 educational validation in parallel. A smaller reliable release with honestly reported pilot results is preferable to unvalidated breadth. The full official judging rubric has not been verified; the priorities are engineering/educational choices, not official scoring weights.


## 29. Scalable Question Families and Adaptive Learning Refinement — approved normative amendment

**Status (14 December 2026): implemented locally for the six Array Ruins and Memory Vault trials.** See [E72–E78 verification](docs/EVALUATION.md#scalable-question-families-and-adaptive-learning). Full CI, physical-device checks and learner evaluation remain pending. Preserve the shipped four worlds and sixteen trials, latest room artwork, §23 Adaptive Engine V2 evidence policy, §24 typed trial registry and Personal Quests, §26 audio, §27 guide/report and §28 integration/verification. This amendment refines generation, replay, candidate ranking, misconception confirmation and assessment content; it does not replace the engine. Implement the six Array Ruins and Memory Vault trials first (P0 structural generation and assessment, P1 refined diagnosis). Make shared contracts reusable by Loopwood, Recursive Depths and future concepts without requiring their content migration now. No new worlds, trial IDs, backend, external AI, arbitrary user-code execution, runtime or test dependencies, or broad UI redesign. Keep S$0 runtime. Continue learner evaluation in parallel, not contingent on shipping every optional improvement.

### 29.1 Motivation and source-inspected baseline

On the sixteen-trial baseline, src/engine/concepts/arrayTrials.ts and memoryTrials.ts produce 32 candidate configurations per trial but mainly vary numeric operands and target/index. Their candidates functions do not use the target to diversify operation structure. src/engine/arrays.ts and memory.ts each define one trace shape per trial family. src/engine/concepts/traceAssessment.ts constructs three reserved items per primary skill from the first eligible gameplay decision (48 items across these six trials, counting the shared skills in distinct trials). These are exact-configuration-held-out, not necessarily structurally independent. src/engine/trace.ts tags only the second supplied answer and creates a check with the same prompt/options, correct answer at index 0. src/learning/misconceptions.ts uses step checks and answer-index predicates for confirmation. Existing src/engine/variants.ts already validates candidates, blocks exact reserved/seen signatures, ranks discriminating opportunities and considers incidental gaps; its bounded search currently considers the first 32 candidates. src/session/controller.ts already uses generateVariant for optional fresh same-trial replay. Existing source inspection is not a measured learning-gain result.

Goal: distinguish understanding of C++ rules from recall of a single code pattern, select more informative practice for diagnosed difficulties and verify independent application. Numeric variation remains useful, but does not by itself establish structural novelty or mastery.

### 29.2 Shared typed question-family contract (P0)

Extend existing TrialDefinition/registered trial extension points. A stable trial ID represents the concept; a stable structural family ID represents a reviewed program/operation shape within that trial; a semantic signature identifies a particular meaningful configuration, independent of seed, option order, run ID or arbitrary label. Do not confuse the current config.family (trial category) with a new structural family; use an explicit typed field or equivalent unambiguous discriminator. Example contract (names illustrative; adapt to existing code):
- Family metadata: stable namespaced family ID, owning trial ID, content version, supported skills, eligible misconception rules, entry suitability/difficulty, purpose (gameplay or reserved assessment), bounded parameter constraints, deterministic generation and validation, and semantic fingerprint.
- Family builder: shared typed pure operations, C++ code emission, actual semantic state trace, decision/answer derivation and feedback from the same reviewed semantics. Prefer composable bounded operations (indexed read/write, traversal, temporary capture, pointer bind/copy/rebind/read/write, reference assignment, bounded calls) and reuse existing state/render adapters. Avoid separate hand-coded correct answers for each seed, duplicated engines, arbitrary C++ interpretation, general AST execution, or unnecessary framework abstraction. Explicitly authored finite family shapes and reviewed misconception rules are appropriate; parameter values, candidate selection, derived outcomes and distractors must not be hardcoded per question. New family registration should not require editing trial-specific if/else chains in adaptive selection, assessment ranking or report presentation.
- Family validation: every generated config has registered ownership, allowed parameters, meaningful bounded execution, complete code and trace agreement, reachable decisions, supported skills and reviewed feedback. At least one suitable introductory entry shape per trial and approximately three distinct gameplay shapes per refined trial (including existing). The examples in §29.4 set the approved coverage; choose equivalent bounded forms only if they test the same specified concepts and disclose deviations. A changed variable name, seed, option order, operand or cosmetic syntax alone is not a new structural family. Structure includes executed operation sequence, index expression form, traversal bounds/direction and pointer/reference operations as applicable.
- Retain old config interpretation as the legacy/base shape. Preserve exact canonical signatures for old supported configurations and reserved questions, and retain stable template/trial/skill/tag IDs. New signatures include actual semantic operations and operands, not cosmetic identifiers. Canonicalise equivalent generated configurations across family aliases where appropriate; do not claim a different family ID alone makes duplicate code fresh. Distinguish a structural fingerprint from exact identity. Maintain historical assessment IDs/signatures as exclusions even if no longer selected. Use additive versioned metadata where practical; any changed config/schema/content version needs explicit compatibility path, tests, and frozen historical report support. Do not discard reports just because their trialVersion/contentVersion predates refinement.
- Add bounded exposure metadata for structural family identity, scoped to trial and use (gameplay/assessment), if needed. Preserve existing exact exposures, report limits, quest linkage, settings and privacy. Infer legacy family only where the old config or saved metadata unambiguously establishes it; unknown history remains unknown. Do not persist uploaded source or broaden collection. Keep deterministic generation and bounded runtime. Candidate budget stays finite (existing maximum 32 evaluated per request unless measured reason for change); ensure balanced family sampling before truncation so eligible families are not silently excluded. Generate lazily or cheaply, not an unbounded combinatorial pool. Record actual candidate coverage and rejection reasons.

### 29.3 Selection and replay policy (P0)

Continue exactly two challenges per cycle, optional same-trial replay at the established checkpoint, followed by three independent items. No new forced game, difficulty ladder, score or XP.

- Game 1 first encounter: select a reviewed beginner-friendly entry family through registry metadata, deterministic seeded valid config. Preserve entry suitability and existing first-time guide. Returning direct entry and optional same-trial replay: prefer a valid exact-fresh family not previously used in the relevant saved/linked history, then less recently used structural family, then exact-fresh same-family variant if the finite pool requires it. Never select a harder or unsupported family solely for novelty. Replay availability must still require feasible fresh Game 2 under existing controller checks. When no fresh safe option exists, preserve honest unavailable/repeated fallback semantics; no claim of novelty or forced replay. Distinguish exact freshness from structural novelty in audit data, not a new student-facing score.
- Game 2: preserve §23 gap ranking and target selection; the selected target remains the highest feasible unresolved gap. First filter for valid, permitted, non-reserved exact-fresh candidates that provide an actual discriminating opportunity for that gap. Family metadata is a coarse filter, not proof of coverage; inspect actual built decisions and distinct distractors. Preserve existing exact-fresh preference, primary opportunity ranking and incidental unresolved-gap coverage; add a generic structural preference as a tie-break within equally appropriate candidates (prefer different family from Discover and less-used family). Do not trade a specific misconception for superficial novelty or a lower-priority gap. If no other structure can test the target, use the same-family exact-fresh repair; if none exists, follow existing documented next-feasible/generic/parallel fallback without pretending the specific gap was tested. For parallel practice, prefer structural novelty among valid comparable candidates.
- Keep family choice generic and deterministic from registry data and seed; no array/memory-specific branches in planPractice, generateVariant ranking or selectAssessment. Audit candidate family, exact identity, actual target opportunity count, relevant novelty, fallback reason and selection result. Avoid inflating evidence or treating multiple similar steps as independent just because a seed/family differs. Preserve cumulative linked same-trial evidence, assistance handling, confidence, no cross-trial mastery inference and unresolved-specific-gap reporting.

### 29.4 Reviewed gameplay family scope (six trials)

Retain each existing baseline family and its previously validated skills. Add the following structurally distinct bounded variations. Use small defined integer examples, 3–5 fixed array elements, ≤5 traversal iterations, bounded memory operations and explicit C++ statements. Code examples below are specifications of operation shapes, not an exhaustive literal question bank.

| Trial | Existing baseline | Additional reviewed gameplay shapes |
|---|---|---|
| arrays.index | Direct indexed read plus boundary classification | Computed index with known i and i + k; compare legal versus illegal computed indices (classification only, no invalid access). Include index/value confusion and last-valid/one-past/negative distinctions. |
| arrays.traverse | Full ascending traversal and running sum | Reverse traversal with signed int counter and >= lower bound; partial traversal from/to interior indices. Distinct values, nonzero initial totals and meaningful stop cases; show actual visited indices and accumulator. |
| arrays.modify | One write then temporary swap | Dependent assignments where later read sees updated value; explicit swap shape without unrelated preceding write (different positions and order). Show intermediate cells/temp and final array, not just memorised swap formula. |
| memory.address | Bind p, indirect write/read | Read then copy value between two live variables through p or *p; write through p using another variable's current value. Distinguish address, value and mutation; use different read/write sequences. |
| memory.alias | Copy q, rebind p, mutate q, read p | Mutate shared cell before rebinding, then read through both bindings; rebind q independently and write through p/q in a different sequence. Verify alias copy vs shared target vs independent binding. |
| memory.reference | Bind r, assign through r, contrast value/ref calls | Reference-only assignment with current-value dependency; bounded two-parameter swap by value versus by reference (one reviewed call shape with distinct caller cells, explicit temp and parameter locals), or comparable simple function effect sequence. Explicitly show which caller values survive return. |

Use only well-defined C++17 behavior. Maintain symbolic addresses and reference bindings; no unsafe/null/dangling access, pointer arithmetic, pointer-to-pointer, dynamic allocation, ambiguous aliasing arguments, arbitrary recursion, unsequenced side effects or unsupported language constructs. For invalid array indices, ask classification without executing read/write or assigning a supposed result. Two-parameter call support must be a bounded reviewed extension of the existing reference state, not a general function interpreter. Preserve the shared accessible state display; extend local/parameter representation only as necessary to show correct semantics. Do not invent hidden state or animate an answer before the student commits.

### 29.5 Independent held-out assessment (P0)

Replace traceAssessment-derived banks for the six refined trials with dedicated, reviewed transfer templates that reuse pure semantic evaluation, not the original gameplay decision/prompt. Do not merely change operands, rename variables, reorder answers or hide the map. Author assessment-only structural shapes/compositions that exercise the same skills at comparable beginner difficulty without requiring untaught concepts. Examples: compute final sum for a bounded slice using an inclusive condition; predict final array after dependent writes; identify valid computed index; trace final values and bindings after an extra sequenced alias mutation; predict caller effects after value/reference call. Use valid, self-contained snippets (function definitions/call context where needed), explicit queried state, concise prompt and no answer-bearing hints, intermediate state display or feedback before submission. C++ invalid accesses are classification-only.

Keep exactly three frozen independent questions and existing §23 priority: actual Game 2 target, other unresolved gaps, diverse eligible concepts. Preserve exact freshness, global reservations, no pilot overlap and repeated-item policy. Among equally relevant eligible items prefer structural novelty relative to gameplay, prior assessments and the current manifest; never sacrifice a specific-gap test to achieve diversity. Assessment-only families cannot enter Game 1/2. Track exact canonical program/config identity separately from item ID and structural fingerprint; prevent gameplay/assessment reuse even when question purpose or ID changes. Reserve legacy and new assessment identities and preserve exposure of previously displayed items. At least three distinct reserved items per primary skill (existing minimum), with at least two meaningful held-out structural question forms per primary skill for these six trials; different parameters can supply the third or further items. Each registered specific misconception must have at least one reviewed independent discriminating assessment opportunity; where a target has no eligible fresh item, record the honest unassessed reason rather than credit an unrelated item. No arbitrary item count inflation; add only validated items. Freeze displayed item, answer order, grading, tags, explanation, source version and identity for the whole cycle and historical report; preserve original historical answers/scoring on reload. A correct response only verifies what it actually tests; report "Understanding demonstrated" remains limited to recorded independent evidence, not mastery or long-term retention.

### 29.6 Distinct misconception diagnosis (P1)

Extend the existing misconception/feedback registry and trace helper with reusable rule-driven distractor derivation and contextual checks. Examples: index as value vs one-based index, one-past vs negative bounds, skipping/repeating traversal, replacing sum vs adding index, wrong write destination vs stale read, lost temporary, address/value confusion, write to wrong cell, copied pointer follows later rebind, reference can rebind, caller value copied back, reference treated as local copy. These are candidate reasoning rules, not empirically proven diagnoses. Reuse established tag meanings when appropriate; new tags require stable names, skill mapping, reviewed explanation and practice rule. Do not retroactively reinterpret old evidence.

For each meaningful decision, compute the correct outcome from actual semantic state/operation and generate plausible wrong outcomes using reviewed bounded incorrect-reasoning functions/predicates. Deduplicate by semantic answer identity; if a wrong outcome has multiple plausible rules, remove its specific tag or choose an unambiguous alternative. Correct outcomes never tagged; accidental arithmetic/other errors remain generic. Keep current UI's maximum three reachable gameplay choices and accessible equivalent. Do not force two specific distractors if only one is defensible, or fabricate extra mistakes. A rule is discriminating only if its predicted wrong outcome differs from correct and competing explanations in this context. Candidate opportunities and assessment tags must use the same rule semantics.

Confirmation: generate a separate, short contextual probe of the underlying rule, not a repetition of the original question/answers. For example, after p=&b incorrectly moves q, ask whether q's stored address was independently assigned, or use a small contrasting binding scenario; after adding the index, ask what arr[i] denotes for a different index/value. Use actual relevant context or a distinct reviewed mini-scenario. Provide explicit correct option and per-option support/refute/inconclusive mapping, associated hypothesis and corrective explanation. Do not infer support from answer position or any incorrect answer. Shuffle/map options safely; grade display and diagnostic classification from the same immutable mapping. Preserve skip and generic fallback if no useful distinct probe exists; no confident supported classification on an ambiguous answer. Wrong confirmation supporting only a different hypothesis remains inconclusive for the original one unless explicitly represented and validated by existing evidence contracts. Confirmation is assisted, not independent assessment credit. Preserve §23 supported/refuted/possible confidence, independent repair verification and cumulative evidence. Register feedback/practice wording for all new tags, using shared Results/Journal and no new diagnosis UI system.

### 29.7 Integration, research and evaluation

- Keep all sixteen trials and stable routes, original map art, gameplay controls, tutorial, audio, storage, Personal Quests and report/Journal behavior. New families are internal variants of existing trials; no new quest stage IDs or unnecessary picker entries. Match additional supported source patterns only when useful and conservatively covered by the existing trial semantics; no broad parser expansion, no exact simulation claim, preserve previous fixture/benchmark behavior and explicit partial warnings. Both curated and quest-derived entry use the same registered generation, practice, replay and assessment. Test existing reports (including legacy/base configs and old trace-derived items), quest linkage, exposure migration, mixed-world quests and save/reload. Preserve raw events and frozen historical scoring. Prefer additive family audit metadata, not a report schema rewrite.
- Reference [PrairieLearn](https://github.com/PrairieLearn/PrairieLearn) and its [generation documentation](https://docs.prairielearn.com/question/server/) and [question overview](https://docs.prairielearn.com/question/overview/): parameterised variants, generated correct answers, separation of question generation/rendering/grading. Reference [CMU CTAT](https://github.com/CMUCTAT/CTAT) and [example-tracing tutorial](https://cdn.ctat.cs.cmu.edu/CMUCTAT/CTAT/docs/tutorial-example-tracing.html): explicitly model correct and incorrect problem-solving paths and error-specific feedback. Reference [fast-check](https://github.com/dubzzz/fast-check) and [seeded configuration](https://fast-check.dev/docs/configuration/): deterministic invariant testing across parameter ranges. Adopt patterns, not their servers, tutoring platforms, code or new runtime/test packages. Use existing seeded RNG, Vitest and native C++ oracle harness; consult §28.7 language references. Confirm exact upstream source/licence before copying anything; document actual research usage in docs/LEARNING_REFERENCES.md. These are engineering and tutoring design precedents, not evidence that MindTrace improves learning or that these exact rules are validated.
- Follow §16 pilot protocol in parallel. Recruit 10–20 consenting adult introductory computing learners if feasible; common trial, comparable independent 3-item pre/post A/B counterbalanced, equal opportunity/time, record exposure, assistance and attrition, no hints/feedback during held-out testing, audio off. Keep pilot items reserved from gameplay and product assessment. Retain original planned loop pilot unless a separately documented comparable array/memory protocol is chosen before data collection; do not pool results across different content versions/trials as if equivalent. Record actual paired scores, denominators, improved/unchanged/worse, completion, evidence of correction and short clarity/usability feedback. Optional equal-time conventional practice comparison; without it report association not causation. No new website feature required; no invented participants, learning gains, retention or official judging weights. Physical device/learner checks cannot be marked complete by code generation alone.

### 29.8 Implementation and acceptance

Implement in one coherent milestone with internal order: (1) family contract/legacy compatibility, (2) six trial gameplay families and candidate/replay diversity, (3) independent assessments, (4) distinct diagnostic probes and feedback, (5) verification/documentation. Learner evaluation runs independently. No need for user approval between internal steps unless a material unresolved requirement or genuine blocker. Do not publish incomplete content or weaken earlier acceptance checks; a stable validated subset is preferable to unfinished scope.

| Gate | Required verification |
|---|---|
| E72 — Registry and scalability | All sixteen stable trials; six refined trial family catalogues, typed validated registration, rejection of unknown/wrong-purpose family and invalid config. Demonstrate a new test family through registry/metadata without special adaptive-selector branches; legacy config/signature and frozen report compatibility. |
| E73 — Generative semantic correctness | Parameterised tests across bounded seeds and edge cases for each gameplay/assessment family. Reproducible failures record seed and family. Native C++ independent oracle checks representative generated traces/intermediate and final states and branch boundaries for each shape; test invalid-index classification without undefined execution. Correct unique choices, canonical dedup, reachable controls and deterministic generation. No hardcoded per-seed answer table. |
| E74 — Replay/adaptive diversity | Beginner first entry; returning entry and optional replay prefer a different valid fresh structure when feasible; exact-fresh same-family fallback; no eligible candidate case. For distinct specific misconceptions, actual discriminating candidates are selected and relevance dominates novelty. Test bounded balanced family coverage, no reserved/seen reuse, preserved cumulative evidence and generic fallback. |
| E75 — Independent assessment | Each refined primary skill has >=3 distinct reserved items and >=2 reviewed held-out structural forms; each supported tag has a discriminating item. No trace-derived duplicate or gameplay/pilot leakage (including legacy signatures); correct grades, stable frozen manifests, exactly three items, target relevance and novelty ties, exposure/repeated/incomplete/unavailable handling, no premature answers. |
| E76 — Diagnosis | Multiple distinct plausible error rules where applicable; ambiguous/colliding outcomes generic; correct never tagged. Distinct contextual confirmation with explicit support/refute/inconclusive/skip across option ordering; no positional inference, no assisted credit, specific gap only verified by actual independent opportunity. Shared report feedback and evidence status preserve historical meaning. |
| E77 — Integrated experience | Targeted browser walkthroughs for each refined trial, direct/quest route coverage, representative replay and targeted practice, assessment and report reload/Journal; old saved progress, mixed-world quest, existing worlds, controls and mobile layout unchanged. No artwork or unrelated UI changes. |
| E78 — Evaluation/release | Record actual family/skill/tag coverage, tested seeds and failures, assessment diversity, benchmark changes if matcher touched, exact commands and results in docs/EVALUATION.md. Update BUILD.md implementation status, relevant DESIGN.md/README.md/LEARNING_REFERENCES.md and PERSONAL_QUESTS.md only as applicable. Full GitHub Actions regression before deployment; actual pilot and physical-device evidence or explicit pending status. No unsupported claims of measured learning. |

**Testing policy:** §28.8 remains normative. Use focused Vitest/native fixtures and targeted Playwright for modified paths; lint and production build (includes typecheck) at coherent checkpoints, full unit suite once if shared changes justify it, no full local E2E suite or unnecessary repeated successful tests/builds. Full unchanged CI gates are mandatory; no skips, bypasses or removal of existing coverage. Keep all existing E01–E71 and audio gates. Document pending CI truthfully; implementing agents do not push/merge/deploy without explicit user instruction.

**Release scope:** sixteen existing trials, six refined first. The reusable architecture is intended to accommodate future content, not a mandate to refactor all other worlds now. Educational validation and stable release take priority over more curriculum breadth.


---

## 30. Educational Positioning and Judge-Ready UX — approved normative amendment

**Status (15 December 2026): implemented locally, including the compact §30.2 homepage refinement.** See [E79–E83 verification](docs/EVALUATION.md#educational-positioning-and-judge-ready-ux) and the [compact homepage measurements](docs/EVALUATION.md#compact-homepage-refinement). Full CI, formative usability, physical-device and learner checks remain pending. Final planned UI refinement before learner testing. Preserve four worlds, sixteen trials, §23/§29 adaptive policy, §24 Personal Quests, all historical reports, §27 onboarding, existing gameplay/assessment controls, maps, pixel art and visual identity. The approved change is information hierarchy, accessible presentation and one fresh-preference audio default. No new runtime/test libraries, backend, AI services, new curriculum, gameplay overhaul, or independent scoring/diagnosis system. Follow §28.8. Keep §16 evaluation and §19 submission preparation in parallel.

### 30.1 Goal and source-inspected baseline

Current src/pages/Topics.tsx introduces MindTrace and its tagline, then Journal, Personal Quest, audio disclosure and fantasy world cards. src/content/worlds.ts already provides concept names and descriptions; src/pages/Trials.tsx renders trial metadata. src/components/LearningProgress.tsx uses Discover → Practise → Assessment. src/components/Checkpoint.tsx and src/learning/checkpoints.ts already expose actual strengths, difficulties and reasons for the next challenge. Results and Journal share evidence-derived concept summaries. Do not duplicate that logic in a marketing layer.

Make the educational purpose recognisable to a first-time visitor or judge within approximately ten seconds (proposed usability target, not measured). Position MindTrace as an adaptive C++ learning adventure: students may know syntax but struggle to reason about execution, so they practise code through interactive challenges, receive evidence-grounded personalised practice and independently apply concepts to unseen code. Gaming is the delivery medium, not the primary product claim. Do not promise diagnosis of every misconception, mastery, improved grades, accessibility conformance or winning odds without supporting evidence.

Design precedents:
- [CodeCombat](https://github.com/codecombat/codecombat): programming learning through a game; preserve MindTrace's own interaction/art identity. CodeCombat's hosted levels are not open source; do not copy them.
- [Exercism C++ track](https://exercism.org/tracks/cpp) and [concepts](https://exercism.org/tracks/cpp/concepts/): concept-oriented content navigation. Retain MindTrace's authored trial content.
- [Python Tutor](https://pythontutor.com/): visual execution/state as a design precedent already covered in the existing specification; no integration or reuse required.
- [Nielsen Norman Group, Homepage Design: 5 Fundamental Principles](https://www.nngroup.com/articles/homepage-design-principles/): communicate purpose early and make next action clear.
- [W3C WAI Designing for Web Accessibility](https://www.w3.org/WAI/tips/designing/), [Writing for Web Accessibility](https://www.w3.org/WAI/tips/writing/) and [WCAG 2.1](https://www.w3.org/TR/WCAG21/): use clear headings, sufficient contrast, visible focus, text alternatives and accessible audio controls.
These references justify presentation principles, not product impact or official scoring weights. No external assets, code or UI packages to import. Document actual usage in docs/LEARNING_REFERENCES.md and DESIGN.md.

### 30.2 Homepage (P0)

Refine the existing Topics page; no separate promotional splash screen, registration barrier or new landing route required. Use the existing wordmark, Silkscreen headings where already appropriate, system body text, CSS theme tokens, local pixel-art previews and established buttons. No generic SaaS redesign, stock artwork, new icon dependency or decorative animation. Preserve the fast path to a trial. This refinement prioritises less reading and stronger visual storytelling, not a larger hero or a new milestone.

Approved content hierarchy (shorten wording without changing meaning):
1. Header: MindTrace wordmark, prominent My Learning (Adventurer's Journal), and accessible independent audio settings. Retain **Adaptive C++ learning adventure** and **Play the logic. Understand the code.**
2. Brief purpose: **Discover your mistakes, tackle personalised challenges, and test your understanding.** Primary action **Start learning** moves focus/scroll to the actual concept chooser (or equivalent immediate entry); no extra selection step or unexpected session start.
3. **How MindTrace works**: a compact connected horizontal flow on desktop, using the same terminology as LearningProgress: **Discover** — Identify learning gaps; **Practise** — Challenges based on your mistakes; **Assessment** — Solve unseen code. Use small recognisable symbols and directional arrows, clear stage headings, and subtle existing-theme gold emphasis on Practise as the differentiator. Aim for approximately 100–120 CSS px total section height on desktop, including heading and internal spacing; this is a layout target, not a fixed height or a reason to clip content. Do not use three oversized individual cards, large icons or paragraphs. Adapt to narrow screens with wrapping or a compact stack without horizontal overflow or reduced legibility. Keep the meaning available in text; decorative icons/arrows must not be required to understand the sequence. Explain evidence-based targeting and parallel/fallback practice in About (§30.5), not a long homepage paragraph. Do not imply every run diagnoses a misconception.
4. **Choose a concept**: retain the existing two-column world grid where space permits and existing preview art. Make concept titles dominant (Loops; Recursion; Arrays; Pointers & References); show fantasy world name and trial count as secondary metadata. Remove lengthy descriptions from homepage cards; retain reviewed objectives in the trial picker. Compute per-world and total counts from the registered trial catalogue (currently 6/4/3/3, total 16), not literal numbers in markup. Use current world metadata as source of truth. Preserve links to current trial pickers and accessible names identifying both concept and world.
5. **Personal Quests**: use a compact, full-width secondary feature panel below the world grid. Show **Personal Quests**, **Turn your code into a learning adventure.**, **Paste or upload your C++ code to find relevant trials.**, and the outlined **Create a quest →** link to the existing route. Reuse an existing pixel-art book, scroll or quest prop if available. Use a subtly raised surface and restrained gold border. Aim for 90–110 CSS px total height at desktop, with natural wrapping on mobile. Keep the promise limited to matching supported C++ concepts to existing authored trials. Explain that boundary in About and the quest flow. Preserve My Learning, saved-data notices and attribution.
6. Footer: compact collapsed About MindTrace disclosure (§30.5), existing credits, optional factual “Free · No account required” if confirmed by current runtime. Keep detailed methodology, fallback explanations and limitations accessible when expanded. No unverified statistics or endorsements.

Prioritise a compact hero, visually connected learning cycle and early visibility of playable worlds. Aim for the top of the concept grid to be visible without scrolling at a representative desktop viewport (e.g. 1440×900 CSS px, 100% zoom), subject to readable layout and existing notices. Avoid excess vertical whitespace. Aim for approximately 40–50% less visible homepage copy than the pre-refinement implementation; this is a proposed target, not a measured result. Compare before/after visible word counts at the same viewport and collapsed state, excluding hidden About content, and report actual reduction and baseline; do not remove required navigation, accessibility information or notices merely to meet a percentage. Aim for 16px main body copy with comfortable line spacing and clear hierarchy; retain readable layout at 320px, browser zoom and keyboard focus. Preserve current art, typography and colours.

Additional design precedents for this refinement (adopt principles using existing CSS/assets, no new dependencies):
- [USWDS step indicator](https://designsystem.digital.gov/components/step-indicator/) / [open-source USWDS](https://github.com/uswds/uswds): connected, ordered stages with concise labels; present the homepage sequence as an explanation, not a false interactive progress tracker.
- [Nielsen Norman Group, How Users Read on the Web](https://www.nngroup.com/articles/how-users-read-on-the-web/): short, scannable copy.
- [W3C Cognitive Accessibility Guidance](https://www.w3.org/TR/coga-usable/design_guide.html): visual cues, grouping and reduced cognitive load.
- [Lucide](https://github.com/lucide-icons/lucide): consistent recognisable symbols as a visual reference only; prefer existing local assets or simple existing-style symbols, no package installation or unrelated icon style.
- [Nielsen Norman Group, Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/): make secondary methodology and limitations expandable while keeping essential learning actions visible.

- [Primer React](https://github.com/primer/react), [USWDS Card](https://designsystem.digital.gov/components/card/) and [GOV.UK Button](https://design-system.service.gov.uk/components/button/): group the Personal Quests explanation and action, and keep its outlined action secondary to Start learning. Use the local design tokens and pixel art.

**Final presentation refinement (15 December 2026).** The introduction and Practise description now name the link between observed mistakes and the next challenge. The full-width Personal Quests panel gives code-based practice a distinct place below the worlds so it can be found separately from the footer. This refines the existing §30 milestone.

These are presentation precedents, not evidence of improved learning or judging outcomes. Record actual implementation and verification in DESIGN.md and docs/EVALUATION.md after implementation; keep existing §30.8 tests and §28.8 policy. No engine, gameplay, curriculum, dependency or audio-policy change is introduced by this homepage refinement.

### 30.3 Trial picker and discovery checkpoint (P0)

Trial picker: lead with programming concept, show fantasy world name/preview as supporting context, make reviewed learning objectives and trial titles easy to scan. Use registry descriptions and existing route builders, not duplicated lists or hardcoded links. Preserve all sixteen direct/quest entries, focus behaviour and back navigation.

Discovery checkpoint: make the next challenge's purpose the most immediately scannable information. Reuse describeDiscovery, existing nextChallenge/evidence/feedback registry and selected practice plan. Present short paired sections such as **What you struggled with** and **Why your next challenge is different**, then one primary button such as **Start personalised practice** for a genuine targeted challenge (otherwise **Start Challenge 2** or **Start final assessment** as applicable). Display the actual selected gap and its evidence, not the first observed error or an invented diagnosis. Keep strengths, mistakes/help, untested concepts, relevant examples and unavailable/fallback explanations available, with secondary details progressively disclosed if necessary. No false assertion of an established misconception: distinguish supported, suspected, generic error, help-only, no observed difficulty, unavailable fresh targeted challenge and familiar/parallel practice according to existing policy. Do not change what session.next selects, when practice/replay/assessment is available, or the meaning of evidence. Retain accurate phase and challenge counters, accessible focus and real data. Keep Practice checkpoint honest about independent/repeated/assisted results, existing optional replay and assessment paths.

Gameplay remains unchanged beyond the audio preference amendment. Do not replace room interactions, create semantic state in Phaser, alter code/inspector timing or add new game mechanics to sell the educational concept.

### 30.4 Learning report (P0)

Reorder and simplify presentation of the existing Learning Report so that its first useful content answers: what was demonstrated independently, what needs more practice and what was not assessed. Reuse summarizeLearningReport, conceptStatusLabels, ConceptNote and the existing evidence-grounded “What to practise” and “How we know” presentation. Keep actual assessment review, evidence provenance, assistance/freshness and unresolved-gap qualifications. Preserve the exact existing status meanings, frozen grading, report export, linked quest navigation, historical reports and Journal consistency. Do not compute new scores, infer mastery from game completion, turn repeated/assisted correct choices into independent understanding, hide failed evidence or invent a learner profile. Journal layout remains unchanged except shared wording/metadata compatibility if genuinely necessary. Retain visual and textual feedback even when sound is disabled.

### 30.5 About MindTrace and submission framing (P1)

Add concise accessible About content via an existing-pattern disclosure or small same-style page, with a clear return to learning. Explain the target audience (introductory C++ learners), the learning barrier, the Discover/Practise/Assessment cycle, transparent rule-based adaptation and bounded supported constructs. Explain Personal Quests accurately. Link to the public repository, actual evaluation documentation and research/asset acknowledgements; keep technical details secondary. Distinguish generated-program/native/unit/browser verification from actual learner outcomes. If learner evaluation remains incomplete, say so plainly, without placeholder scores, testimonials, claims of retention or proof of effectiveness. Use actual documented metrics only when their version, scope and provenance are clear, otherwise link to the evidence rather than hardcode a stale dashboard. No official judging weights unless verified against current event rules. The About content supports the judge's evaluation; the main learning path remains learner-first. §19 demo should show a genuine misconception → reasoning correction → targeted practice → independent assessment using actual software, not a fake successful report. User testing and submission material remain the next priorities.

### 30.6 Default-on sound effects (approved amendment to §26)

src/audio/policy.ts currently defaults legacySound to false, and src/storage/progress.ts currently sets blank sound to false and passes value.sound === true during read. Inspect current implementation and tests before edits. Amend the existing shared preference parser and blank/migration path together, rather than forcing effects on in the UI or every navigation.

- Fresh browser/no valid saved preferences: Music on, Sound effects on. Retain current volume/gain settings; no new tracks, jingles, cue types, default volume increase or competing audio manager.
- Existing valid modern effects boolean takes precedence, including false; otherwise honour an explicitly stored valid legacy sound boolean, including false. Only absent/invalid modern and legacy effects preference falls back to on. Preserve all saved valid music and volume values including zero. Keep mirrored legacy field consistent when creating/saving preferences; ensure legacy false is not synthesised from absent data. Do not reset progress, silently overwrite saved mute, or force old users to adopt the new default.
- Keep independent accessible Music and Sound effects controls with immediate mute and persistence. Ensure a readily discoverable audio control on the homepage and preserve existing in-room audio controls. Respect blocked autoplay and browser gesture unlock on desktop/mobile; no answer cue on load and no replay of stale missed cues. Missing assets or blocked playback must not impede gameplay.
- Preserve §26.3–§26.5 scene/phase policy: only eligible committed interactions/correct/corrective events and actual completion cues; quiet feedback after the single eligible corrective cue, quiet pause/help/checkpoints, immediate and complete silence during independent assessment, no overlapping background track or duplicate jingles. Completion cues only from existing verified completion event conditions. No new clicks/footsteps or sound-only feedback. Preserve audio teardown, visibility, rapid navigation, error and route behaviour.
- Main §16 learner pilot still explicitly sets both music and SFX off and records condition despite the product default. No claim that enabling SFX improves learning.

### 30.7 Visual and accessibility requirements

Keep DESIGN.md design system: existing theme tokens, local art, restrained pixel style, readable system UI and monospace code, consistent spacing, button hierarchy and reduced-motion behaviour. Use semantic headings and meaningful link/action labels, visible keyboard focus and sufficient text/non-text contrast (target WCAG AA; verify changed surfaces, do not claim full conformance). Aim for ≥44px touch targets in changed primary controls as the existing mobile design target. Ensure layout and focus work at desktop, 375px and 320px portrait, representative landscape and keyboard-only navigation. Avoid tiny explanatory text, overfull rows, colour-only statuses, extra modals, hover-only information and excessive marketing copy. Keep current routes, accessible map alternatives, tutorial and performance budget. Document actual screenshots/contrast checks, not a claimed audit based on mockups.

### 30.8 Acceptance and verification

Implement in one small presentation milestone: (1) homepage/registry-driven concept navigation, (2) discovery and report hierarchy with existing evidence, (3) compact About content, (4) SFX preference amendment and focused regression, (5) documentation. No approval pauses unless a genuine material blocker; do not broaden scope. Keep all E01–E78 and A01–A05 intact.

| Gate | Required verification |
|---|---|
| E79 — Purpose and navigation | Homepage displays educational purpose, compact connected three-stage explanation with subtle Practise emphasis, accessible primary learning action and four concept-first cards with registry-derived counts; real links open all 16 trials, Personal Quest and Journal; preserve notices/credits. Capture before/after visible word counts and desktop learning-cycle height against §30.2 targets; verify early visibility of world navigation and collapsed, accessible About. Check the approved introduction and stage copy, and verify the full-width Personal Quests panel sits below the world grid, uses the outlined quest link, measures around 90–110 CSS px on desktop, and wraps without clipping on mobile. Desktop (including 1440×900), 320/375px portrait and representative landscape screenshots with no overflow or blocked navigation; readable headings, keyboard focus and contrast. Record actual results and justified target deviations. |
| E80 — Adaptive explanation | Actual discovery states cover supported/suspected specific target, generic/help-only, no recorded difficulty, parallel/familiar and unavailable practice. Display matches actual selected plan, retains caveats, no invented diagnosis. Targeted action routes and optional replay/assessment unchanged. Learning Report shows existing independent/assisted/unresolved/not-assessed statuses, historical review/export and quest/Journal linkage with correct evidence. |
| E81 — Evidence and About | Accessible concise About content, valid real source/evaluation links, honest current scope, distinction of technical tests from learner findings; no fabricated numbers or claims. Preserve product learning entry without extra onboarding. |
| E82 — Audio defaults | Unit and targeted browser tests: fresh defaults both on, modern false/true precedence, valid legacy false/true, absent/malformed fields, zero volumes, persistence and reload/clear preferences; saved reports/quests survive. Verify gesture unlock or graceful blocked playback, quiet and assessment policy, one-shot committed and completion cues, independent mute, no unwanted playback or duplicated events. Existing audio gates A01–A05 preserved; real device listening explicitly pending unless performed. |
| E83 — Usability and release | Conduct a separate formative check with five first-time consenting visitors if feasible: show landing page briefly (approximately ten seconds), ask without leading what problem is addressed, how this differs from a conventional programming game and how to start learning. Proposed target at least four of five correctly identify all three; record actual responses, device, assistance, N and limitations, including failures. If not done, mark pending. This is not §16 learning-gain evidence. Record actual technical results/screenshots, changes and pending learner/device checks. Full CI before deployment. |

**Testing policy:** Follow §28.8 globally. Use targeted affected unit and Playwright tests, lint and production build (includes typecheck) once at a coherent checkpoint; full unit suite once only if shared changes warrant. Do not run the full Playwright suite locally or repeatedly rerun unchanged passing tests. Full CI remains mandatory, no skips or bypass. Update BUILD.md implementation status, DESIGN.md, docs/EVALUATION.md, docs/LEARNING_REFERENCES.md and README where applicable (including correct audio defaults). Record actual results, outstanding limitations and CI status. No automatic push/merge/deploy by implementation agents without user instruction.

**Freeze after this milestone:** The separately approved Personal Quests V3 milestone (§31) and its focused learning-experience refinement (§32) are the only feature-expansion exceptions. No other speculative features, Python support or large visual redesigns. Prioritise learner testing (§16), real-device smoke checks, pitch and submission (§19) in parallel; ship the stable V2 experience if §31 threatens release readiness.


---

## 31. Personal Quests V3 — Custom Quest Engine (approved normative amendment)

**Status (15 December 2026): both bounded capability slices implemented locally.** See [actual results and pending gates](docs/EVALUATION.md#personal-quests-v3--custom-quest-engine). Full CI, physical-device checks and learner evaluation remain pending. The current grammar is documented in [Personal Quests](docs/PERSONAL_QUESTS.md#personal-quests-v3). This and the focused V3.1 refinement in §32 are the only feature-expansion exceptions to §30's freeze. It supersedes the earlier exact-simulation deferral only for the bounded, explicitly validated subset below; existing §24.7/§28.6 concept-practice remains the default fallback. Preserve all 16 curated trials, their original semantic builders and evidence, existing assets, navigation, audio (§26), saved progress, independent assessments and §28.8 testing policy. No Python, generic C++ runtime, native execution of uploaded code, external server, LLM, arbitrary generated art/maps or paid runtime. Keep static deployment and S$0 core runtime. Continue §16 learner evaluation and §19 submission work in parallel; never make the submission depend on V3. Prefer the last verified complete subset or unchanged V2 over unfinished functionality.

### 31.1 Product outcome and fidelity

Student pastes/uploads short C++ → analysis preview offers **Play your code** when the entire selected executable fragment is supported and its bounded trace has been validated → one continuous Custom Quest adventure (Discover) using actual source, names, initial values, control flow, combined operations and final state → evidence-linked fresh practice → independent assessment → report/Journal. Do not present a list of separate concept games as exact execution. Use existing **Practise concepts** (concept-practice) for unsupported code, invalid/ambiguous execution, missing inputs, resource limits or unavailable exact engine; show a short concrete reason and retain the V2 preview/selection. If neither mode is supported, explain and link to curated worlds. Never silently rewrite, truncate, approximate or invent an exact trace. No automatic fallback after a learner starts a custom run; clearly offer a separate action.

A single fragment may be a bounded statement block with implicit entry (clearly labelled as such) or a supported program with an explicit entry and deterministic inputs. Do not invent a call argument for a function definition without an invocation; ask for a supported explicit call/entry or offer concept practice. A complete program's actual semantics, not every arbitrary textual snippet, define exactness. Cosmetic formatting or synthetic wrapper must preserve source mapping and semantics. Source-derived correctness is limited to supported well-defined C++17 operations under a documented integer model and initial state. No claim of general C++ compatibility.

### 31.2 Research and execution backend feasibility (gate before runtime adoption)

- [JSCPP repository](https://github.com/felixhao28/JSCPP): first candidate, MIT licence as documented upstream; inspect exact pinned source, dependencies, debugger stepping/variable inspection, maintenance/licensing, browser bundling and trace/line fidelity. Debug-mode timeout is not a safety guarantee; verify independently. Do not install or ship simply because documentation advertises execution.
- [Tree-sitter](https://github.com/tree-sitter/tree-sitter), [pinned C++ grammar](https://github.com/tree-sitter/tree-sitter-cpp/tree/v0.23.4), [web-tree-sitter](https://github.com/tree-sitter/tree-sitter/tree/master/lib/binding_web): reuse existing local parser/worker; AST parsing alone does not establish types, execution or absence of undefined behaviour.
- [Phaser 3.90 Tilemap API](https://phaser.io/oss/docs/api-documentation/3.90.0/class/tilemaps-tilemap) and [Tiled](https://github.com/mapeditor/tiled): reusable authored layouts, object placement and collision; current Phaser/RoomSpec sufficient unless evidence proves otherwise. Tiled is an optional design-time reference/tool, not a runtime dependency.
- [Python Tutor C/C++ visualizer](https://pythontutor.com/articles/c-cpp-visualizer.html), [open-source C++ backend](https://github.com/JuezUN/opt-cpp-backend): reference for state, stack and memory visualisation; do not integrate server/Valgrind architecture.
- [PRIMM](https://computingeducationresearch.org/projects/primm/) and existing §22/§29 learning references: predict and investigate state, derive decisions from reviewed semantics, verify fresh independent application. No claim that these references prove V3 effectiveness.
- [Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers): reuse isolated cancellable worker pattern. A worker is not by itself a security sandbox.

Run a feasibility spike in a non-exposed dev/test path: fixed trusted C++17 native-oracle fixtures for all planned families; compare ordered meaningful source spans, pre/post state, values, branch decisions, scoped locals, call/return, object lifetimes and alias identity as applicable, not just final outputs. Record actual JSCPP version/commit, supported constructs, trace capture limitations, known semantic deviations, bundle/startup impact, worker termination, licence and reproducible commands. JSCPP may be adopted only for a tested subset behind a strict fail-closed validator and independent runtime checks. Do not rely on its raw pointer representations or use it to validate itself. If unsuitable, use a small typed bounded interpreter lowered from the existing C++ AST to reviewed operations; reuse tested existing semantics where practical. Compare candidate against the same fixtures. No general compiler/LLVM WASM or server integration in this milestone. Select one backend based on evidence, not preference; a minimal supported subset may be viable even if later constructs fail. If neither backend passes initial gates, stop V3 and retain V2; document blockers rather than shipping approximations.

### 31.3 Supported subset and safety envelope

Implement in two incremental capability slices, expose only validated complete slices:
- **Slice A:** signed bounded integer variables/literals, arithmetic and comparisons, assignment/compound assignment and increment/decrement, scoped blocks, deterministic if/else, bounded for/while, fixed local integer arrays with valid indexed reads/writes, and combined loops + arrays + conditions in one trace. Support only explicitly reviewed operators, evaluation order and initialisation forms. Short-circuit expressions must be faithfully implemented or rejected.
- **Slice B:** supported direct free-function calls/returns, bounded recursion, pass-by-value/reference and simple local pointer address-of, copying/rebinding, dereferencing and writes to live integer objects. Symbolic object identity must distinguish aliases and separate stack invocations. Scope/lifetime and call order must be verified. No implicit equivalence with existing curated examples. Both slices require a complete learning flow before public exposure.
- Defer dynamic allocation, pointer arithmetic, array decay unless separately verified, pointer-to-pointer, casts, classes/templates, STL, preprocessor/includes, arbitrary external functions, I/O, floating point, concurrency, unspecified/unsequenced observable effects, unsafe or unsupported constructs. Reject unsupported syntax anywhere in selected executable source, invalid/ambiguous types, uninitialised reads, overflow, divide/modulo by zero, invalid index, dangling/null access, unsupported lifetime or unbounded execution; do not execute invalid operations or invent results. Conservative rejection is preferable to broad inaccurate coverage.
- Existing 2 KiB UTF-8, 2,000 AST node, depth 64 and 2-second parser deadline remain. Initial enforced custom trace limits: separate execution deadline 2 seconds, at most 1,000 primitive interpreter operations, 100 retained semantic transitions, 5 loop iterations per invocation of a loop, call depth 5, arrays up to 5 elements, 16 live scalar/object slots and 20 learner decisions. Bound all memory, arithmetic and recursion; if any limit is exceeded fail closed with concept-practice option, not a truncated successful trace. Validate limits in worker and host; measure and justify changes before relaxing them. Group repetitive/deterministic transitions without altering state or source order; show intermediate transitions when needed, and do not discard required diagnostic opportunities.
- Parse/validate before interpretation; worker only, no eval/new Function, native compile/run of student input, dynamic imports of user code, external includes, filesystem/network access from imported code or arbitrary JS bridges. Terminate on deadline, cancellation, route exit or failure; reject stale responses. Only trusted repository fixtures may run under native C++ compiler in tests. Validate returned trace/config/schema and cap serialized result size on host. Use reviewed static CSP/worker deployment compatibility; no source transmission or remote execution.

### 31.4 Game generator and reusable room

Current source-inspected foundation: src/engine/types.ts has Program/Step/Decision and a world-specific SemanticState union; src/content/maps.ts has roomFor(topic, choices), RoomSpec (spawn, blocked, objects), stable object choice IDs and prop anchors; src/game/bridge.ts passes a WorldView with run/variant/revision and RoomSpec; src/pages/Play.tsx and CodePanel/StateInspector currently assume one topic; src/session/controller.ts and trial registry assume one registered trial per cycle. buildTrialRequest explicitly rejects exact-supported. Do not simply flip that flag or cast a mixed state into an existing world type.

Introduce a typed custom execution trace (names illustrative) with original source ranges, immutable before/after state, scoped scalar/array objects, stack frames, symbolic memory bindings, operation kind, exact outcome and optional teaching decision. Lower verified operations into a common trace adapter that derives correct answer from the canonical transition and reviewed, distinct distractors. Build a separate custom discovery session or explicit discriminated extension; keep existing Program/Step/Decision and curated controller paths compatible. Do not register arbitrary user source as a permanent curated trial. Use a typed mapping from supported operations to eligible existing skills/trials; add a new skill only if its rules, targeted practice and held-out assessment are actually implemented and reviewed. For unsupported educational operation show an explanatory transition, not an invented diagnostic tag.

Create **one reusable Custom Quest map** in existing 20×12 tile/320×192 pixel style, with fixed reachable anchors and reviewed collision mask. Reuse RoomScene/GameHost, hero, props atlas, movement, proximity/keyboard/touch and existing feedback/audio patterns; extend typed room/scene configuration for custom room identity rather than changing all existing world semantics. Prefer one map with neutral existing theme and station labels; no per-snippet art or procedural maze. Existing props: signs, gates, chests, update stones, base/descent/return portals, runes. Mapping:
| Semantic operation | Station / interaction |
|---|---|
| Variable assignment, arithmetic, accumulator, counter | Chest/update stone, choose new value |
| Loop condition, if/else | Decision gate, choose actual branch |
| Array read/write | Indexed chest/rune, choose index/value |
| Call, recursive descent, return | Stack station, choose frame/return value |
| Address, bind, dereference, reference/write | Memory station, choose target/value |

Activate only relevant stations, show current source highlight, before-state and active object labels; keep other values available in the mixed inspector. Preserve unique option IDs, 2–3 reachable choice positions where meaningful, stable choice-to-prop mapping and no correctness-revealing location/colour. If alternatives collide, deduplicate and avoid scoring a forced choice. Avoid repeated long walks: compact anchors, repeat interaction nearby and existing accessible action buttons (same semantic commit, no movement required). Non-graded transitions may advance with a short explicit Continue; never skip unseen state or award credit. Wrong answer does not mutate canonical state; use existing confirmation/repair patterns, retry and advance only on correct committed choice. No invented branch execution. Retain revision/run/variant guards, no double commits, pause/restart/leave confirmation, guide, reduced motion, keyboard and touch. Show actual state and source consistently across renderer, inspector and accessibility alternatives.

Example fixture: int a[3]={2,5,8}; int sum=0; for(int i=0;i<3;i++){if(a[i]>4){sum+=a[i];}}. Exact execution checks loop, accesses each indexed element, tests the condition, accumulates only 5 and 8 and updates the counter; final sum=13. Student interacts with the relevant stations in execution order. A false condition skips the assignment entirely. All trace states and decisions must match the independently derived native fixture, not only sum=13.

### 31.5 Adaptive practice, independent assessment and reports

Discover is the exact-source custom run. Evidence remains step-level and explicit: map each supported decision to reviewed skill and (only if discriminating) misconception rule plus source span, before-state, assistance, confirmation outcome and actual correct transition. A single error is not proof of a particular misconception. Ambiguous or new errors are generic/unassessed; never infer weakness merely from imported syntax. Reuse §23 rank/confirmation/repair logic only where semantics match, and preserve §29 structural freshness. Custom discovery may contain multiple topics: rank eligible evidence across the run with deterministic existing-priority semantics, then select one compatible existing registered trial/fresh practice variant that actually tests the strongest supported gap. Do not silently transfer evidence to unrelated trials or fabricate cross-world mastery. If no demonstrated specific gap, offer a relevant fresh parallel practice with honest reason; if no appropriate reviewed opportunity, explain and offer normal concept practice separately. Custom challenge itself does not need arbitrary generated code for Game 2. Preserve optional fresh replay, independent grading, assistance and no early answer reveal.

Use three frozen, reviewed independent questions from the compatible registered assessment bank; prioritise the actual practice target and eligible mapped skills, not every source operation. Ensure no source/trace/gameplay/pilot equivalent in assessment (canonical semantic signature and conservative overlap checks, not string matching alone). If no fresh eligible three-item manifest, report assessment unavailable under existing rules. New condition-only skills cannot be called assessed unless their reviewed practice and independent items exist. Report which concepts were actually observed, practised and independently assessed, which were not assessed and why; no claim of general program understanding from one answer. Preserve existing report scoring/Journal history, current three statuses and provenance. Store custom run linkage explicitly, not as a curated trial with falsified config or historical credit. Record exact source-derived discovery separately from authored targeted practice.

### 31.6 Quest UI, privacy and recovery

Keep homepage and all normal routes unchanged except factual wording after feature verification. In existing creator show clear options: **Play your code** (exact supported trace) versus **Practise concepts** (current V2). Preview supported operations, input/entry assumptions, concise limitations and choice before starting. Do not expose exact option unless validated; explicit unavailable reason. Maintain paste/.cpp parity, cancel, progress, back, no-overflow, actual asset attribution. Use versioned discriminated metadata/session/report schemas; migrate or read legacy V1/V2 without changing original scoring. Preserve V2 metadata-only persistence, no raw source/filename by default. Exact runs may require source-derived trace for restart/reload; keep transient in memory/session lifecycle unless learner explicitly consents to local saving of source or derived trace, clearly explaining what is stored and how to clear it. Prefer minimum necessary metadata, capped storage, no transmission. Without consent offer honest re-import/restart recovery after reload, not fake replay or broken link. Validate persisted untrusted data before reuse; preserve deletion, export, clear and existing storage-error recovery. Keep separate mode labels and limitations in report/Journal; no source disclosure in exported/analytics data without explicit user choice.

### 31.7 Implementation sequence and acceptance

One milestone with internal gates, no routine approval pauses: (1) feasibility spike/backend decision, (2) custom trace contract and reusable map/adapter, (3) Slice A verified exact discovery + complete adaptive/report flow, (4) Slice B verified incremental calls/memory extensions, (5) accessibility, integration and release evidence. Work may overlap but do not expose unverified slice or delay existing pilot. Stop at last complete subset if blockers or submission risk. No speculative unrelated changes.

| Gate | Required verification |
|---|---|
| E84 — Backend feasibility | Reproducible trusted native C++17 fixture comparisons at semantic checkpoints and final states, actual version/licence, worker/bundle feasibility and backend choice. Reject known deviations; no candidate self-oracle. |
| E85 — Exact trace and safety | Slice A mixed loop/array/condition fixtures, varied values, branch false/true, scope, zero iteration, malformed/unsupported input, overflow/divide by zero, invalid indices, resource exhaustion, timeout/cancel/stale worker, paste/file parity and no source transmission; reject invalid inputs without partial exact claims. |
| E86 — Custom room and decisions | Reachable anchors/collision and unique bindings for every supported station, correct source/state/options, wrong choice leaves canonical state unchanged, feedback/retry and single commit, no colour/location giveaway, non-graded transitions, keyboard/touch parity, actual screenshot and narrow layout review. |
| E87 — Calls/memory extension | Slice B trusted native fixture checkpoint comparison for value/reference call, recursion unwind, independent frames, pointer alias/rebind/read/write and mixed cases; reject dangling/null/uninitialised/unsupported order, depth and lifetime issues. Expose only passing forms. |
| E88 — Adaptive flow | At least two different supported custom mistakes select actually different relevant fresh practice where applicable; distinguish ambiguous/assisted/parallel/unavailable cases. Independent held-out manifest, no source/gameplay/pilot overlap, no unsupported skill credit, report and Journal accurately link custom discovery and curated practice; legacy grades unchanged. |
| E89 — Integration and privacy | V2 fallback and all sixteen curated routes preserved; static production root/subpath, storage validation/migration, explicit save consent or re-import recovery, deletion/export/clear, missing backend/worker and cancellation, desktop 1440×900, 375/320 portrait and representative landscape, audio/assessment silence, keyboard focus. |
| E90 — Release and evidence | Record actual backend decision, supported grammar/limits, fixture counts/failures, trace correctness, performance and screenshots, relevant test commands/results, pending real-device/learner evidence and full CI. Stable V2 release path if any required gate fails. §16 pilot and §19 submission continue independently; no fabricated claims or competitive guarantees. |

**Testing policy:** §28.8 is mandatory. Run only relevant targeted unit/native fixtures and targeted Playwright cases locally; DO NOT run the full local E2E/Playwright suite. Full unit suite once only when shared changes warrant it; lint and production build at coherent checkpoints, rerun only affected failures or subsequently changed areas. No skipped/weakened tests or repeated unchanged passing commands. Full GitHub Actions regression mandatory before deployment; preserve E01–E83/A01–A05. No automatic push/merge/deploy by implementation agents without user instruction. Update BUILD.md status, DESIGN.md, docs/PERSONAL_QUESTS.md, docs/LEARNING_REFERENCES.md, docs/EVALUATION.md and README with actual results/supported scope; update asset manifest and THIRD_PARTY_NOTICES only for actual new assets/dependencies after licence verification. Do not mark feasibility, tests, learner study or CI passed until performed.


---

## 32. Personal Quests V3.1 — Learning Experience and Journal Integration (approved normative amendment)

**Status (15 December 2026): P0 and P1 implemented locally.** [Local verification and pending release checks](docs/EVALUATION.md#personal-quests-v31). Preserve implemented §31 bounded execution, V2 concept practice, all 16 curated trials, existing homepage, world art, Phaser room/controls, §23 evidence policy, §29 freshness, §26 audio, and source-free local persistence. This is a focused educational UX and evidence refinement, not a new interpreter milestone. No broader C++ syntax, Python, new worlds, runtime libraries, AI calls, external services, paid runtime, badges/XP or speculative feature expansion. Preserve S$0 and static deployment. Prioritise P0, then P1 when verified and without jeopardising the stable release, §16 learner evaluation or §19 submission. The rubric weights documented in §2 motivate this priority: educational problem 30%, creativity/originality 25%, quality 25%, evaluation/planning 20%. These are design priorities, not estimated winning probabilities or proof of effectiveness.

### 32.1 Source-inspected baseline and goal

src/pages/Quests.tsx already accepts source/file, analyses exact or concept practice, shows trace counts and separate saved quest/discovery lists. Its examples disclosure contains V2-style fragments that are not all eligible for exact play; the main workflow reads like a code submission form. src/pages/CustomQuest.tsx already presents first-try/help counts, observed skills, final state and a fresh practice link. src/pages/Journal.tsx already lists exact discoveries, V2 quests and orphaned authored reports above world tabs, mostly as links. src/quests/customLearning.ts maps six reviewed observations (loop-bound, loop-update, array-index, dereference, reference-write, recursive-return) to existing skills/trials; custom summaries currently store aggregate counts, observed skills and optional target/trial. These baseline observations are not new features. Make the full code → game → evidence → targeted practice → independent assessment journey readily visible and understandable without requiring users to read source internals.

The implementation uses one in-tab editor draft, three worker-validated example sources, a shared quest-history selector and source-free v2 discovery summaries. Existing v1 summaries remain readable. P1 adds typed first-blocker feedback and one reviewed array-value observation using the existing traversal practice and assessment bank.

### 32.2 P0 — Purpose-first quest creator and playable examples

Keep the existing Personal Quests route and title. Use short subtitle **Turn your C++ code into a playable adventure.** At the default entry, place a single prominent Create your adventure panel before history. Reuse existing raised surface, muted gold border, chest/scroll sprite, pixel headings, body font and spacing. Provide labelled paste textarea, .cpp upload, primary Analyse code, quiet Clear/Cancel when applicable; concise privacy line (code stays in this browser tab; only learning summaries/progress saved). Keep limits and detailed guidance in a disclosure. Do not hide validation errors or critical limitations in disclosures. Retain 2 KiB, existing parser/execution limits, cancellation, paste/file parity, focus and storage error handling. Avoid dense text and duplicated headings. Use compact cards/rows rather than a dashboard of large tiles. At small widths stack controls and preserve a full-width readable editor.

Below the creator, **Try an example adventure** offers three compact one-click playable examples using existing local sprites:
- The Hidden Treasure — loops, arrays and conditions. Example: int a[3]={2,5,8}; int total=0; for(int i=0;i<3;++i){if(a[i]>4)total+=a[i];} (final total 13).
- The Recursive Dungeon — calls and recursion. Candidate: int climb(int n){if(n<=0)return 0; int child=climb(n-1); return n+child;} int main(){int result=climb(3);return result;} (returns 6).
- The Memory Puzzle — pointers and references. Candidate: int change(int& x){x+=2;return x;} int main(){int a=3;int b=7;int* p=&a;int* q=p;p=&b;*q=5;int result=change(b);return a+result;} (returns 14).
These are proposed trusted example sources; verify exact eligibility, trace, bounds, decisions and native C++17 checkpoints before enabling each. Simplify candidates if needed without changing their stated concept focus. No fabricated traces, preset correct-answer sequences or bypass of the existing worker/validator/Custom Quest route. One click on Play runs the same analysis and starts the validated exact adventure; no manual copy/paste or extra confirmation when selecting an example. Use loading state and cancellation; on rejection show the real reason and do not launch a false exact quest. Provide a secondary accessible View code action or disclosure so the learner can inspect/edit before analysing. Editing uses the ordinary creator; confirm before overwriting nonempty user-edited text. An explicit example Play action should not destroy a draft silently. Example provenance may be a reviewed static example ID; no raw code or source-derived identifiers stored in history. Verify practice and assessment availability without leaking held-out material; exclude product/pilot signatures, exact/operation overlap and previously exposed items using existing constraints. Do not choose pilot examples or hardcode adaptive outcomes for a demo.

After analysis show **Play your code** as the primary option only for a validated exact trace, with concise entry assumption, supported concepts/stations and step count; **Practise concepts** as secondary, clearly described as separate authored examples. Preserve V2 stage selection, source-span details and warnings. If exact unavailable, offer applicable V2 trials with reason; do not imply exactness, mislabel unsupported code or suggest unrelated concepts. Keep history accessible with a compact recent quest summary and link to Journal Personal Quests; do not render twenty verbose cards before the editor. Existing direct links to quest details and reports remain valid. Distinct named example adventures may be labelled by reviewed example title; personal imports use source-free generic names/stable identifiers and optional existing reviewed concept labels, never variable names, filenames or code.

### 32.3 P0 — Adventurer's Journal: World Progress and Personal Quests

Retain existing world pages, trial index and field notes. Add top-level accessible **World Progress** and **Personal Quests** views (deep link e.g. /journal?view=quests; use existing routing conventions). The existing four world tabs remain inside World Progress; preserve old world/trial query deep links, keyboard navigation and back behavior. Quest view contains concise source-free histories of exact discoveries and concept-practice quests, using existing storage and links. Distinguish mode and actual recorded progress. Default new quest CTA points to creator. Reuse one derived view model for Journal and quest history rather than duplicate progress or introduce a second ledger.

Each exact history entry shows title, Discover → Practise → Assessment stages (with explicit completed, not started, incomplete, unavailable or not assessed states as warranted), first-try/help counts only if present, actual recorded practice focus and a link to the correct report. Derive stage state from the custom summary and validated reports linked by customDiscoveryId and applicable trial; never infer practice completion from a plan, missing report or correct discovery predictions. V2 entries derive trial completion from the existing quest/stage/run association and show stage progress, not an invented exact discovery. Preserve orphaned practice reports after summary deletion, retention/eviction handling, unavailable storage and explicit empty states. Retain existing source-free re-import/restart explanation; do not offer Resume/Replay without necessary transient state. Report link, create quest and next-practice action must perform their stated function and avoid dead ends; never auto-launch a new trial merely from a historical recommendation.

Show a compact learning evidence section per selected quest: observed/diagnosed skills from actual discovery, practice focus and independent assessment status for the relevant skill. Keep current canonical status wording and meanings (Understanding demonstrated/Needs more practice/Not yet assessed or existing equivalent); do not create a second grading system. A specific skill can receive demonstrated-understanding credit only from eligible independent, unassisted assessment evidence linked to that run; unsupported/unobserved concepts are not assessed. Show missing history as unavailable, not a failure or zero. Distinguish generic error/suspected misconception/confirmed evidence/assisted result as appropriate. Never conflate source recognition, first-try gameplay, completion, or a recommended practice with mastery. No double credit for the same linked authored report in World Progress and Personal Quests. A next-step recommendation uses existing actual unresolved evidence or the existing honest parallel/unavailable path; no inference from code presence.

### 32.4 P0 — Explain diagnosis, practice and independent learning results

On exact-discovery completion, replace vague prose with a compact three-part evidence-to-action summary:
1. **What to practise** — actual highest-priority eligible skill or related parallel practice; use canonical beginner-friendly skill name.
2. **Why this challenge** — concrete explanation grounded in the recorded committed decision and applicable misconception/skill rule, with uncertainty appropriate to evidence. Example: “You chose to continue after a loop condition was false” only if that choice was actually recorded. If evidence is generic, say what was answered incorrectly, not an invented reason. If no specific supported gap, state that and offer parallel practice if available.
3. **Your next challenge** — actual selected fresh trial and a short learning objective; one primary action starts it. Keep the current final state/source view transient and available without clutter. Do not reveal independent answers, introduce a hardcoded demo diagnosis or create a new selection algorithm solely for presentation.

Show Discover → Practise → Assessment consistently throughout custom flow, including linked final report; retain actual first-try/assisted counts and explicitly separate exact source tracing from fresh authored practice and independent results. The linked report/Journal shows which skills were observed, practised, independently assessed, unresolved or unassessed. Report an honest unavailable reason if no fresh practice or three eligible questions. Use current report data and evidence contracts; do not inflate mastery or claim causal learning. Where needed extend custom summary with minimal versioned, validated source-free per-skill evidence/outcome categories and reviewed reason/rule IDs (no code, source slices, line text, original names, live values, source-dependent hashes, arbitrary strings or trace). Derive human-readable history from reviewed registry text. Preserve legacy v1 summaries, old report grading, bounded retention, deletion/export/clear and local privacy. If old summaries lack detailed evidence, display only available facts and never reconstruct a specific historical mistake. Live completion may use transient source-linked evidence without persisting source. Prefer additive fields and shared derived selectors over duplicate storage.

### 32.5 P1 — Actionable unsupported-code feedback and reviewed diagnosis coverage

Retain existing exact subset and execution safety bounds. Improve generic rejection output using typed reason codes from the actual AST validator/executor and original line location where available. Explain the first reliable blocker in plain language (e.g. pointer parameters, pointer arithmetic, nested call expression, missing main/entry, too many iterations, invalid array access), distinguish valid but unsupported C++ from syntax error, undefined operation and resource limit, and suggest a supported equivalent only when semantics are known and it is explicitly optional. No automatic source rewriting, invented diagnostics or promise that fixing the first error makes all code supported. Offer verified examples and V2 fallback, clearly state when no concepts matched. Retain precise cancellation/worker errors, avoid exposing raw exception internals, no source text in saved reasons. Do not expand interpreter semantics or relax validator to improve apparent acceptance.

Audit the six existing observation mappings, trace transition kinds, actual distractors, misconception confirmation predicates, curated skill registry, fresh variant candidates and independent bank. Extend observation/skill/misconception coverage only for already supported operations with a discriminating choice, reviewed feedback and actual compatible fresh practice and independent assessment opportunities. Prioritise existing loop condition/update, accumulation, array read/write/index, recursive call/return and pointer/reference concepts where evidence supports them; do not invent a conditional-logic skill/trial merely because the trace supports if/else. Treat ambiguous or unsupported decisions as generic/unassessed; never diagnose from parsed code alone. Every new mapping must have positive and counterexample fixtures, wrong/correct/assisted/ambiguous evidence tests, candidate relevance and held-out freshness tests. If no reviewed mapping or eligible items, leave it unassessed and document why. No required arbitrary count of new skills.

### 32.6 Research and implementation guidance

Reuse current React/Phaser and CSS; no new runtime dependency. Reference patterns, not copied visual identity, assets or code:
- [OATutor](https://github.com/CAHLR/OATutor) — skill-linked evidence, separation of learner diagnosis from selection; see existing §23 and reference notes.
- [Exercism website](https://github.com/exercism/website) — concept-linked learning journeys and progress; use as inspiration for compact quest history and relevant next steps.
- [OpenDSA JSAV exercises](https://opendsa.readthedocs.io/en/latest/JSAVExercise.html) — semantic commits and gradeable model states.
- [GOV.UK Design System error message](https://design-system.service.gov.uk/components/error-message/), [task list](https://design-system.service.gov.uk/components/task-list/), [source](https://github.com/alphagov/govuk-frontend) — plain-language actionable errors, clear task status and next actions.
- [PRIMM](https://computingeducationresearch.org/projects/primm/) — predict/investigate program behaviour; keep discovery, practice and independent assessment distinct.
References justify design patterns, not demonstrated MindTrace impact. Verify exact upstream pages and licensing before any actual reuse. Retain existing art/typography/palette, WCAG-oriented focus, keyboard/touch, contrast and reduced motion. No fake sample history displayed as actual user data.

### 32.7 Acceptance, learner evidence and release

| Gate | Required verification |
|---|---|
| E91 — Creator UX | Purpose-first editor, one primary action, accessible upload/clear/cancel, exact vs V2 distinction, useful empty/history/error states, no draft loss, keyboard and responsive 1440×900, 375×812, 320×640 and landscape layout; preserve existing V3/V2 routes. |
| E92 — Example adventures | Three reviewed exact fixtures covering mixed loops/arrays/conditions, recursion and memory; trusted native C++17 checkpoint/final verification, same worker and real game route, one-click launch, view/edit code, cancellation/failure and no hidden demo bypass. Validate appropriate practice/assessment eligibility, reserved signatures and actual latency. |
| E93 — Journal | Accessible top-level views, old deep links and four world tabs intact, exact/V2 history, correct stage and skill states for complete/incomplete/assisted/unavailable/no-assessment/legacy/orphaned cases; correct report links, deletion/retention/clear, no duplicate credit or persisted source. |
| E94 — Evidence-to-action | Distinct actual errors in same source lead to distinct relevant explanations/practice; generic, confirmed, assisted, no-gap and unavailable cases accurate; actual linked assessment/report stages and source-free history, old scoring unchanged. No fabricated specific diagnosis. |
| E95 — Rejection feedback (P1) | Specific accurate first blocker and line for representative unsupported, invalid and resource-limit cases; no unsafe acceptance, no automatic rewrites, clear valid V2/example recovery and no-match case; maintain §31 safety tests. |
| E96 — Diagnostic coverage (P1) | Audit mapping coverage; each new mapped skill/tag has reviewed semantic distractors, ambiguity and assistance handling, relevant fresh practice and independent held-out item. Record added/rejected mappings and limits. No unsupported credit. |
| E97 — Release and formative evaluation | Record actual targeted commands/results, screenshots, example timings, coverage and limitations. Conduct five consented formative usability sessions if feasible: can a learner start an example/import, understand exact vs concept practice, finish discovery, explain why practice was chosen, find the linked result in Journal without help? Record attempts/completions, time, assistance, failures, device and observed confusion; report actual N, no fabricated findings. This is not §16 learning-gain evidence. Continue the independent §16 pilot in parallel, preserve stable release and report pending evidence honestly. Full CI before deployment. |

Implement P0 as one coherent milestone, then P1 only within the above gates. No routine approval pauses; if a verified blocker threatens correctness/release, retain last stable feature subset and report limitations. Strict §28.8: relevant targeted unit/native and Playwright cases only locally; DO NOT run full local E2E/Playwright; full unit suite once if shared changes justify; lint/build at coherent checkpoints; rerun affected failures only, no weakening/skipping. Full CI required before deployment, preserve E01–E90/A01–A05. Update BUILD.md, DESIGN.md, README, docs/PERSONAL_QUESTS.md, docs/LEARNING_REFERENCES.md and docs/EVALUATION.md with actual results. Update asset/licence notices only for actual additions. No automatic push/merge/deploy by implementation agents without user instruction. After V3.1 freeze features; learner testing, real device verification, pitch and submission take precedence.

## 33. Current Mission banner — approved P0 usability refinement

**Status (17 December 2026): P0 implemented locally.** Targeted verification is recorded in [docs/EVALUATION.md](docs/EVALUATION.md#current-mission-banner). P1 is deferred pending learner feedback. This is the narrow exception to §32 feature freeze, responding to recurring formative feedback that the current instruction is helpful but easily overlooked. Do not interpret this as a new quest system, change to curriculum or proof of learning gains. Preserve §28.8 verification limits, the shipped §32 functionality, existing art, inputs, semantic traces, grading, independent assessment, persistence, privacy, audio and S$0 runtime. No new dependency, assets, network request, tutorial modal or application-wide redesign.

### 33.1 Source-inspected baseline and intended outcome

`src/pages/Play.tsx` and `src/pages/CustomQuest.tsx` each render a labelled `.objective` section immediately after LearningProgress, with the existing 32 px mark sprite, current instruction and step progress; curated play also includes orientation description and challenge count, and exact-source play includes a transient source excerpt. `src/styles/global.css` currently styles this as a lightly bordered world-coloured panel with a 1rem heading. Learner feedback identifies visual salience, not the instructional content, as the problem. The player should immediately recognise the action they need to take without being told which answer is correct.

### 33.2 P0 — one prominent mission banner

- Reuse the existing location between stage progress and game layout. Use one presentation component or shared markup/styles across all four curated worlds, exact Personal Quests discovery and the linked authored practice/V2 flow. The displayed task remains the canonical current prompt (including unscored orientation and Continue steps), not a second instruction or an invented summary.
- Replace the subdued bar with the compact RPG-style mission banner specified in [DESIGN.md](DESIGN.md#current-mission-banner). Preserve the existing character sprite, introduce a small **Current Mission** label, set the current instruction as the strongest gameplay text (20–24 px desktop target; 18–20 px narrow), and use a muted warm surface and shared gold outline/accent. Keep actual step/challenge progress visually secondary, with a readable orientation description or source excerpt where already present. Example: “Choose the new value for the accumulator chest.” Do not display example numbers as live progress.
- Keep all mission text visible, naturally wrapping, and accessible in narrow widths. When the player reads the map, code or actions, the objective must be easy to return to; preserve document order and use the existing Help mechanism. A compact sticky treatment is acceptable only if it never overlays game controls, code, feedback or modals, including short landscape; favour the simpler in-flow banner when space is constrained. Never add forced scrolling, another popup, layout jumps or duplicated instructions.
- Provide a restrained single gold-outline emphasis/fade on entry into each actual new mission (including orientation and new challenge), approximately 400–600 ms, then return to the static gold-accented state. No flashing, repeated pulsing, sound cue or motion on ordinary rerenders, resize, movement, rejected action, retry, pause or Help. Key the transition to existing session/room and step identity, not just the text, and cancel any pending effects on exit. Honour the existing reduced-motion setting and `prefers-reduced-motion`; keep the static visual design without animation.
- Preserve existing semantic labelled region IDs/accessible names or intentionally update related tests. Make the changing instruction available to assistive technology via one polite, atomic live announcement that does not repeatedly announce the initial heading, source excerpt, progress or routine movement. Do not steal keyboard focus; preserve keyboard capture, input/touch controls, modal and retry focus restoration.
- Keep the map, actual code line, live state and all candidate answer props/buttons unchanged in relative emphasis. No selected correct option, correct-answer highlighting, predictive value, auto-navigation or extra hints before a learner commits. No scoring changes. The independent assessment remains unchanged.

### 33.3 P1 — optional inactivity reminder

Only after P0 passes and a formative observation warrants it, consider a single subtle re-emphasis of the existing banner after approximately 20 seconds without progress or intentional activity during active gameplay. Suppress while reading feedback, Help/guide, paused, in a modal, in a background tab, after completion or when reduced motion is requested; cancel on input, step change and route exit. At most one reminder per mission, no new text/overlay/hint/answer or sound, no interruption and no change to assistance or measurements. Omit if it distracts from deliberate code reasoning or threatens schedule; P0 does not depend on P1. The timing is a proposed design default, not an empirically validated threshold.

### 33.4 Research and implementation

[Game Accessibility Guidelines: current objectives](https://gameaccessibilityguidelines.com/indicate-allow-reminder-of-current-objectives-during-gameplay/) and [Xbox Accessibility Guideline 109](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/109) support easily accessible goals and progress. [Schneider et al. (2018)](https://doi.org/10.1016/j.edurev.2017.11.001) motivates educational attention cues; [NN/g visual design principles](https://www.nngroup.com/articles/principles-visual-design/) motivate size and contrast. Use the focus pattern from MIT-licensed [Driver.js](https://github.com/kamranahmedse/driver.js), not its overlay or runtime; [Phaser Tweens](https://phaser.io/oss/docs/phaser/concepts/tweens) is a reference for bounded transitions, but the objective is DOM UI and CSS is sufficient. [W3C C39](https://www.w3.org/WAI/WCAG22/Techniques/css/C39) supports reducing optional motion. See [LEARNING_REFERENCES.md](docs/LEARNING_REFERENCES.md#current-mission-banner). These references motivate original design decisions, not validated MindTrace learning or judging outcomes.

### 33.5 Acceptance and release

| Gate | Required verification |
|---|---|
| E98 — Mission clarity and consistency | Inspect desktop 1440×900, phone 375×812 and 320×640, and landscape 812×375 for all four world themes and representative exact-source/linked-practice paths. Label, canonical prompt, sprite and real progress visible; long prompts and source excerpts wrap, no clipping, overlap or horizontal overflow; text contrast at least 4.5:1; readable controls, map and trace; assessment unchanged. Capture representative before/after and responsive screenshots. |
| E99 — Correctness and interaction | New mission emphasis occurs once per actual step/room including identical prompt text on successive steps; no replay for movement, rerender, wrong answer, retry, pause or modal. Reduced motion disables animation; polite update only on mission change, no keyboard/focus regressions or distracting animation/audio. Correct/wrong/assisted semantics, equal answer emphasis and evidence unchanged across curated and exact flows. If P1 is implemented, test timer cancellation and suppression/once-only behavior. |
| E100 — Formative test and release | Recruit five new consenting learners if feasible, start a representative room without prompting where to look, and ask “What should you do now?” Measure time from first unobstructed mission view to correctly identifying the intended action (not the correct answer); proposed target ≥4/5 within 3 seconds without help. Record actual N, devices, timings, assistance and confusion, including mobile. A missed target calls for UX refinement, not invented success; this is descriptive formative evidence, not a controlled study or learning-gain measure. Report missing tests/participants honestly. |

Implement P0 first; use focused existing Play/CustomQuest/onboarding browser cases plus narrowly scoped new regression cases, lint and build, following §28.8 (no full local E2E; CI full regression before deployment). Record actual test commands/results, screenshot links, accessibility checks and formative findings in docs/EVALUATION.md. Do not mark gates passed based on the design. No automatic push/merge/deploy of implementation changes without user instruction. Resume the feature freeze and prioritise learners, physical devices, pitch and submission after this refinement.
