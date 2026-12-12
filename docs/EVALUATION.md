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
