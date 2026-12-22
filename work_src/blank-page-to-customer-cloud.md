---
title: "Blank page to customer cloud — owning the whole chain"
subtitle: "How I take a product from a first conversation to software a customer runs in their own cloud: decisions on paper, a plan that holds, proof and handover."
slug: blank-page-to-customer-cloud
kicker: "Case study · End-to-end ownership · Architecture / delivery / AWS CDK"
tags: founding-engineer, architecture, delivery-planning, infrastructure, handover
date: 2026-12-22
points: "219 answers before code | 20 numbered design docs | Human gate before customers | 7 operator runbooks shipped"
card: "One person answering for a product from the first conversation to the day a customer's operator deploys it. 219 questions were answered before the first line of ShowUP; a browser-based science lab ships to a customer's own cloud account with seven runbooks, and nothing reaches a customer without a human promoting it."
---

This is the work behind the words "founding engineer" on my CV: one person answering for a product from the first conversation about it to the day a customer's own operator deploys it. It draws on two products. ShowUP, my own, is a social app built around local events, and it shows the front of the chain: what gets decided before any code. The other is a browser-based science lab for schools that I build with a small team. It shows the back: release, infrastructure, and handover to a customer who runs it in their own cloud account.

## The chain

A request never becomes code directly. Every link in between is a document with a name.

1. A request, in prose.
2. Numbered design documents.
3. A register of decisions, each with a stable ID.
4. Data structures, settled on paper.
5. A task list in which every task cites a decision.
6. A branch, a reviewed pull request, `main`.
7. A release candidate, then the current customer release.
8. The customer's cloud, run by their people.

Four decisions along that chain cost something.

## Delete the prototype, answer the questions first

ShowUP had a working first code attempt. I could build on it and retrofit security, or stop. The product decided it: people use the app to show up at real places, so a leak tells a stranger where someone will be. I deleted the prototype.

A questionnaire replaced it: 2,684 lines of open questions, weighted toward security, registration and operations, where a wrong default is expensive to reverse. An agent drafted the questions. The answers are mine. All 219 were answered by 8 August 2026, and the first database migration is dated the day after.

The answers were condensed into a register, one line per decision. `TM-07` says the client is fully untrusted: every guarantee holds in the database or it does not hold. Row-level security as the only gate, no privileged key in the client, and a privacy engine written in SQL all follow from it.

Two rules keep the set usable. A document is never edited; a new numbered one supersedes it, so the wrong reasoning stays readable next to its replacement. And the IDs can be searched. `VEN-02`, a decision about venue membership, appears in the questionnaire, the register, the schema deltas, task `P1.4` and the migration with its access policy.

The set is twenty documents and 3,511 lines. Document 20 is the bill. An audit found that every defect had been recorded three times, as a fix, a new gate and an essay in the file, and none of the three was ever retired. At that point the project had seven test runners and 33 tables, about 12 of them touched by no code. So the last document is a complexity budget aimed at my own process: a new gate must be earned by a defect recurring a second time, and a table ships with its caller or does not merge.

## Build the part I cannot estimate first

The lab needed a feature that moves content between environments. The screens were well understood. The engine under them (reader, fingerprint, differ, planner) was not. Starting with the screens would have left the surprise for the last third of the work, when the fewest options remain.

So phase 0 was the engine alone, with no UI and no wiring, and page assembly was phase 5 of seven. Each phase works if the project stops there. Each phase record states what shipped, the test count (52, then 77, 130 and 191), what was deferred and to which phase, and which calls I was unsure of. Scope was cut inside phases, not off the end: one direction shipped reachable only by URL, its navigation entry deferred to a named later phase.

The schedule follows Critical Chain. Each task is estimated at about even odds, with no padding, and the safety I removed goes into one buffer at the end. No task has its own due date. Once a week I compare buffer spent with chain completed, and when the buffer outruns progress the scope conversation happens that week, while cutting is still cheap. The cost: the first weeks look slow, and I quote estimates I expect to miss half the time.

ShowUP's plan opens with five named traps. One reads: the alias encryption key must exist before the schema phase, or that phase gets redone.

## A human gate, and measurement on the worst machine

Merging is not shipping. The lab has three hosts fed by three branches: `main` deploys every merged pull request, `qa` is the release candidate, and `demo` is the current customer release. The automation takes a branch to `main` and stops, by design. Past `qa` a mistake is visible to a customer, so a person promotes, one host at a time.

One thing caught behind that gate: the lab is a 3D engine compiled for the browser, and the target machine is a school Chromebook. A correct fix for how transparent surfaces are drawn went to the test build and took that Chromebook from 35–40 fps to 15–30 fps. The app lowers its own quality when frames run slow, and I had assumed that would absorb the cost. It walked from Medium down to Potato, the lowest of five levels, and still did not recover, because nothing it could turn down was the new cost.

I did not guess which part was expensive. I measured three states of one build on the Chromebook, switching by a config file and a reload, with the quality level pinned so the runs were comparable. The fix taught the feature to read the quality level and step itself down: full resolution, half resolution, then off, where the old drawing path, never deleted, takes over. The half-resolution step then caused its own bug: labels on glassware faded at one quality level, because a helper divided by the full screen size.

## Leave the platform, then leave the room

I start on a platform-as-a-service, because running a system is the fastest way to learn what it needs, and leave when it starts hiding things a customer will ask about. The lab's parts sit on three rungs today: services on Render, the physics backend as containers behind Traefik on a plain server, and customer deployments on AWS, described as a CDK app with one stack per environment.

Each rung is more of it mine to run. The fourth is the only one I count as finished. Pushing a release branch runs an export that strips the repository down to the runtime slice and pushes it to the customer's own deploy repository, tagged as a numbered release. Their operator deploys the release they choose, on their schedule. Tags are immutable, so a rollback moves a pointer and rebuilds nothing. Seven operator runbooks ship inside the export.

Owning infrastructure includes removing it. I wrote the decommission script alongside the deploy scripts. A nightly backup and propagation job was retired with the reason recorded: backups went unused, propagation drifted, archives piled up with no readers. A smaller, operator-driven path replaced it.

## Where agents fit

Agents help write the documents, then implement against them. The numbered set is what lets an agent take a whole phase instead of one function: handed task `P1.4`, it can read the decision, the schema delta and the policy it must satisfy, and I can ask which decision a change serves and get a citation. Promotion, infrastructure deploys and key rotation stay mine, and the automation is written to refuse them. The harness itself is a separate case study.

## Limits

- ShowUP is mid-build and has not launched. On 19 August 2026 its database had 21 migration files.
- I quote no on-time rate. The evidence for the planning method is the plans and phase records.
- One safeguard is in manual mode. I designed a daily check that compares our copy of another team's data format against theirs, and fails the build if the check itself goes quiet for seven days. It is documented but not presently running, so those syncs are done by hand.
- None of this travels unchanged. The lab's structure answers a small team, a client that cannot be hot-fixed, and customers who run their own install. A weekend prototype needs none of it. A payments ledger needs far more.
