# Milestone 2 verification

The current milestone covers the full two-challenge workflow in Loopwood Forest and Recursive Depths. Physical navigation, semantic tracing, diagnostic evidence, adaptive selection and transfer grading are tested separately. These are technical checks. A learner pilot has yet to take place.

Node 22.24.0 passed lint, strict TypeScript checking, 52 unit and integration tests, and the production build. The production preview passed all 11 browser cases in Microsoft Edge and returned HTTP 200 at the local play URL.

## Acceptance coverage

| Gate | Verification |
| --- | --- |
| E03–E09 | Browser playthroughs walk and interact with Phaser objects, reject distant clicks, preserve state on wrong decisions, explain inclusive equality, distinguish a skipped caller from an ignored child return, and verify retries in the same trace. |
| E11–E14 / E18 | Production-preview tests finish both worlds, answer three held-out questions, verify delayed feedback, reload a saved report, export its evidence JSON, and clear storage with confirmation. Existing browser tests cover keyboard input, pause, restart and leave confirmation. |
| E19 | Clean runs in both worlds receive one fresh parallel trace of equivalent difficulty. The practice checkpoint waits for the learner to choose assessment or replay. |
| E20 | Loop boundaries and accumulation receive different loop parameters. Base-case and return-expression practice use different recursion inputs and target predicates. Actual selection reasons and targets are checked in the saved reports. |
| E21 | Tests distinguish specific, ambiguous and refuted evidence, preserve uncertainty on a skipped confirmation, and exclude hinted or guided decisions from independent success. |
| E22 | One failed or hinted target opportunity blocks repair credit. The learner can correct the step and proceed to transfer with the gap still visible. |
| E23 | An integration test forces signature exhaustion, verifies a single unavailable-practice event and checks that duplicate completion cannot create another variant. |

The generator sweep checks 200 seeds in each of 14 configurations. It validates semantic identity, assessment exclusion, deterministic replay, discriminating opportunities and reachable props. Independent arithmetic tests check all 12 authored assessment keys across the two worlds.

## Review and limitations

- Microsoft Edge was used for desktop and 375 px screenshots. Review covered the [practice handoff](screenshots/practice-loop-boundaries.png), [held-out questions](screenshots/transfer-narrow.png), and [evidence report](screenshots/report-loops.png). It led to a clearer entry completion label, a more distinct disabled submit state, a fix to the automatic route transition, and more reliable movement when tapping rapidly.
- An incomplete transfer attempt shows how many questions were submitted. It withholds correctness totals and review until all three answers are submitted, following the revised milestone’s feedback rule.
- The recursion practice pool is small because the milestone holds base and combine structure constant. Prior traces are avoided when possible. A previously seen trace can count as practice and cannot certify a fresh repair. Previously seen assessment forms show a practice score without certifying new transfer.
- The production build retains Vite’s existing size warning for the lazy Phaser bundle. Public deployment, Firefox verification, performance profiling and learner evaluation were outside this local verification.

