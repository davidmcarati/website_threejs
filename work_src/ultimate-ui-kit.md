---
title: "David's Ultimate UI Kit — the first two ideas are rejected"
subtitle: "A gated process and a layout lint for game UI built with AI agents: the agent generates wide and measures, a human art director decides, every call is logged."
slug: ultimate-ui-kit
kicker: "Case study · AI-assisted design · Process / Python / Claude Code"
tags: ai-agents, game-ui, design-process, python
date: 2026-12-22
points: "41 named tests | 122 build screens linted | 79,000 words of research | 2 pilots, no DNA file yet"
card: "A process for getting game UI out of AI agents that does not look like every other AI-made game. The agent generates wide and measures; I decide at eight gates. On the first pilot the lint read 122 screens of the build and found near-miss alignment on 86 of them."
---

The game interfaces I got from coding agents kept coming back as the same thing: a web dashboard in a pixel-art skin. This kit is my answer to that. It is a written process that an agent and I walk through together, plus a Python lint that measures layouts. It is not a component library. A library is a frozen set of defaults, and it would only replace the model's sameness with my own sameness across my games.

## The sameness was in the structure

It started with a screenshot of a friend's AI-assisted game. Its interface made many of the same choices as the airline management game I was building, although the two share no art. An agent listed 14 web patterns in the friend's screen, among them a header KPI strip, a card grid, filter chips and map pins. Then it audited ten screenshots of my own build against that list. The verdict was about 14 of 14.

The cause was easy to see once it was written down. My art direction document had dozens of rules for props, people, light and shadow. It had two for the interface, both about surface: icon style and panel material. Nothing governed structure, so structure fell to the model's default, and a model's default for "UI" is a web page.

I then had the agent research why. The repository holds 13 studies, about 79,000 words. The main one marks each claim as read at the source, seen secondhand, or only observed. Three conclusions shaped the kit:

- Sameness is the expected output of a system that samples the most probable answer. Every axis the brief leaves blank is filled with the mean. The research cites work showing that different models converge on the same answers, so switching models is not a fix.
- Ban lists are a treadmill. Ban purple gradients and you get cream and terracotta. A decision has to be caused by something outside the UI: the game's world, its core loop, a declared constraint.
- In pixel art, most craft steps (grid, palette, line cleanup, outlines) are deterministic and checkable. A language model should run those tools, not place pixels by reasoning.

## What the agent does and what I decide

The process has nine stages, from intake to retrospective. The first eight end in a gate.

| Role | Who | Does |
|---|---|---|
| Art director | me | picks between variants, approves gates, gives a reason. Never pushes pixels |
| Designer | agent | researches, generates wide, draws the mockups |
| Critic | a separate agent with a fresh context | attacks every proposal before I see it |
| Builder and QA | agent and scripts | mockup generators, manifests, checks |

There are 14 laws. Four of them do most of the work:

- **The first idea is rejected, and so is the second.** For each major decision the agent lists 8 to 12 options, each with an estimated probability. The most probable go into a Floor Register and may not be offered. On the second pilot, a multiplayer hangout game, the floor has five entries. The top one, at about 45%, is the white speech bubbles, bottom chat bar and corner money counter of older social games.
- **Three to five variants at a gate, measurably different.** Any two must take different positions on at least 3 of 11 axes, such as where information lives, density, friction and navigation. Variants that differ only in colour or material count as one.
- **Picture before code.** Every moment exists as a full-frame mockup at the base resolution before any UI code is written.
- **Clarity has a veto.** Distinctiveness never beats readability or input conventions. Esc still backs out.

Claude Code sessions wrote the research, the maps, the direction cards and the mockup scripts. What keeps them honest is the Critic and the record. In one round the Critic caught two frames that repeated a rejected round and three errors about the game's own facts. In another it dropped a direction as a floor idea in disguise. Every gate answer goes into a decision log with the options considered and, where I gave one, my reason: 34 entries across the two pilots. On the second pilot I answered every gate over Telegram, relayed into the agent's session.

## Measured, not eyeballed

The mockups are composed by Python scripts with Pillow rather than generated as images by a model. A script knows where it put everything, so each picture is saved with a JSON manifest: every element's box in reference pixels, its kind, its text, what its icon means, its button look and role. The game build dumps the same format from its smoke run. `tools/coreux_lint.py`, 404 lines of standard-library Python, reads both, so a build can be compared with its mockup in numbers.

The lint checks grid, near-miss alignment, spacing, collisions, text and icon budgets, button grammar and information forms. On the first pilot it read 122 screens of the existing build. It found edges that miss each other by one to four pixels on 86 of them, and more than three text styles on 58. Three lines from its reports:

```
T38a icon `close` means 4 things: close a window, goal not met, quit the game, stay (cancel leaving)
T39  button look `Gold` carries 4 roles: commit, navigate, selected tab, speed button pressed
T30  text inset from its panel: 24px (why.text) vs 26px (goals.header.text)
```

A model places each element on its own, with no system behind it, and nobody notices a two-pixel difference until it is counted.

The numbers also settle arguments. On the second pilot a crowd frame carried 24 words of UI against a budget of 12. I called it a mess. The next mockup kept names only for friends and people nearby, and the lint read 4.

The kit names 41 tests. The lint runs 12 of them, fully or in part. The rest are procedures for an agent or a person, such as redrawing a screen as grey boxes to see whether it is a dashboard.

## Rules that came from a rejection

The pipeline is at v0.4 after three commits, and its biggest changes are things I refused.

- **Core-UX first.** The agent's first map of the airline game started from event screens. I rejected it: events are not the skeleton the player lives in. Stage 1 now maps the constant frame, the places and paths, and the input cost of the most frequent actions. Events became load tests.
- **Presentation first.** The first round of directions was four UI skins over the same top-down camera. I saw nothing radical in them. Stage 3 now starts by deciding what the screen is, and directions that keep the camera and composition count as one.

## What did not work

On the first pilot I rejected four rounds of directions in a row: four skins, five whole-screen metaphors, three directions built from a board of 24 reference mechanisms, and three from a study of 65 art-house games. The process was doing what it was built to do, producing divergence, on the wrong axis.

The problem was never the look. Playtesters could not tell where the money went. Flights paid on landing, so cash rose all day. Fixed costs fell in one lump at night. The route card counted only the lease. Once I said that, in a voice note, the work turned to interaction and decisions started to stick: the day's money as a notebook that shows tonight's bills from the morning, a plane's day as a strip of draggable trips.

The pipeline document still has no step that starts from what playtesters failed to understand. That is a gap in the kit, not in the agent.

## Limits

- Neither pilot has reached Stage 4, so no game has a written design DNA yet, and no screen has gone through every gate.
- Still unwritten: the direction card and DNA templates, fixed prompts for the Critic and the blind reviewer, and the lints for web tells and DNA conformance.
- Contrast, icon recognition and emphasis need the rendered pixels and a reviewer. They are specified, not automated.
- The outside-view tests compare a screen against other games. The screenshot corpus for that has not been assembled.

The next stage on the second pilot is its DNA file, starting from the combination of four directions I approved.
