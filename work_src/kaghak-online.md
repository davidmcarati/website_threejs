---
title: "Kaghak Online — a text MMO launched in five days"
subtitle: "A browser text MMO in Armenian, built by AI coding agents under written rules: 249 commits from the first mockup to public launch in under five days."
slug: kaghak-online
kicker: "Case study · Agent-built product · TypeScript / Fastify / PostgreSQL"
tags: ai-agents, typescript, postgresql, game-economy
date: 2026-12-22
points: "249 commits to launch | 46 API test files | 34,560 economy variants | 3 security passes"
card: "A browser text MMO set in Yerevan and played in Armenian. I directed AI coding agents under a written rulebook: 249 commits took it from the first mockup to public launch in under five days, with a rule that every player action has an API test."
links: "Play it|https://qaxaq.online/"
---

Kaghak Online (Քաղաք Օնլայն) is a browser text MMO set in Yerevan and played in Armenian. You pick one of two factions, train five attributes, rob players of the other faction, work shifts, walk the city and join a clan. The mechanics follow the classic browser text-MMO genre; the setting, the look, the texts and the economy are its own.

I did not type the code. Claude Code sessions did, several at a time, under a rule file that I kept correcting. The git history starts on 16 December 2026 at 16:52. The game opened to the public on 21 December at 08:00 Yerevan time, 249 commits later. This page is about what kept that speed from producing a game I could not trust.

## What had to hold

- Players take money from each other, so the server decides everything and the client only draws.
- I am the native Armenian speaker here, so I had to be able to edit every game text without a deploy.
- One small web service and one managed PostgreSQL on Render, so every query had to be cheap.
- A launch date fixed on the second day.

## How it is built

The client has no framework and no build step: plain scripts, one file per screen (32 of them), routes by URL hash. At start it asks for `/api/health`, and with no server it shows every screen on invented data. That is how the screens were designed before the server existed.

The server is TypeScript on Fastify, with PostgreSQL through the `postgres` driver: 32 route files and 50 migrations.

- **One player action is one query or one short transaction.** Training a point is a single `UPDATE`. The client sends the value and level it sees, and the statement applies only if the row still holds exactly those and enough cash. A stale or forged request changes nothing.
- **An attack** locks both player rows, computes the fight, then writes both players, the fight and the letters in one statement.
- **Nothing is written on a timer.** Health is stored as a value at a moment and worked out when read.
- **A session is a signed cookie**, checked without a database query.

Every balance number lives in one file, `balance/model.js`, which runs in the browser and in Node. The server imports it and holds no balance numbers of its own. Every game string is registered with a key, an Armenian default and a Russian hint for me. An admin panel edits them live, and the database stores only the changed ones.

## The rule file did the steering

`CLAUDE.md` is read by the agent at the start of every session. It is 290 lines, and 49 commits touched it in a week. Its section on how to work with me has 14 numbered rules. Many record the failure that caused them.

- No change to a mechanic before opening the same screen in the reference game and writing down what is there. It was added after I caught three mismatched mechanics in one day.
- The golden rule, as the file calls it, added on 19 December after a backgammon board was shown to me three times with misplaced checkers. Translated and shortened from Russian:

> Before showing work, write an automatic check with numbers, run it, and show only what passed. A glance at a reduced screenshot is not a check.

The launch plan added the readiness rule: every player action has an API test, and every page gets a browser pass. Those rules produced a folder of checkers: layout overflow at three phone widths, a script that presses every button on every page, a detector for global names declared in two scripts. 37 commit messages carry a "Checked:" list.

A second document records, for each of 63 mechanics, who decided it: the genre, me with a date, or "Claude, without a reference". One section lists every place where the game left the genre without my decision.

## Three decisions

**The fight formula.** I wanted builds to counter each other in a circle: strength beats agility, agility beats mastery, mastery beats defence, defence beats strength. The agent fitted the parameters by search. When the genre's own fight shape was tried on a branch, the strength build won 90–99% of fights, so I kept ours. Our first version had its own flaw: a strong blow was about 26 times an ordinary one, so one blow decided the fight. It was refitted to 1.5 times and three rounds on 18 December.

**House prices.** The day after launch I saw that the price ladder for home buildings, carried over from the genre, ran from 3.6 million to 360 billion, and I could not see where a player would get that money. The agent wrote a simulation that lives a player's days one by one for three kinds of player, from 90 minutes to 12 hours a day, and a sweep that scores 34,560 variants of the money rules against written goals in about eight seconds. With the ladder I approved, the ordinary player finishes the house on day 48, the heavy one on day 24 and the casual one on day 83. Two approved numbers constrain every balance change: level 10 around day 13 and level 20 on day 54.

**Phones.** I had deferred the phone layout. On the night of 20 December an agent ran a read-only readiness audit: 806 clicks over 30 pages with no JavaScript or server errors, and one blocker. On a 375 px screen the average text was 4.5 px, and the audience was coming from Instagram. A one-column layout went in the same night, and the layout check passed 118 page states at 375, 430 and 768 px.

## Security, three passes

The agents reviewed the server and the client three times before launch, and each pass ended in tests. The first added rate limits, strict input schemas on every route, revocable sessions and a whitelist for static files (the deploy config had been publicly readable). Race tests send the same request several times at once and assert that nothing pays twice; they caught two simultaneous exits from the dungeon writing two letters. The second found that chat lines sent in one batch all passed the flood check, so one batch could wipe the chat. The third closed unbounded growth of chat, letters and auction lots.

## The days in commits

| Day | Commits | What landed |
|---|---|---|
| 16 Dec | 4 | Mockups, the balance model, the first server |
| 17 Dec | 157 | Most of the game, from parallel sessions and sub-agents in git worktrees (27 merges); deploy; two security passes |
| 18 Dec | 21 | Fight refit, rewritten texts, 128 API tests passing, a browser pass over 32 pages |
| 19 Dec | 25 | Backgammon against a neural-network bot, forging, an auction |
| 20 Dec | 6 | Audit, phone layout |
| 21 Dec | 56 | 36 before the 08:00 opening, then live fixes |

Counted with `git log --date=short`. Of the repository's 281 commits, 34 are launch posts and plans for social channels. Today 46 API test files hold 184 tests, run against a real temporary PostgreSQL.

## What went wrong and what is not done

- Several sessions shared one working folder. On 19 December a commit swept in another session's unfinished work and was undone. Every push to `main` deploys to production.
- I forgot analytics. It went into the game's own database at 04:48 on launch morning. The next day it showed that many new players never opened the first gift, and the tutorial was reworked to lead them there.
- The test suite takes about eight minutes and has hung on start-up, so "tests before every push" is weaker than it reads.
- Load was measured only locally: 1,000 simulated players, 926 requests a second, 99th percentile 21 ms. Production was not load-tested before launch.
- Open in the balance: lopsided builds win 33–43% against an even one (goal: 40% or more), and the model puts level 10 on day 12, not the approved 13.
- Not built: a clean-up rule for old fights, and payments. The in-game gold counter says the gold has not arrived yet.