The proposed pilot in [BUILD.md §16](../BUILD.md#16-evaluation-plan-for-constructed) can compare alternate forms and study whether learners find the feedback clear. The software tests provide no estimate of learning gain or retention. See [implementation references](LEARNING_REFERENCES.md) for the design rationale.

## Manual playtest follow-up

The repair follow-up added a browser check that the retry button stays visible at 1280×720.

- Diagnostic grading previously affected the misconception hypothesis without supplying a verdict to the repair panel. The panel now states the verdict, explains wrong reasoning, and previews the correct operation while the current step remains paused. The tests cover both verdicts in both worlds and a wrong response that supports no specific hypothesis.
- The correction and retry appear beside the current room. [Loopwood repair](screenshots/repair-loops.png) · [Recursive Depths repair](screenshots/repair-recursion.png)

## Learning report refinement

The report gives each concept one status and summarises what this session verified. A perfect fresh assessment can coexist with a visible, unresolved gameplay difficulty for a specific operation. A past mistake that was independently corrected appears as history. Assistance alone and repeated assessment questions supply no new independent credit. The exported report retains the detailed evidence and events.

Lint, TypeScript checking, 61 unit and integration tests, the production build, and 13 Edge browser cases passed. Playthroughs cover a clean run, a perfect score following assistance, a missed assessment question, a repeated question pool, and verified repairs in both worlds. The 375 px check includes opening the answer review by keyboard. [Perfect score with an unresolved difficulty](screenshots/report-with-assistance-loops.png) · [Mixed Recursion results at 375 px](screenshots/report-mixed-narrow.png)

## Learning checkpoints and replay

Lint, TypeScript checking, 65 unit and integration tests, the production build, and 15 Edge browser cases passed. In each world, a browser playthrough completed three two-challenge cycles, exported the two linked practice records after reload, and verified six distinct gameplay signatures outside the assessment bank. The tests also verified that a different mistake in the next entry changes the practice target, that assisted practice leaves assessment available, and that neither optional replay selects an assessment form. Desktop and 375 px reviews checked heading focus, the progress indicator and action placement. [Discovery checkpoint](screenshots/practice-loop-boundaries.png) · [Practice checkpoint at 375 px](screenshots/practice-checkpoint-narrow.png)

## Adaptive Engine V2

Lint, strict TypeScript checking, 74 unit and integration tests, the production build, and 17 Edge browser cases passed. The generator sweep uses 200 seeds for each of 14 loop and recursion configurations. A separate test traces all 24 product C++ question snippets independently of the game engine and checks frozen question selection and answer order over 200 seeds per world. The fixed A/B fixtures retain their independent key checks.

| Gate | Local verification |
| --- | --- |
| E25–E27 | Linked cycles preserve unresolved evidence and separate gameplay scores. Tests cover missing opportunities, reopened gaps, repeated traces, hints, and a single Challenge 2 independently clearing two gaps in either world. |
| E28 | Generated traces require a real discriminating choice, accessible option locations and a signature outside the reserved assessment bank. Tests compare different targets, exercise bounded exhaustion and verify the planner records rejected targets. |
| E29–E30 | Assessment tests cover the actual practice focus, other unresolved skills, counter updates and child arguments, clean diversity, shuffled choices, mixed freshness and unavailable banks. Browser cases leave after the first question and verify that only that displayed signature is recorded. |
| E31–E32 | Reports distinguish gameplay repair from a specific difficulty cleared by a new assessment question. Both optional replay flows preserve separate records after reload and select assessment only on request. Clean and assisted paths remain playable. |

V2 writes schema and content version 2 reports under the existing local storage key. Version 1 reports and pilot assessment forms remain readable. Exports include linked cycles and a derived evidence summary with skill and misconception states, supporting IDs, distinct error contexts, verification, assistance and exposures. A standalone new session starts a new evidence chain. Practice and assessment content are finite. Repeats in an assessment are labelled and provide no new independent evidence. The three-question assessment samples skills, and the tests provide no estimate of retention or learning gains. Browser verification used Edge at 1280 × 720 and 375 px. The production build retained its existing Phaser bundle-size warning.

[Loopwood discovery at 1280 px](screenshots/v2-discovery-loopwood.png) · [Two independently verified Recursion difficulties at 375 px](screenshots/v2-practice-recursion-narrow.png)

## Concept Trial System

Lint, strict TypeScript checking, 95 unit and integration tests, the production build and 21 Edge browser cases passed. The existing generator sweep covers 14 configurations at 200 seeds each. The new sweep checks seven misconception configurations at 200 seeds each, including both directions of Advanced For and the distinct condition and update timings in While and Do-While.

| Gate | Local verification |
| --- | --- |
| E33–E35 | The registry dispatches all five curated trials, rejects mismatched requests and keeps the legacy world links usable. Browser checks covered keyboard and narrow selection, report reload, distinct replay records and trial-scoped concepts. A migration test verifies old reports keep their original policy and results and receive the correct default trial ID. |
| E36–E38 | Six trusted C++ fixtures compiled and ran with MSVC. The cases cover positive and descending non-unit steps, a while loop with zero iterations, a do-while loop whose first body runs despite an initially false condition, and normal while and do-while traces. TypeScript tests also verify the active source lines, distinct choices and map reachability. |
| E39 | Browser playthroughs exercised discovery, an explicit wrong decision and reasoning repair, targeted practice, independent verification, optional fresh replay, assessment and reload for all three new trials. Existing Loops and Recursion V2 browser cases passed. Unit tests cover hints and exhaustion, including assessment access after practice exhausts all fresh traces in each registered trial. |
| E40 | The independent key test checked every one of the 54 new items. A separate MSVC run checked the emitted snippets and their keys using instrumented counters, condition checks and statement order. The registry reserves product and pilot signatures together. Advanced For assessment stays within the starting direction, and earlier tests continue to check assessment freshness and early-feedback restrictions. |

I reviewed the final keyboard and pointer layout at 1280 px and 375 px and inspected the actual game canvas, active C++ lines and controls. The scripted Edge playthroughs for each new trial, including one replay, took 2.3–2.9 seconds. Learner completion times and educational outcomes require a pilot. The build retained the existing Phaser bundle-size warning. [Trial picker at 1280 px](screenshots/trial-picker.png) · [Do-While practice at 375 px](screenshots/do-while-trial-narrow.png)

## Recursive Depths expansion

The recursion engine previously identified a frame by its argument and had one child result. The shared invocation trace now tracks each call by variant and entry order, keeps its original arguments, and resumes its recorded caller at the correct statement and result slot. Advanced Linear, Tail and Branching Recursion share the dungeon, movement controls and Adaptive Engine V2 flow.

Lint, strict TypeScript checking, 116 automated tests and the production build passed on Node 22.24.0. The test count includes the native C++17 recursion suite. The six existing native loop fixtures also passed in a separate MSVC run. All 24 Microsoft Edge browser cases passed against the production preview. The build retained Vite’s existing large Phaser bundle warning.

| Gate | Local verification |
| --- | --- |
| E46 | Existing Basic Recursion and all four loop trials passed their engine, adaptive, routing and report regressions. The frame tests verify deterministic invocation IDs, correct parent links and preservation of earlier snapshots. |
| E47 | The C++ fixture suite covers `f(4) = 24`, `f(1) = 1`, `f(0) = 1`, the alternate base value yielding `f(3) = 12`, and both supported operations with the `n == 0` form. Tests verify the zero-boundary and multiplication diagnoses and their fresh practice. |
| E48 | C++ traces confirm `f(3, 0) = 6`, `f(3, 2) = 8` and `f(0, 7) = 7`. Tests compare both invocation arguments, the retained caller values and the unchanged result on return. The stack represents source-level calls. |
| E49 | Canonical `fib(3)` and `fib(4)` return 2 and 3 with five and nine distinct invocations. The comparison checks exact call and return order, separates repeated inputs, and verifies the runtime values stored in `a` and `b`. |
| E50 | Each of the ten new misconception tags has a distinct wrong action, a contextual reasoning check, corrective feedback and a fresh verification case. Tests cover refuted and ambiguous responses, assistance, and exhausted practice. |
| E51 | Edge playthroughs cover wrong decisions and reasoning, retry, fresh targeted practice, optional replay, three held-out questions, report reload and linked runs for all three trials. Integration tests check same-trial evidence and withhold fresh credit for exposed assessment signatures. |
| E52 | MSVC compiled the emitted C++17 snippets. It independently checked 15 invocation traces and all 33 new held-out item keys. Vitest sweeps 200 seeds per new trial, rotating their target tags and checking reachable choices, budgets and signature exclusions. |
| E53 | Browser captures show the unchanged dungeon, active source, pending destinations and saved results. Keyboard checks enter a trial, activate the sign and resume the same step after repair. The desktop action panel now sits alongside the source and stack. |
| E54 | The final checks and implementation references are recorded here and in the [Recursive Depths design references](LEARNING_REFERENCES.md#recursive-depths). |

The desktop and 375 px screenshots were inspected after the layout update. The final desktop case checks that an action button is visible with both saved branch results on screen. [Branching return at 1280 px](screenshots/recursive-depths-branching.png) · [Pending child at 375 px](screenshots/recursive-depths-branching-375.png) · [Tail recursion correction at 375 px](screenshots/recursive-depths-tail-repair-375.png)

The native test is enabled by setting `MINDTRACE_CXX` to a C++17 compiler before running `tests/recursionNative.test.ts`. On Windows, set it to `cl.exe` from a Visual Studio developer shell. Fresh gameplay and assessment pools are finite, and each assessment has three questions. Local verification used Microsoft Edge. The learner pilot, other browsers and public deployment remain outside these results.

## Beginner-friendly feedback

The feedback registry uses the current trace and the existing skills and misconception rules. Gameplay corrections show the choice, the rule and the resulting values. The discovery checkpoint explains the practice selection using the planner’s recorded evidence and availability. The practice checkpoint separates independent checks, mistakes, help, familiar examples and skills the challenge did not test. The final report keeps the existing concept statuses and separates assessment answers from gameplay history.

Lint, strict TypeScript and the production build passed on Node 22.24.0. All 129 automated tests passed, including the existing native C++ trace and assessment regression. All 24 Microsoft Edge browser cases passed against the production preview. The build retained Vite’s existing Phaser bundle-size warning.

| Gate | Verification |
| --- | --- |
| E55 | Tests cover wrong actions from all eight trial entries, all registered concepts and misconception labels, actual C++ source lines, and concrete loop and recursion values. They distinguish ambiguous choices, supported and refuted reasoning, and incorrect reasoning that supports no specific explanation. |
| E56 | Session tests cover one wrong choice, repeated errors in different steps, help-only practice, clean runs, similar eligible priorities, an unavailable higher-ranked target, earlier evidence and exhausted generation. The discovery examples come from the current run’s recorded choice and trace. Earlier evidence is identified by its origin. |
| E57 | Tests distinguish fresh unassisted practice, missed or assisted steps, familiar traces and untested gaps. The report still shows an open gameplay difficulty when the learner answers a fresh assessment question correctly and that question does not test the specific difficulty. Assessment answers and explanations stay hidden until submission is complete. |
| E58 | Edge playthroughs cover wrong choices and reasoning, pauses, keyboard retry, both checkpoints, independent questions and report review in all eight trials. The desktop and 375 px screenshots informed two small changes to remove repeated focus text and bring mobile feedback into view. The final mobile case asserts that the retry button is fully visible. |
| E59 | The [pilot protocol](../BUILD.md#162-small-pilot-protocol) now asks participants to explain a correction and their earlier choice, then answer a fresh tracing item without help. Record actual explanations and answers separately from the paired pre/post scores. The learner pilot is pending. |

Readability and technical checks were local to Microsoft Edge. Historical examples stay at the concept level when the original decision cannot be reliably reconstructed. The existing assessment and practice pools are finite. The observations from automated runs do not measure learner comprehension, gains or retention. [Feedback design references](LEARNING_REFERENCES.md#beginner-friendly-feedback)

[Correction at 375 px](screenshots/feedback-repair-375.png) · [Discovery at 375 px](screenshots/feedback-discovery-375.png) · [Practice at 375 px](screenshots/feedback-practice-375.png) · [Desktop answer review](screenshots/feedback-report-desktop.png)

## Adventurer’s Journal

E42 uses the latest saved report for each registered trial and follows only its linked same-trial runs. The journal uses the existing report statuses and Feedback Registry concept names and practice rules. It lists concepts with unresolved difficulties first and retains separate labels for incomplete and unassessed work. A missing predecessor is identified as unavailable history.

The compact Journal checks cover counts for each visible status, one insufficient-evidence explanation, visible unresolved difficulties and practice advice, and keyboard access to supporting evidence. The report round trip also checks that definitions and per-concept explanations remain available there. Lint, the production build and all five targeted Edge tests passed. Desktop (1280 px) and mobile (375 px) screenshots were inspected. The existing pull request workflow handles the full regression suite.

Lint, strict TypeScript, the production build and all **129 automated tests** passed on Node 22.24.0, including the native C++ regression. All **29 Microsoft Edge tests** passed against the production preview, including five E42 cases. The build retained the existing Phaser bundle-size warning.

- The keyboard walkthrough used the world tabs and selected all eight registered trials. It launched Branching Recursion from the journal at 375 px and verified the bundled font, both original world images, focus and page width.
- The saved-record fixtures covered a completed legacy assessment, a newer unfinished session, duplicate runs, linked versus unrelated history, and shared skills across trials. A report link opened the same evidence as the selected journal entry. Reading either view left saved records intact, and clearing progress from another tab updated the journal and survived reload.
- Separate cases checked help-only work, repeated assessment answers, incomplete assessment submissions, an evicted predecessor, a corrupt record alongside valid records, and browser storage that throws on read.
- I inspected the selected trial and field notes at 1280 px and 375 px, including the empty state. The first browser run identified a test selector that matched two similar trial names. The final run used exact trial names. [Loopwood on desktop](screenshots/journal-loopwood-desktop.png) · [Recursive Depths at 375 px](screenshots/journal-depths-375.png) · [Empty progress at 375 px](screenshots/journal-empty-375.png)

The journal and its report links read browser-local records. Future Personal Quests can link to the existing trial and run identifiers when that feature is approved. Browser verification was local to Edge. The learner pilot and screen-reader checks remain pending. [Journal design references](LEARNING_REFERENCES.md#adventurers-journal)

## Menu, journal and report navigation

My Learning opens the journal from the main menu. Both world cards still go directly to their trial lists. The journal groups the existing concept statuses, shows challenge completion and assessment status separately, and opens the saved report for the selected trial. From a journal-opened report, both My Learning links restore the selected world and trial and focus View session report. The assessment state stays visible while gameplay details, answer review and progress tools open on demand. [W3C clear content](https://www.w3.org/WAI/WCAG2/supplemental/objectives/o3-clear-content/) · [Xbox text display](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101) · [Xbox navigation](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112) · [Xbox focus handling](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/113)

Lint, strict TypeScript, the production build and all **130 automated tests** passed, including the native C++ regression. All **29 Microsoft Edge browser tests** passed against the production preview. Browser checks covered both world links, keyboard navigation across all eight trials, return links and browser Back after visiting a journal report, selection and focus restoration after reload, Play again, and cross-tab progress clearing. Report checks distinguished unstarted, incomplete and completed assessments and verified that gameplay and answer details open on demand.

I inspected the menu, journal and report screenshots at desktop and 375 px widths. The mobile review led to shorter concept entries and larger report summary text. Browser verification used Edge and keyboard input. Screen-reader and controller testing remain pending. [Mobile menu](screenshots/navigation-menu-375.png) · [Desktop journal](screenshots/navigation-journal-desktop.png) · [Mobile journal](screenshots/navigation-journal-375.png) · [Desktop report](screenshots/navigation-report-desktop.png) · [Mobile report](screenshots/navigation-report-375.png)

## Personal Quests / Question-to-Trial v1

Personal Quests uses a dedicated browser worker, pinned Web Tree-sitter and the C++ grammar. Confirmed AST matches allocate existing trials through the validated request boundary. The creator previews concepts, source lines and limitations, and saves the selected itinerary. The journal lists actual quest progress. Each stage retains the existing two-game cycle, optional replay and final assessment. Report links identify the stage's actual run. Source text and filenames stay out of saved quest metadata and exports.

Root-base and /MindTrace/ production previews loaded the worker and both WASM assets successfully in Edge. The initial worker build required ES module output. Original source indices were checked against UTF-8 byte offsets with Unicode and CRLF. A standalone-statement parse check accepted for, while and do-while snippets directly without a synthetic wrapper.

The labelled allocation fixtures cover all eight trials and mixed while/recursion. Negative cases cover ordinary calls, overloads, mutual calls, conditional and unsequenced recursion, nested function scopes, comment/string decoys, descending unit steps and range-for. Repeated constructs retain separate source spans. This bounded fixture accuracy does not establish recognition accuracy on general student submissions.

The browser journey checks confirmed/deselected allocation, .cpp input, source privacy, malformed/oversize/deep/node-heavy/binary/invalid-UTF-8 input, missing WASM recovery, cancellation, one-world launch, a completed forest/dungeon quest, optional same-stage replay, both assessments, report reloads, stage-specific reports, deletion and storage failures. Additional saved-state checks cover incomplete and unavailable assessments, evicted history, browser Back and clear-progress behavior. Desktop and 375 px screenshots were inspected. The review led to shorter editor height, explicit world labels, readable section headings and original room artwork in stage details.

Limitations include conservative matching of simple free functions, bounded metadata and report retention, finite authored content/assessment pools, and restart-based recovery for unfinished stages. Syntax observations do not establish termination or original outputs. Local verification uses Microsoft Edge and keyboard input. Screen-reader/controller testing and learner evaluation remain pending. Vite reports upstream loader eval warnings and the existing large Phaser chunk warning. Submitted source is passed only to the syntax parser.

[Parser provenance and reference usage](LEARNING_REFERENCES.md#personal-quests-parser-references) · [Storage and integration notes](PERSONAL_QUESTS.md)

Lint, strict TypeScript and the production build passed under Node 22.24.0. All **155 unit/integration tests** passed, including native C++ verification. All **36 Microsoft Edge browser cases** passed against the production preview. All 19 labelled allocation fixtures matched their expected complete trial sets, with zero incorrect allocations on that fixture set. This includes nine positive/mixed cases and ten negative cases. The remaining parser/storage tests check spans, repeated occurrences, request rejection and saved-data behavior.

[Desktop preview](screenshots/quest-preview-desktop.png) · [375 px preview](screenshots/quest-preview-375.png) · [375 px quest detail](screenshots/quest-detail-375.png)

A final direct Edge check verified the 2-second deadline using stalled WASM requests. Another confirmed 130 repeated while-loop spans in a valid 1,690-byte snippet. The required mixed example now shows an AST-supported explanation that its recursive return depends on the loop-calculated value. The final matcher refinement passed all 25 parser/storage tests and a production-browser check of both allocations, the dependency message and source privacy.

## Gameplay keyboard and focus

Movement previously depended on the game frame receiving focus. The shared room now listens for keyboard input during active play, and Phaser advances held directions once per tile. Releasing a key clears that direction before another step can start. The room restores focus when ready and after restart, retry or dialog dismissal. Tab navigation and native button activation stay available.

Quest navigation now carries the quest and stage IDs directly from gameplay through assessment and the report. The two-world regression checks those URLs and reloads each report before proceeding, so the next room opens with its original quest context and active keyboard controls.

Browser coverage starts both curated worlds and both stages of a two-world quest with the keyboard. It checks movement after clicking an action, recovery after help, pause, repair and replay, and keyboard entry after the discovery checkpoint. The tests also exercise blocked dialog, feedback, checkpoint and assessment states, native Space and Enter activation, continuous movement, fast release and no gameplay scrolling at 375 px. The window-blur and tab-visibility paths use dispatched DOM events because headless Edge did not emit those events when switching Playwright tabs.

Lint, strict TypeScript and the production build passed under Node 22.24.0. All **155 unit and integration tests**, including the native C++ fixtures, and all **39 Microsoft Edge Playwright cases** passed against the production build. The build still emits the existing Tree-sitter loader and Phaser bundle-size warnings.

## Learning-Aware Audio

MindTrace uses one Howler.js manager and keeps Phaser audio disabled. Music defaults on when there is no saved preference. The app attempts playback on page load and retries on the first click or keypress when autoplay is blocked. Sound effects default off and pick up any existing legacy sound preference. The main menu and room share the same controls and preferences.

Lint, strict TypeScript and the production build passed on Node 22.24.0. All **159 unit and integration tests**, including native C++ verification, and all **42 Playwright cases** passed in Microsoft Edge. Playback and audio asset paths passed separate smoke checks at `/` and `/MindTrace/`. The production build retained its existing Tree-sitter and Phaser warnings.

| Gate | Verification |
| --- | --- |
| A01 | All three requested CC0 tracks and five Kenney cues decoded successfully. True peaks ranged from −11.8 to −5.3 dBFS. The absolute decoded sample change across each music wrap was at most 0.0062 relative to full scale. The eight files total 5,185,441 bytes and are loaded on demand. Edge fetched them from both production base paths. Human audition for vocals, perceived loudness, transients and loop seams remains pending. |
| A02 | Policy tests cover menu gain 0.30, both world gains 0.15, independent scaling, steady gameplay, the 400 ms feedback fade, quiet pauses and checkpoints, immediate assessment mute and single completion cues. Browser Web Audio probes checked gain changes and route transitions. |
| A03 | Edge started menu music at gain 0.30 on load with autoplay allowed and after the first click with autoplay restricted. Browser checks cover separate controls, preferences after reload, legacy migration, missing assets, focus changes and keyboard recovery. A development build with React StrictMode and the two production bases passed playback smoke checks during rapid navigation. I inspected the settings panel at 1280 px and 375 px. The window blur and hidden-tab paths use dispatched browser events. |
| A04 | Browser playthroughs covered both worlds, diagnosis and retry, quest replay, assessments, report reload and journal history. The two-world quest checks silence while answering, followed by one trial cue and one quest cue on the final stage. |
| A05 | The main pilot protocol specifies both channels off and records the audio condition. There are no audio study participants or outcomes. Learning, concentration and distraction effects remain unvalidated. |

[Asset provenance](ASSET_MANIFEST.md#learning-aware-audio) · [Studies and library references](LEARNING_REFERENCES.md#learning-aware-audio)

## First-time Adventurer’s Guide and readable reports

Implemented on branch `feat/p0-guide-and-report-clarity` (not merged, pushed or deployed). No runtime dependencies were added. The learning engine, status derivation, scoring, assessment freshness, raw events and stored report schema are unchanged. `mindtrace:v1` gains one additive boolean, `tutorialSeen`.

Actual results on Node 22, Microsoft Edge/Chromium Playwright, 14 December 2026:

- `npm run lint`, `npm run typecheck` and `npm run build` passed. The build keeps the existing Phaser chunk-size warning.
- `npm test`: the full suite ran once, after the report change but before the tests were rewritten. 155 tests passed and 1 existing test was skipped. The 5 failures were the old report-wording assertions, which were then deliberately rewritten. The changed files, `learningReport` and `progress`, now pass (35 tests). They include 16 new per-trial report cases and 4 guide-preference cases. The other unit files were not rerun after that point.
- `npm run test:e2e`: one full run of 58 cases passed 56. Two failed. The A01 audio test conflicted with the shared guide handler; that is now fixed, and A01 passed 3/3 on rerun. The other was the timing-based “room shortcuts” path test, which passed 3/3 when rerun alone. After the final edits, only the changed cases were rerun: 12 onboarding cases, 12 changed adaptive/journal/mobile-audio/worlds cases and A01. All passed. The suite was not run in full again after the last edits.

| Gate | Verification |
| --- | --- |
| E60 | `e2e/onboarding.e2e.ts` enters a fresh browser through the menu, a direct room route and a Personal Quest stage. Each shows one guide over the mounted Phaser room, still at the unscored sign with no orientation event. Begin Adventure and Escape both persist dismissal. Restart, reload, switching worlds and another trial do not repeat it. Help reopens it. Clear local progress brings it back. Unit and browser tests cover legacy saves, a malformed flag (`"yes"`), blocked storage (in-memory dismissal for the app lifetime, play continues), another tab’s newer report surviving the dismissal write, and preservation of reports, quests, audio preferences and exposure history. |
| E61 | With the guide open, held and pressed movement/interaction keys, real pointer clicks on the room, movement arrows, Read the sign, Help and Pause, and script-dispatched clicks on the arrow and action buttons leave the room unmoved and orienting. Only one dialog exists. Tab stays in the guide or browser chrome. Enter and Space activate Begin Adventure; focus returns to the room; a key held across dismissal does not queue movement. A room-art failure still lets the learner dismiss and use the action buttons. Help keeps the hint action only when it was already eligible, and Escape from Help leaves the step unchanged. Audio is quiet while the guide is open and the world track starts after dismissal (Edge desktop, and the WebKit iPhone 13 and Chromium Pixel 7 emulation in `audio-mobile.e2e.ts`). Layout checks at 1280×720, 375×812, 320×568, 812×375 and 568×320 assert no horizontal overflow, the poster inside the viewport, a ≥44 px Begin Adventure button in view, and the room canvas behind it. |
| E62 | `tests/learningReport.test.ts` covers all 15 skills across the eight trials: not tested, independent gameplay, help only, generic error, possible, supported and refuted specific patterns for every registered mistake tag, repair, fresh correct/wrong single and multiple questions (“1 of 2”), repeated, incomplete and unavailable assessments, earlier repair then relapse, an assessment-verified repair, a legacy report without trial ID, evicted history and a perfect score with an unresolved specific gap. Statuses match the previous derivation; the summary does not mutate the report. Every concept and mistake tag has a reviewed practice rule distinct from its concept rule. |
| E63 | Results and the Journal render the same `ConceptNote`. Open difficulties and the “What to practise” rule stay visible; earlier repairs, help and earlier mistakes are under a keyboard-operable “How we know” details element. No answers appear before assessment completion. Existing text assertions were updated to the new wording while keeping their status checks, and now also assert practice rules and expandable history. |
| E64 | Automated commands and outcomes are recorded above. The consenting-tester session (time to understand the objective, first interaction, and explaining a concept result in their own words) has **not** been run. No usability or learning data exists for this milestone. |

[Desktop guide](screenshots/guide-desktop.png) · [375 px guide](screenshots/guide-375.png) · [320 px guide](screenshots/guide-320.png) · [568×320 landscape guide](screenshots/guide-landscape-320.png) · [375 px report with a practice rule](screenshots/report-practice-375.png) · [375 px journal field notes](screenshots/journal-practice-375.png)

Limitations:

- Touch was tested only in Playwright device emulation (Chromium Pixel 7, WebKit iPhone 13). No physical phone or tablet was tested.
- The 568×320 landscape poster scrolls internally; Begin Adventure stays pinned and visible, but most content needs scrolling.
- Existing gameplay suites dismiss the guide through a shared Playwright locator handler (`e2e/fixtures.ts`). The guide itself is tested without that handler in `onboarding.e2e.ts` and in the two audio tests.
- The 20–30 second reading target is a design estimate (about 140 words), not a measurement.
- Practice rules are reviewed concept-level C++ rules. They never reconstruct a learner’s past choice.

## Four-world expansion and Personal Quests V2

Local verification on 14 December 2026 used Node 25.2.1, Playwright Chromium and Microsoft Edge, and g++ 16.2.0 in C++17 mode. GitHub Actions uses the Node version pinned in `.nvmrc`.

| Gate | Local verification |
| --- | --- |
| E65 | Registry and browser checks cover all 16 trial links, including legacy entry routes. Unit and browser tests cover migration, existing quest/report identity, assessment exposure and invalid requests. |
| E66 | Positive and negative parser fixtures cover new loop updates and recursion variants. Native checks cover the descending loop, array, memory and control-flow states. The existing native recursion fixtures passed in the same unit run. |
| E67–E68 | Trace tests check valid reads and boundary classification, traversal and swaps, alias writes, fixed reference bindings and local parameter lifetimes. They check inner reset, zero iterations and the for-loop update after continue. Every new trial has reachable controls, practice opportunities for its misconception tags and held-out assessment items. |
| E69 | Eight browser walkthroughs enter each new trial from world selection and via a confirmed quest. Each quest playthrough tests a wrong choice, contextual correction, fresh practice, three fresh assessment items, saved report reload and Journal linkage. Unit tests exercise a fresh optional replay in all eight and verify that confusing break with continue, or continue with break, produces different targeted practice traces. A four-world quest saves a completed stage and opens that stage's report. Existing two-world quest tests cover multi-stage completion and unavailable history. |
| E70 | Checked shared room controls and screenshots at desktop, 320 px and 375 px portrait, and 812×375 px landscape. The sampled new-trial layouts passed page-width checks. At 320 px the challenge counter moves below the prompt. Physical touch, assistive technology and gamepad checks remain pending. |
| E71 | The pre-labelled recognition benchmark passed locally. Full CI, a deployed-demo walkthrough and §16 learner evaluation remain pending. |

`npm run lint` and `npm run build` passed. Vite emitted the existing Web Tree-sitter loader and large-chunk warnings. The full `npm run test -- --silent=false` run with `MINDTRACE_CXX` set to g++ passed 253 of 255 tests and exposed two obsolete catalogue and assessment syntax expectations. After updating their assertions and adding replay coverage, `npm run test -- tests/trials.test.ts` passed all 40 tests. The focused `npm run test -- tests/expansion.test.ts` run passed all 12 tests after adding the distinct-practice assertion. Passing results were reused for the remaining unit files.

`npm run test:e2e -- e2e/expansion.e2e.ts e2e/journal.e2e.ts e2e/trials.e2e.ts e2e/quests.e2e.ts` passed all 27 cases. After adjusting the 320 px layout, six focused Chromium cases passed. They covered the three screenshot walkthroughs, audio policy and first-run navigation. The expansion tests save room screenshots in Playwright's `test-results` directory. The full browser regression is handled by GitHub Actions.

```sh
npm run test:e2e -- e2e/expansion.e2e.ts e2e/audio.e2e.ts e2e/onboarding.e2e.ts --grep 'Array Traversal direct|References & Parameter Passing direct|Nested Loops direct|lazy audio follows|shows the guide once per browser|Escape dismisses the guide'
```

### Recognition benchmark

[Benchmark fixture](../tests/fixtures/questBenchmark.json) contains 46 snippets with expected trial IDs and warning fragments recorded before measurement, separate from the development fixture file. The corpus includes 30 allocating snippets and 16 negatives. Positive samples span all 16 trials, with mixed supported concepts and partial coverage. Negative examples include decoys in comments and strings, overloaded subscripts, unsafe accesses, out-of-scope pointers, side-effecting bounds and unsupported loops.

| Measure | Observed |
| --- | ---: |
| Exact trial allocation set | 46/46 |
| Expected rejection | 16/16 |
| Expected warning fragment present | 22/22 |
| False allocations / missed allocations | 0 / 0 |

For every trial, both precision (true positives / allocations) and recall (true positives / labelled positives) use the fraction shown. No trial had a false positive or false negative.

| Trial ID | Precision and recall | Trial ID | Precision and recall |
| --- | ---: | --- | ---: |
| arrays.index | 2/2 | arrays.modify | 3/3 |
| arrays.traverse | 1/1 | loops.control | 2/2 |
| loops.do_while | 1/1 | loops.for.advanced | 4/4 |
| loops.for.basic | 5/5 | loops.nested | 2/2 |
| loops.while | 1/1 | memory.address | 3/3 |
| memory.alias | 1/1 | memory.reference | 4/4 |
| recursion.basic | 2/2 | recursion.branching | 2/2 |
| recursion.linear.advanced | 1/1 | recursion.tail | 2/2 |

Reproduce with `npm run test -- tests/questBenchmark.test.ts --silent=false`. The labels were set separately from matcher output without a second reviewer. This authored corpus has few positives per trial and does not estimate accuracy on general C++ submissions or learner outcomes.

## Scalable question families and adaptive learning

Local verification on 14 December 2026 used Node 25.2.1, Playwright Chromium and g++ 16.2.0 with C++17. GitHub Actions uses the Node version pinned in `.nvmrc`.

| Trial | Gameplay structures |
| --- | --- |
| Array Indexing | Direct read and bounds check, computed offset read, classify an index before a separate computed read |
| Array Traversal | Full ascending loop, signed reverse loop, interior slice |
| Array Modification | Write then swap, dependent assignments, standalone temporary swap |
| Addresses & Dereferencing | Bind and write then read, read then copy, write through a pointer from a second variable |
| Pointer Reassignment & Aliasing | Copy and rebind before mutation, mutate before rebinding p, independently rebind q |
| References & Parameter Passing | Existing reference and single-parameter contrast, dependent fixed-reference assignment, paired swaps by value and by reference |

| Gate | Local result |
| --- | --- |
| E72 | Six catalogues with three gameplay structures each and all sixteen stable trial IDs. Tests reject a different trial’s structure, an assessment-only structure, and invalid parameters. Canonical legacy signatures and the old transfer reservations are retained. Storage checks reload original v2 items and new frozen v3 manifests. |
| E73 | 576 generated gameplay programs checked across 18 families and seeds 0–31 for determinism, exact identity, unique options and reachable controls. Native C++17 checked 72 gameplay configurations (seeds 0, 1, 2 and 7 per family) and all 48 active transfer items. Oracles compare array visits, totals, intermediate writes, pointer bindings, reference and value parameters, caller effects and bounds classifications. Invalid indices are classified without an access. |
| E74 | A request evaluates at most 32 candidates, sampled 11/11/10 across the three shapes. The first encounter uses the base shape. Returning entry and replay favour fresh structures and fall back to fresh exact variants of a previously used shape. Tests cover same-family fallback, exhausted history, and a stale-read target that can only be practised in one structure. The practice audit records candidate identities, family, opportunity count, novelty and rejection reasons. |
| E75 | 48 active held-out items over 16 trial/skill pairings, with three reserved items and two structures per pairing. All 17 unique misconception tags have an active item in each applicable trial. A cycle freezes three questions and retains exposure flags, targeted assessment priorities and scoring. Legacy reservations and the pilot bank remain excluded from gameplay. Ungraded browser questions display neither their correct answer nor the explanation. |
| E76 | A wrong outcome produced by multiple rules stays generic. Contextual probes use shuffled options with explicit support, refutation and inconclusive outcomes, and allow skipping. Tests cover each outcome and confirm that probe responses are assisted evidence. Existing Loopwood and Recursive Depths checks still use their original evidence contracts. |
| E77 | All six targeted browser walkthroughs passed. Each covers direct entry, quest entry, contextual repair, targeted practice, independent assessment and saved report/Journal linkage. Array Indexing exercises optional replay into its third structure. References & Parameter Passing also exercises a linked stage in a four-world quest. The parameter-swap inspector was checked at 1280, 375 and 320 px without page overflow, including the two live parameters and temporary. |
| E78 | Family and assessment coverage is recorded above. The Personal Quests matcher and its benchmark fixture are unchanged, and the existing benchmark passed in the full unit run. GitHub Actions regression, physical-device checks, and §16 learner evaluation remain pending. |

The full `npm test` run passed all 289 tests across 17 files with `MINDTRACE_CXX` set to g++. `npm run lint` and `npm run build` passed. Vite reported the existing Web Tree-sitter loader and large-chunk warnings.

```sh
npm run test:e2e -- e2e/expansion.e2e.ts --grep 'Array Indexing direct|Array Traversal direct|Array Modification direct|Addresses & Dereferencing direct|Pointer Reassignment & Aliasing direct|References & Parameter Passing direct'
```

After inspecting the swap inspector, the labels were shortened and the live phase was corrected. Follow-up checks passed for the changed files and did not rerun the full unit or browser suites.

```sh
node node_modules/eslint/bin/eslint.js src/engine/memory.ts tests/questionFamiliesNative.test.ts
npm run build
npm test -- tests/questionFamiliesNative.test.ts tests/questionFamilies.test.ts -t 'native C\+\+17|E73 memory.reference'
npm run test:e2e -- e2e/expansion.e2e.ts --grep 'References & Parameter Passing direct'
```

The refinement keeps the existing bounded exposure history, so an evicted exposure cannot provide evidence of prior use. The misconception rules are authored hypotheses and their validation here is technical. New structures, freshness and a correct held-out answer each describe recorded behaviour within the app. Durable learning and transfer outside these examples require learner evidence.

## Educational positioning and judge-ready UX

Local verification on 15 December 2026 used Node 25.2.1 and Playwright Chromium, plus emulated Pixel 7 Chromium and iPhone 13 WebKit audio checks.

| Gate | Local results |
| --- | --- |
| E79 | The homepage explains the learning cycle and derives the four concept counts and overall count from the registry. The keyboard Start learning action focuses the chooser, and Tab reaches its first concept link. The walkthrough opened all 16 trial routes and checked the concept-first picker headings. Reviewed the homepage at 1280×820, 375×812, 320×640 and 812×375, with no page overflow. The 320 px Arrays picker also passed its width check. |
| E80 | Discovery presents the recorded observation and reason for the actual next challenge before the action. Tests cover supported and possible difficulties, a general mistake, help-only, parallel and familiar practice, and exhaustion. The report groups the original status results and keeps practice recommendations and expandable evidence. Browser tests checked fresh and repeated assessment evidence, answer review, export and clear, replay, saved reports, and Journal and quest linkage. |
| E81 | Keyboard activation opens About. Browser requests returned the bundled evaluation, references and asset manifest. The public source repository was confirmed on GitHub. About describes the technical checks and states learner evaluation is pending. |
| E82 | Preference tests cover fresh defaults, modern boolean precedence, valid legacy values, malformed or absent values and zero volumes. Browser cases verified persistence during reload and reset on clear, preserving reports and quests while changing audio settings. A01–A05 checks covered gesture unlock, one track, quiet feedback and pause, assessment silence, and one committed or completion cue where eligible. Mobile checks used emulation. |
| E83 | The separate five-visitor formative check (purpose, learning approach and where to start) remains pending. The ten-second and four-of-five targets are evaluation criteria. The §16 learner pilot, physical-device audio listening and GitHub Actions regression also remain pending. |

Contrasts checked on the changed surfaces include 11.43:1 for the primary button text, 16.25:1 for page body text, 9.55:1 for supporting text and 8.10–8.91:1 for concept headings on their world surfaces. These checks cover selected colour pairs. Playwright captured the homepage, trial picker, Discovery and report examples under `test-results`.

Lint and the production build passed. Vite emitted its existing Web Tree-sitter loader and large-chunk warnings. The first focused unit run passed 78 of 79 tests and identified that unavailable practice keeps its evidence audit in a nested field. Reading that field corrected the explanation; the feedback rerun passed all 21 tests. Together the affected unit files account for 79 passing tests.

```sh
npm run test -- tests/audio.test.ts tests/progress.test.ts tests/feedback.test.ts tests/learningReport.test.ts
npm run test -- tests/feedback.test.ts
npm run lint
npm run build
npm run test:e2e -- e2e/positioning.e2e.ts e2e/audio.e2e.ts e2e/audio-mobile.e2e.ts e2e/adaptive.e2e.ts e2e/journal.e2e.ts e2e/trials.e2e.ts e2e/expansion.e2e.ts e2e/quests.e2e.ts e2e/worlds.e2e.ts e2e/onboarding.e2e.ts --grep 'E79|E81|E82|A01|A03|M01|M02|E19 / E11|assisted-only|E20 / E22|E25–E30|optional .* replays|E42 shows only|E34 shows|E36–E40|E51–E53|E67–E70|E45 two-world|world selection renders|Loopwood plays|Escape dismisses the guide'
```

All 41 selected Playwright tests passed. The full browser regression remains assigned to GitHub Actions. The educational claims remain limited to the product’s intended learning approach and demonstrated software behaviour.

### Compact homepage refinement

On 15 December 2026, the compact §30.2 homepage was compared with the home page at `0047b64`. Both were rendered in Chromium with fresh browser state, 100% zoom, and Audio settings and About closed. Visible words were counted with the English `Intl.Segmenter` word-like segments of rendered `main.topics.innerText`. This includes link labels and credits and excludes the closed disclosures and non-word symbols.

| Viewport in CSS px | Visible words before → after | Learning cycle height before → after | World grid top before → after |
| --- | ---: | ---: | ---: |
| 1440×900 | 212 → 92 | 121 → 106 px | 607 → 452 px |
| 375×812 | 212 → 92 | 305 → 144 px | 969 → 538 px |
| 320×640 | 212 → 92 | 353 → 144 px | 1092 → 565 px |
| 812×375 landscape | 212 → 92 | 145 → 106 px | 655 → 422 px |

Visible copy decreased by **56.6%**. This exceeds the proposed 40–50% reduction because the trial picker carries the objectives and the cards use a shared arrow instead of repeating the action label. The 106 px desktop cycle meets the approximate 100–120 px target. World navigation starts about 155 px earlier at 1440×900, where both rows begin within the initial viewport. The short landscape view still requires scrolling to reach the grid, and Start learning moves focus there directly. Both portrait widths show the first concept within their initial viewport.

Inspected the final production screenshots at all four viewport sizes. None had horizontal page overflow. E79 checked the 44 px primary action, visible keyboard focus, button text contrast, the ordered explanation, all 16 playable routes and the independent audio controls at 320 px. E81 checked keyboard disclosure, the linked documents and the Personal Quest and Journal routes. Desktop audio and Pixel 7 Chromium and iPhone 13 WebKit emulation checks passed. The production measurements match the development preview measurements.

`npm run lint`, `npm run build` and all 11 selected Playwright cases passed. The existing Web Tree-sitter and large-chunk build warnings remain. Full CI regression, physical-device testing and real-learner and formative usability checks remain pending.

```sh
npm run test:e2e -- e2e/positioning.e2e.ts e2e/audio.e2e.ts e2e/audio-mobile.e2e.ts e2e/worlds.e2e.ts --grep 'E79|E81|E82|A01|A03|M01|M02|world selection renders'
```

#### Personal Quests feature panel and final homepage copy

Compared the final homepage with `25071a3` using the same Chromium word-count method, fresh state and collapsed disclosures. The approved intro, stage descriptions and quest panel bring the homepage to 103 visible words (92 before this follow-up and 212 before the original compact refinement). The final copy is 51.4% shorter than the original baseline. The 11 words added in this follow-up explain the role of mistakes and how Personal Quests works.

The desktop learning cycle measures 105.6 CSS px, and the Personal Quests panel measures 98.3 CSS px at 1440×900 and 812×375. At 375 and 320 px portrait the panel is 198.3 CSS px tall with the action below the copy. The four screenshot pairs showed no horizontal overflow or clipped panel content. The desktop world grid still begins at 452 px.

Lint and the production build passed. Both tests in `npm run test:e2e -- e2e/positioning.e2e.ts` passed. The final text-wrap adjustment passed a production rebuild and the focused E79 rerun (`npm run test:e2e -- e2e/positioning.e2e.ts --grep E79`). The checks covered the exact copy, panel dimensions and placement, visible keyboard focus, the existing quest route, all 16 trial links and access to the audio controls. The E81 check covered keyboard activation of the quest link and About content describing supported matching and fallback. Full CI, physical-device testing and learner evaluation remain pending.

#### E42 and E79 GitHub Actions fixes

The [failed Chromium job](https://github.com/kang889/MindTrace/actions/runs/49474695755/job/152303311817) exposed two issues:

- **E42:** The Journal navigation test looked for the fantasy world name in the trial picker heading. The picker correctly focuses its concept-first level-one heading. The test now asserts focus on the exact registry concept for each of the four pickers. Journal keyboard navigation, all 16 trial entries and the mobile trial launch are still checked.
- **E79:** The failure occurred at 320 × 640 with Audio settings closed. Windows Chromium passed using Segoe UI. Loading Ubuntu's DejaVu Sans in local Chromium reproduced the CI result of `scrollWidth === 322` at a 320 px viewport. The Assessment heading measured 107.89 CSS px at 16 px bold, but its mobile grid column was only 92 px. The text wrapper extended to x = 321.89 px. The mobile cycle now sizes each of its three columns to fit its minimum content width before distributing remaining space. The Assessment column fits the heading and ends at x = 306 px, within the existing page margin. The three-stage row and the strict document-width assertions are preserved.

Before the fix, the two-case Windows Chromium run reported one failure (E42) and one pass (E79). After the fix, lint, production build and the same two Playwright cases passed. The build emitted the existing Web Tree-sitter and chunk-size warnings.

```sh
npm run lint
npm run build
npm run test:e2e -- e2e/journal.e2e.ts e2e/positioning.e2e.ts --grep 'E42 explores all sixteen|E79 opens every registered'
```

The built homepage also passed the DejaVu Sans layout probe at 1440 × 900, 375 × 812, 320 × 640 and 812 × 375. At 320 px, document width was 320 px with Audio settings closed and open. Desktop and forced-font 320 px screenshot inspection confirmed the three stage labels fit and the mobile descriptions wrap within their columns. This local probe used the Ubuntu font in Windows Chromium. Full GitHub Actions regression remains pending under §28.8.


## Personal Quests V3 / Custom Quest Engine

Local verification on Windows used Node 25.2.1, Playwright 1.57.0 Chromium and MSYS2 GCC 16.2.0 in C++17 mode. The project still pins Node 22.24.0 for CI. The release gate is full GitHub Actions regression under [BUILD.md §28.8](../BUILD.md#288-acceptance-gates-and-efficient-verification). Physical-device testing and learner evaluation remain pending.

### Backend decision

The optional feasibility probe ran JSCPP 2.0.9 (MIT) against five fixed native C++17 programs. Four matched the native return value. The mixed array/loop debugger showed the accumulator changes 0 → 5 → 13. The pointer fixture produced the expected writes, and the short-circuit and recursive return values matched. JSCPP rejected a valid `int&` parameter that returned 14 natively. Its debugger reported line positions in the preprocessed source and flattened visible variables across recursive frames. When a callee reached its local declaration, the listing could still display the caller’s local under the same name. This interface did not supply the source and alias guarantees required for exact play. [JSCPP upstream](https://github.com/felixhao28/JSCPP) · [MIT licence](https://github.com/felixhao28/JSCPP/blob/master/LICENSE)

Direct browser bundling exposed Node `util` and `stream` dependencies. Browserify made the test worker load in Chromium at approximately 517 KB minified (109 KB gzip), with 54 ms measured worker startup and execution for the four-iteration sample. The debugger completed 17 steps with `maxTimeout: 0`, and Chromium terminated a nonterminating debugger fixture without a response. The debugger ignored its own timeout setting. The host could terminate the worker. The JSCPP package SHA-256 was `fa83b3ef9eefb1ee496eb06a70bbb96012d9004bf4529313001fd2ab07d629f6`. JSCPP and Browserify were installed in a temporary feasibility directory only.

The selected backend uses the existing tree-sitter-cpp 0.23.4 grammar and web-tree-sitter 0.27.2 worker, a typed lowering pass and MindTrace’s bounded interpreter. The final Pages worker bundle measured 116.21 KB (27.2 KB gzip). In one local Chromium smoke per base path, the mixed snippet became playable after 148 ms at `/` and 121 ms at `/MindTrace/`. These are individual preview timings, including automated click and rendering overhead.

To reproduce the optional JSCPP probe, create a scratch directory and run the following with its path in place of `<scratch>`. Set `MINDTRACE_CXX` to an available C++17 compiler if `g++` is not on PATH. Only fixed fixtures reach the native compiler.

```sh
npm install --prefix <scratch> --no-save --no-package-lock --ignore-scripts JSCPP@2.0.9 browserify@17.0.1
node tests/fixtures/jscpp-feasibility.mjs <scratch>
```

### Acceptance checks

| Gate | Local results |
| --- | --- |
| E84 / E85 / E87 | One trusted native executable covered three scenarios with 21 ordered checkpoints: mixed loops, branch and array writes; recursive reference calls, return frames and pointer rebind/alias writes; and a combined program with a value parameter, reference write, array update and dereference in one run. The browser interpreter matched the checkpoints and checked additional branches, scope and alias identities. Rejection tests covered undefined and unsupported operations, loop/depth/slot limits, and invalid syntax. |
| E85 / E89 | Chromium checked paste/file parity, exact rejection with V2 suggestions, immediate cancellation, parser-startup timeout with stalled WASM, missing WASM recovery, re-import on reload, and request/storage/export inspection for source leakage. The parser and exact-execution stages have separate host deadlines. The forced wall-clock timeout case stalled parser startup. |
| E86 | The room tests checked every station’s unique bindings and reachable interaction positions. The unit reducer rejected a stale revision. Chromium exercised room keyboard controls and emulated touch, verified that a wrong choice preserved live state, and checked for horizontal overflow at 1440 × 900, 375 × 812, 320 × 640 and 812 × 375. [Desktop gameplay](screenshots/custom-quest-desktop.png) · [Mobile gameplay](screenshots/custom-quest-mobile.png) |
| E88 | In the same submitted program, an index error selected Array Indexing and a loop termination error selected Basic For Loops. Both selected authored variants passed the practice and independent-manifest unit checks. Chromium finished the loop path through three unseen assessment items and the linked report. Independent selection excludes seen and reserved pilot signatures and checks normalized source and operation overlap. The overlap check is conservative and does not establish equivalence for arbitrary C++. |
| E89 | Local root and Pages previews loaded both parser WASM assets and the room texture from the matching origin and base. Browser tests checked source-free persistence, export and summary deletion, and Journal access to the retained authored report. Three existing V2 cases passed, and E42/E79 covered all 16 curated trials and homepage navigation. |
| E90 | Targeted verification and production builds passed locally. Full GitHub Actions, physical-device checks and evaluation with learners remain pending. |

The final custom unit file passed **18 tests**. The directly affected adaptive, assessment and progress files passed **50 tests** in the integration run. The earlier interpreter/recognition checkpoint passed **66 tests** across the custom and V2 parser files. Both V3 Playwright cases passed in the final two-case room run. The focused recovery case passed again after adding the Journal link for an authored report whose discovery summary was deleted. The targeted V2 cases passed in the initial combined run, which exposed issues in the new V3 cases. The two E42/E79 navigation cases passed. Lint and type-checking passed. The production build retained the existing Web Tree-sitter evaluation and large-chunk warnings.

```sh
npm run lint
npm run build
npm test -- tests/customQuest.test.ts
npm test -- tests/customQuest.test.ts tests/quests.test.ts
npm test -- tests/customQuest.test.ts tests/adaptive.test.ts tests/assessmentV2.test.ts tests/progress.test.ts
npm run test:e2e -- e2e/customQuest.e2e.ts
npm run test:e2e -- e2e/customQuest.e2e.ts --grep 'E85 E86'
npm run test:e2e -- e2e/customQuest.e2e.ts e2e/quests.e2e.ts --grep 'E85 E86|E85 E87|E43 local production|E43 errors|E45 two-world'
npm run test:e2e -- e2e/journal.e2e.ts e2e/positioning.e2e.ts --grep 'E42 explores all sixteen|E79 opens every registered'
```

The supported grammar and limits are documented in [Personal Quests](PERSONAL_QUESTS.md#personal-quests-v3). Discovery choices inform practice. New, unassisted assessment answers provide separate evidence. Learner outcome evaluation is pending.

## Personal Quests V3.1

Local verification on 15 December 2026 used Windows, Node 25.2.1, Playwright 1.57 Chromium and MSYS2 GCC 16.2 in C++17 mode. GitHub Actions still pins the repository’s Node version. The runtime uses the existing Tree-sitter and Phaser dependencies.

| Gate | Local evidence |
| --- | --- |
| E91 | The creator leads with the editor and analysis action, with example play and history below. Chromium checked keyboard activation of View code, declined and accepted draft replacement, and preserved a draft across all three one-click runs. Creator and Journal widths held at 1440 × 900, 375 × 812, 320 × 640 and 812 × 375. |
| E92 | A trusted C++17 executable supplied 12 ordered checkpoints across the three approved sources. The Hidden Treasure finished with total 13, The Recursive Dungeon returned 6, and The Memory Puzzle returned 14. Tests verified fresh practice and three eligible independent items for each example across six seeds with empty exposure history. The browser loaded the examples through the existing worker and room. |
| E93 | Chromium verified exact and concept-practice history, a completed assessment score, linked reports, retained authored reports after summary deletion, unavailable storage, evicted records, clearing and all 16 World Progress trial entries. Unit checks covered legacy summaries and the difference between planned, incomplete, unavailable and completed stages. The network, browser storage and exported report checks excluded the submitted source. |
| E94 | A recorded decision to continue after a false loop condition explained selection of the Basic For Loops practice. The same mixed-source unit fixture selected Array Indexing for an index error and Basic For Loops for a termination error. Gameplay and assistance do not confer independent-assessment credit. |
| E95 | The browser distinguished an unsupported pointer parameter, an invalid array read, an execution limit and a syntax error. Unit tests also checked pointer arithmetic, nested calls and missing entry points with the original line. V2 suggestions, verified examples and worker cancellation remain available. |
| E96 | The six previous observation mappings were audited. One additional mapping uses the stored value from a fixed-array read with a literal index. When the value differs from the index, choosing the index can trigger the existing `A_VALUE.USE_INDEX` reasoning check, Array Traversal practice and an eligible held-out item. Tests separate correct, suspected, confirmed, ambiguous and assisted responses. Equal value/index reads remain ungraded, and unsupported concepts receive no new map. |
| E97 | Desktop and mobile screenshots were captured and inspected. Lint and the production build passed. Full CI, physical-device review and formative evaluation are pending. Formative sessions completed locally: 0. |

A local Chromium run with a fresh context per example measured 417 ms for The Hidden Treasure, 362 ms for The Recursive Dungeon and 271 ms for The Memory Puzzle from Play to a visible room canvas. These are single production-preview measurements on one machine.

The recursion feasibility check exposed overblocking when an authored practice and transfer item shared a recurrence but used different inputs and base cases. Exact-source overlap, registered practice identities and reserved pilot exclusions remain in force. The authored recursion comparison uses the complete code and substantive checkpoint differences around the common recurrence. The array overlap comparison keeps initializer values together with the length. These checks cover the supported and reviewed examples and are not a general program-equivalence test.

### Rendered layouts

| Screen | Desktop | Mobile |
| --- | --- | --- |
| Creator | [1440 px](screenshots/quest-v31-creator-desktop.png) | [375 px](screenshots/quest-v31-creator-mobile.png) |
| Discovery checkpoint | [1440 px](screenshots/quest-v31-discovery-desktop.png) | [375 px](screenshots/quest-v31-discovery-mobile.png) |
| Personal Quests Journal | [1440 px](screenshots/quest-v31-journal-desktop.png) | [375 px](screenshots/quest-v31-journal-mobile.png) |

The Journal and discovery scores in the screenshots came from the automated walkthrough.

### Targeted commands

The first focused unit run passed 128 of 129 tests. The array transfer case exposed overblocking from comparing array length without its initializer values. After correcting that and checking more seeds, all 27 tests in the changed Custom Quest file passed. The three unchanged parser, progress and report files passed 102 tests in the first run. Both targeted browser runs passed, covering 12 distinct cases across the two runs. The final build retained the existing Web Tree-sitter evaluation and chunk-size warnings.

```sh
npm run lint
npm run build
npm test -- tests/customQuest.test.ts tests/quests.test.ts tests/progress.test.ts tests/learningReport.test.ts
npm test -- tests/customQuest.test.ts
npm run test:e2e -- e2e/questExperience.e2e.ts e2e/customQuest.e2e.ts e2e/quests.e2e.ts e2e/journal.e2e.ts --grep 'E91 E92|E95 distinguishes|E85 E86|E85 E87|E43 local production|E43 errors|E43 cancelling|E45 two-world|E42 explores all sixteen'
npm run test:e2e -- e2e/customQuest.e2e.ts e2e/questExperience.e2e.ts e2e/quests.e2e.ts --grep 'E85 E86|E91 E92|E43 local production|E43 errors|E43 worker enforces|E45 two-world|E45 unavailable browser storage|E45 quest-specific'
```

Fresh practice and assessment can become unavailable as exposure history fills. The UI reports this explicitly. Full regression is left to GitHub Actions under §28.8. No learning-gain or judging outcome has been measured.

After restoring the implementation and screenshots onto documentation baseline `5b0be45`, lint, production build, all 27 Custom Quest tests and two focused browser cases passed again. The browser cases exercised all three example launches and the full quest-to-Journal path.

```sh
npm run test:e2e -- e2e/questExperience.e2e.ts e2e/customQuest.e2e.ts --grep 'E91 E92|E85 E86'
```

## Current Mission banner

**17 December 2026.** P0 was implemented and checked locally on Windows Chromium against the production Pages-base preview. The original bar used a 16 px prompt. The shared banner renders the canonical instruction at 24 px on desktop and 19 px at narrow widths. Its 1 px gold keyline groups the prompt, existing sprite and smaller progress text without making the banner sticky.

| Gate | Local evidence |
| --- | --- |
| E98 | Browser checks covered 1440 × 900, 375 × 812, 320 × 640 and 812 × 375 in all four curated worlds, an exact-source quest and linked practice. The banner and its text stayed within the viewport and above the game layout. An exact quest with a long variable name kept the full prompt and source excerpt visible at 320 px. The rendered text met 4.5:1 contrast. Against the warm surface, the instruction measured 12.00:1, the gold label 9.22:1 and muted progress and supporting text 7.05:1. |
| E99 | Chromium verified the 500 ms one-shot fade and the polite, atomic live-region updates. Two consecutive steps with identical wording produced separate updates. Movement, resize, Help, pause, an incorrect choice and retry did not replay the mission emphasis. Reduced-motion emulation disabled the CSS animation. Targeted curated and Custom Quest runs exercised keyboard controls, guide dismissal, feedback, linked practice and assessment. The assessment screen rendered no mission banner. Live-region structure and mutations were checked in the browser. Spoken output on a physical assistive-technology setup remains pending. |
| E100 | New formative sessions for this change: 0. The proposed three-second target remains unmeasured. Physical-device review and full GitHub Actions regression are pending. The P1 inactivity cue is deferred. |

| View | Screenshots |
| --- | --- |
| Loopwood Forest, 1440 × 900 | [Before](screenshots/mission-before-desktop.png) · [After](screenshots/mission-loops-1440.png) |
| Loopwood Forest, 375 × 812 | [Before](screenshots/mission-before-mobile.png) · [After](screenshots/mission-loops-375.png) |
| Other curated worlds | [Recursive Depths, landscape](screenshots/mission-recursion-812.png) · [Array Ruins, 320 px](screenshots/mission-arrays-320.png) · [Memory Vault, desktop](screenshots/mission-memory-1440.png) |
| Personal Quest paths | [Exact play with a long prompt, 320 px](screenshots/mission-custom-320.png) · [Linked practice, desktop](screenshots/mission-linked-practice.png) · [Linked practice, 320 px](screenshots/mission-linked-practice-320.png) |

Lint and the production build passed. The build retained the existing Web Tree-sitter and large-chunk warnings. Nine targeted Playwright cases passed. One of those cases passed again after adding the linked-practice viewport assertions. The focused lint on that test passed. GitHub Actions remains the full regression gate under §28.8.

```sh
npm run lint
npm run build
npm run test:e2e -- e2e/mission.e2e.ts e2e/onboarding.e2e.ts e2e/worlds.e2e.ts e2e/customQuest.e2e.ts --grep 'E98|E99|E60 shows the guide once|E60 Escape dismisses|Loopwood plays through|room shortcuts work|pause and help block|E85 E86|E85 E87'
npm run test:e2e -- e2e/customQuest.e2e.ts --grep 'E85 E86'
npm exec eslint -- e2e/customQuest.e2e.ts
```
