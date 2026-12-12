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
