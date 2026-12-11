# First milestone verification

## Scope

This milestone implements the Loopwood Forest and Recursive Depths entry challenges from BUILD.md. Both use an authored room, the same Phaser scene, deterministic C++ tracing and an in-room confirmation, explanation and retry flow. Error evidence is recorded in memory and describes a possible interpretation. The first milestone measures technical behaviour only. A learner pilot has yet to take place.

## Verification coverage

- Clean installation, lint, strict TypeScript checking and the production build passed on Node 22.24.0. All 20 unit tests and four Playwright cases passed using installed Microsoft Edge. The npm audit reported zero known vulnerabilities at verification time.
- The unit suite checks all seven specified loop fixtures and six recursion fixtures, invalid bounds and nonterminating loops, immediate-caller stack order, unique choices, reachability, stale and duplicate inputs, and evidence on assisted retries.
- The browser suite selects both rooms in the production preview and uses real movement and interaction keys. In Loopwood it leaves early at equality, verifies a frozen state, repairs the condition and reaches sum 6. In Recursive Depths it tries an older caller and omits a child’s return, then completes with return 6 and an empty stack.
- Browser checks cover a distant click, a held Enter key, invalid topic navigation, pause and Escape, restart, sound controls, the leave confirmation and a 375 px layout with keyboard alternatives. Reduced motion and interpolated movement are both exercised.
- Screenshots were reviewed for the world picker, both rooms, the loop repair and the narrow layout. The review led to clearer gates, a compact room toolbar, and revised feedback placement. Browser testing also caught and corrected the timing of an interaction pressed just after movement.

## Limitations

Adaptive variants, independent transfer questions, reports, saved results, exported evidence, pointers and question import are beyond this milestone. Public Pages deployment, learner testing and frame-rate measurements are release work. The world picker loads approximately 106 kB of gzipped JavaScript and CSS. Opening a room adds approximately 352 kB of gzipped JavaScript. Vite reports a size warning for the lazy play bundle, which includes Phaser 3.
