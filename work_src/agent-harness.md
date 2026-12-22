---
title: "AI coding agents in production — the harness, not the model"
subtitle: "What an AI coding agent must read before it writes, the gates it cannot skip and the decisions it may not make, so that its work can ship to customers."
slug: agent-harness
kicker: "Case study · AI engineering · Claude Code / skills / hooks / MCP"
tags: ai-agents, claude-code, engineering-process, code-review
date: 2026-12-22
points: "1,628 journal entries | 620 contract files | 1,040 test files | 29 custom skills"
card: "The written context, gates and hooks I build around AI coding agents so that what they write can ship to customers. As of August 2026 it holds 1,628 journal entries, 620 contract files, 1,040 test files and 29 custom skills. A second agent re-runs the deterministic tools and checks the first agent's arithmetic."
---

The question I get asked most is which AI tools I use. The honest answer is that the tool matters less than the harness around it. I use Claude Code now and used Cursor before it, and the rules I first wrote for Cursor moved across almost word for word.

Most of my work with agents is production delivery: features that shipped to customers, typed by an agent, inside constraints I built so the agent could be trusted with them. The constraints run, at different sizes, in six codebases. Two are commercial work I describe without names: a browser-based science lab for schools, built by a team, and a contract-driven .NET backend. Three are public here: the [Become President port](/work/president/), [Capacitor](/work/capacitor/) and [Content Factory](/work/content-factory/). The sixth is a mobile product I am building alone.

## What an agent gets wrong

An agent fails in a few specific ways. Each part of the harness answers one of them.

- It says something is implemented, or missing, with full confidence and no check.
- It agrees with whatever I proposed first.
- It reports work as done when the change did nothing.
- It invents structure wherever the instructions are vague.
- It cannot see a boundary from one side of it.

## Four layers, four jobs

Before an agent writes anything, it reads four kinds of file. Each answers one question.

| Layer | The question it answers |
| --- | --- |
| Rules file (`CLAUDE.md` or `AGENTS.md`) | How we work here: style, gates, refusals |
| Contracts | What is true at a boundary between two owners. This file wins |
| Specs | What a component is meant to do |
| Journal | Why it ended up different, dead ends included |

They have to stay separate. An agent reading a merged file cannot tell a promise from an intention from an accident, and it becomes confidently wrong. Kept apart, they make one rule enforceable:

> Before asserting that something is or isn't implemented, verify against `_contracts/` and the relevant component `specs/` in addition to the code. Code absence alone is not proof something is missing; code presence alone is not proof it matches the spec. State what you checked. If specs and code disagree, report the discrepancy rather than picking a side.

That turns the most common failure into a citation I can check. A skill formalises it, sorting every difference between code and spec into three tiers: they agree; they differ and a journal entry says why; they differ and nothing explains it. Only the third is a finding. An audit that treats every deviation as a bug teaches everyone to stop reading the spec. The skill is forbidden from fixing what it finds.

## The journal comes before the code

A journal entry is written before implementation, in a fixed shape: problem, root cause, design, ambiguity policy, edge cases, downstream contract impact, testing plan, completion criteria. If a section cannot be written, the feature is not understood yet. Entries are superseded, never edited. The reasoning that turned out wrong is what stops a later session proposing the rejected option again.

The mechanics are rigid on purpose, because ambiguity is what makes an agent invent structure. A phase is closed only when a status file exists, and only a dedicated skill produces it. Checked boxes in the progress file are not a close signal. Without that rule an agent decides a phase looks finished and starts a new one.

The .NET backend uses a cheaper form: a YAML intake per task with objective, allowed scope, forbidden scope, contract impact and done criteria. Naming what a change may not touch is more useful than naming what it may.

## Six skills, and none does the next one's job

A feature is not one prompt. It is six named skills, each one stoppable.

1. **Design.** A conversation. It writes no files.
2. **Journal.** Writes the entry. Forbidden from implementing.
3. **Branch.** Marked so the agent cannot start it on its own initiative.
4. **Implement.** A phased plan from the entry. Forbidden from opening a pull request.
5. **Review.** Several agents, not one.
6. **Ship.** Pull request and merge, then it stops.

Between the steps I read, and either approve or send it back. Review findings reopen the journal entry, so the spec is corrected and not patched around.

The design skill is a planning agent whose whole job is to not write code. Its rules are written against agreeable AI:

> Do NOT accept tentative suggestions at face value. … Propose 2–3 approaches with explicit pro/con. Push back on the user's initial preference — be a sparring partner.

An agent that agrees with me is worth much less than one that makes me defend a bad idea for ninety seconds.

## Review by agents I do not trust

The review step is a deterministic JavaScript workflow, not a prompt. It computes which components the diff touches and starts a review agent for each. Every agent answers against a strict JSON schema, validated at the tool layer. A verdict is never parsed out of prose.

The second phase is the point. A verifier agent re-runs only the deterministic tools and compares its count with what the review agent composed. A lower count in the review means the agent dropped findings, and it gets one repair run. A single-agent review cannot catch that about itself. An agent's own report of its work is not evidence, so wherever an agent has authority, I put a cheaper mechanical check behind it.

## Advice and enforcement

Rules in a markdown file are advice. Rules in a hook are enforcement. I use both and I am clear about which is which. This hook intercepts every commit the agent attempts:

```sh
CMD=$(jq -r '.tool_input.command')
if printf '%s' "$CMD" | grep -qE '^[[:space:]]*git[[:space:]]+commit'; then
  "$REPO_ROOT/.venv/bin/ruff" check "$REPO_ROOT" 1>&2 || exit 2
fi
```

If lint fails, the tool call is blocked, not warned about. The deploy build runs the same check, so a bypass only moves the failure later.

Tests get the same suspicion. A test has to be watched failing on the old code before it joins the suite. For features that write prose, a saved input is compared with an answer a person promoted to be the baseline, and a run with no baseline is recorded as untested, not as a pass.

## Where the agent does not decide

- **What a boundary promises.** One contract folder is a read-only mirror of an external backend. The agent may never add a capability that backend does not have.
- **When implementation starts.** The branch step runs only when I invoke it.
- **What reaches a customer.** Automation stops at the merge. Promotion along the release chain is a separate, deliberate human act.
- **Whether a picture is good.** In Content Factory, assembly refuses to run on frames nobody has looked at. The pipeline builds contact sheets and stops.

## The numbers

Counted from the working trees in August 2026.

| Count | What |
| --- | --- |
| 1,628 | journal entries |
| 620 | contract files: 539 in the science lab, 81 in the .NET backend |
| 1,040 | test files across the same two codebases |
| 29 | custom skills in the science lab's repository |
| 4 | MCP servers: work-item tracker, debug bundles, CMS tools, regression-eval runner |

## What it takes, and where it stops

None of this depends on a particular tool. The leverage is the written context an agent reads before it writes, and a team has to write that itself. The smallest useful version: the split between contracts, specs and journals, the rule that a status claim cites what was checked, one hook for the check that matters most, and a mechanical check behind every agent whose word you would otherwise take.

It has a cost. In the mobile product the discipline became the defect: every bug was recorded as a fix, plus a new gate, plus an essay, and none of the three ever retired. That project now has six rules pointed at the harness itself. One of them: a new enforcement layer must be earned by a defect recurring a second time.

Other limits. In the science lab the post-deploy smoke run is report-only, not a hard gate, and the fast suites run on my machine before a push, not in CI yet. Capacitor has no rules file of mine: it is a fork of a 70,000-commit upstream, where the agent's work is comprehension, not authorship. No harness judges taste. Every visual defect Content Factory has had was invisible to the test suite and obvious in a contact sheet.
