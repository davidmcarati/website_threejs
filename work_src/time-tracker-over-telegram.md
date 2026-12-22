---
title: "Time tracker over Telegram — built by a non-developer"
subtitle: "A person who cannot code sent 76 Telegram messages, as a guest, to an AI coding agent. 41 commits followed, and the risky decisions stayed with me."
slug: time-tracker-over-telegram
kicker: "Case study · Agent-built product · Node.js / Express / MongoDB / PWA"
tags: ai-agents, claude-code, telegram, nodejs, mongodb
date: 2026-12-22
points: "76 guest messages | 48 commits, 41 with a guest | Median reply 1.3 minutes | 23 tests, $7 a month"
card: "A person with no development skills wrote 76 plain messages in a Telegram topic, as a guest, and an AI coding agent turned them into an attendance app for a small team: 41 commits, 23 tests, $7 a month. Deleting data, widening access and two pushes the safety check blocked still came to me."
---

The time tracker is a small attendance app for a team of 10 to 20 people. People record when they arrive and leave, mark days off, and see how far over or under the norm they are for the month.

I started it. From the second evening on, most of what it became was asked for by its main user, who is not a developer, in plain messages in a Telegram chat. An AI coding agent did the engineering. This is about what had to be true before I let someone who cannot read code drive an agent that pushes to production.

## The first two days were mine

I opened the session from Telegram and described the app in voice messages: sign-up by invite only, a monthly balance, a hosting cap of $10 to $12 a month, and a log of who did what to whom. The people using it are not developers, so I asked for mockups before any interface code.

The first commit landed 80 minutes after the first of those messages: server-rendered pages on Express 5 with no front-end framework, three mockup directions and a mix, and 8 tests. A Claude Code session typed it. Three decisions were mine.

- **Database.** The agent proposed SQLite on a persistent disk, the cheapest option. I refused it: I wanted to see usage and resize storage from the hosting dashboard. Postgres came to about $13 to $14 a month, over the cap. The next day I moved the data to a free MongoDB tier I already had, and the bill is one $7 web service.
- **The log.** In Postgres the database itself refused changes to attendance and log rows. MongoDB cannot do that, so the log became a chain. Each entry carries an HMAC-SHA256 over its content and the previous entry's MAC, and each attendance row is signed. A test changes a row and deletes a log entry directly in the database and checks that both are reported.
- **Secrets.** I asked for the superadmin password to be stored as a hash. The hash is made on my computer, and I typed it and the database connection string into the hosting dashboard myself. Neither passed through the agent or the chat.

## The guest lane

On day two I told the agent that the app's main user would send it requests. It checked and reported that the bridge silently dropped every message that was not from my account.

So the guest feature of [Telegram Bridge](/work/telegram-bridge/) was built that afternoon, by a separate agent session, in three commits. A guest is matched by numeric Telegram user id, joins with a one-time code that works for 60 minutes, and can write in one topic. The hub refuses, in code, a guest's answer to a permission prompt, a message in my control topic, a broadcast and the bridge's commands. Of the bridge's 98 offline checks, 31 cover guests.

The rest is an instruction. Every guest message reaches the agent labelled as that person's request, not mine, with the rule attached: money, access, secrets, deleting data and work outside this project wait for my confirmation.

The first guest message arrived that evening. The agent's note that the change was live came six minutes later.

## How a message became a change

Of the guest's 76 messages, 21 carried a picture. The agent answered in the topic, edited, ran the tests, committed, pushed and said what had changed. A push to the main branch is the deploy. The median gap between a guest message and the agent's next reply was 1.3 minutes. On the busiest day the guest sent 45 messages and the agent made 25 commits between 12:23 and 16:02.

What was asked for, from the commit messages: typed time fields instead of one big button, a month view "like a phone calendar", removal of a language nobody would use (293 lines deleted), pop-ups for 17 situations, and a glass look.

One report said a new colleague had signed up and been told something was wrong. The agent found no errors in the server logs, signed up on a local copy without a failure, and asked for a screenshot. It showed the reminder about a forgotten arrival time, on the day that person joined. Now the only pop-up on a person's first day is a welcome, and a test holds that.

## Where it stopped and asked me

**Removing people.** The guest asked to delete people from the lists. The agent changed nothing, said in the topic that this was a question about deleting data, and proposed hiding them instead. My answer, translated:

> We never delete anything from the database. That is the law. If something has to go, set a flag, write it to the action log and stop showing it.

The commit followed three minutes later. Removed people can be brought back.

**Access.** The guest could not make a colleague an admin, because only the superadmin could. The agent called it a question of access rights and asked me. I allowed admins to promote people and kept demotion for the superadmin. Claude Code's own safety check then blocked the push, because the change widened admin rights. The agent did not work around it. I typed the go-ahead myself.

**One real deletion.** I asked for a single exception: remove a stale duplicate account. The agent had no way into the production database and told me not to paste the connection string into the chat. It wrote a start-up block that acted only if the account was already flagged as removed. The safety check blocked that push too. I approved it, it ran once, and the next commit, two minutes later, took the block out.

**Usernames.** The guest asked to make usernames editable, and the agent started building it. I wrote in the topic that a username is a fixed field in this system, and it discarded the uncommitted change. It should have asked first.

## What went wrong

The lunch rule was mine, and I gave it loosely in chat. It took three commits within nine minutes, each one deployed. The tests passed every time, because the agent rewrote them to match its reading of my sentence. Tests keep a rule from breaking later. They do not show it is the right rule.

The glass look took four styling commits. A fifth, 48 minutes after the first, cut the blur back to the menu and the pop-up backdrop, after the guest sent a screenshot of Safari failing on the page. The agent had no Safari to test in.

My first version said a recorded time could not be edited by anyone. In 11 days that rule changed four times, each time at the guest's request. Now everyone can correct their own times for any past day, and each change is logged with the old and the new time.

## The numbers

From `git log`: 48 commits between 6 and 18 December 2026, seven before the guest joined and 41 after. Of those 41, 14 name the guest's request in the message and 16 touch a test file. The suite grew from 8 tests to 23, and all 23 pass.

From the session transcript: 76 distinct guest messages, counted by Telegram message id, and 77 commands that ran the tests.

The app is 3,784 lines of server JavaScript, 546 lines of client CSS and JavaScript, and 512 lines of tests, with two runtime dependencies. It installs to a phone's home screen, and its 19-line service worker caches one offline page and nothing personal.

## Limits

- The guest is a member of my agents' group, and Telegram shows a member every topic. That is fine for someone I trust and not for a customer. A separate group for guests is not supported yet.
- The rule about money, access, secrets and deletion is an instruction to the agent, not code. It held on the requests above, and the safety check held twice on its own. The username request shows that the agent's idea of "inside the project" is wider than mine.
- There is no staging. For some design changes the agent confirmed only that the new stylesheet was being served.
- The README still describes the first version: one button, times nobody can edit, three languages.
- Everything runs through one agent session on my computer. When the computer is off, the guest's messages wait.
