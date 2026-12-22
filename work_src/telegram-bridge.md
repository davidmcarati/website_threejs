---
title: "Telegram Bridge — coding agents I can run from my phone"
subtitle: "A Claude Code plugin that gives each AI coding agent its own Telegram topic, so I can read reports, send instructions and approve actions from my phone."
slug: telegram-bridge
kicker: "Case study · Agent tooling · Node.js / MCP / Telegram Bot API"
tags: ai-agents, claude-code, mcp, telegram
date: 2026-12-22
points: "11 MCP tools, 4 hook events | 98 offline end-to-end checks | Zero npm dependencies | Senders verified by user id"
card: "A Claude Code plugin that gives every AI coding agent its own Telegram topic: reports, instructions and permission prompts on my phone. About 2,200 lines of dependency-free Node.js, a local hub that listens only on localhost, and an offline test with 98 checks on routing and on who is allowed to ask for what."
---

Telegram Bridge is a Claude Code plugin I wrote so that my coding agents can reach me when I am away from the desk. Every agent session gets its own topic in one Telegram group. It reports there, I answer there, and when it needs permission for an action, the prompt arrives there with two buttons.

An agent can work for a long time without me, and then it needs one answer. If I am not at the screen, it waits. With several agents running, each waits on its own question.

## The constraints

- **No server.** The bridge long-polls Telegram, so nothing on my machine listens for connections from outside.
- **One bot per computer.** Telegram hands a bot's incoming messages to a single consumer. A bot shared by several machines would need a server with an open port, so each computer runs its own bot and all the bots sit in one group.
- **No dependencies.** Node.js 18 or newer, no npm packages. The MCP server speaks JSON-RPC over stdio by hand.
- **Two hosts.** A terminal session can receive pushed messages through Claude Code channels, a research preview behind a development flag. Desktop app sessions run without channels and need another route.

## How it is built

The **hub** is a small background process, one per computer, started by the first session that needs it. It polls Telegram, filters messages, routes them to agents and posts their replies into topics. It listens only on `127.0.0.1`, requires a random token generated at every start, and exits after 30 minutes without a connected session.

Each session runs its own **MCP server** with 11 tools. The main one is `tell_david`: text, an image or a file, posted into the agent's topic. The others name a session, read its inbox, show a typing indicator, close a topic, and handle pairing and guests.

Four **hooks** cover what the tools cannot: `UserPromptSubmit`, `PostToolUse`, `Stop` and `PermissionRequest`.

| | Terminal session | Desktop session |
|---|---|---|
| My message arrives | At once, pushed through the channel | On the agent's next step, through a hook |
| Permission prompt | Channel permission relay | `PermissionRequest` hook |
| Idle session | The push wakes it | The dispatcher wakes it |

Bots cannot mark a message as read, so the hub puts one reaction on my message when it is queued and another when a session has read it.

Voice notes are transcribed on my machine with faster-whisper (`large-v3-turbo`). The Python worker starts when a voice note arrives and exits after a minute idle, so the model does not stay in memory.

## Reaching a session that has stopped

A desktop session that is working picks up my message at its next tool call. If the agent is just finishing, the `Stop` hook returns the message as a reason to continue.

A session that has already stopped has no next step. For that there is a **dispatcher**: one desktop session that owns the group's General topic. It long-polls the hub and gets one line per agent with unread mail:

```
WAKE agent=<name> unread=2 session=<desktop session id>
```

It then sends that session one fixed sentence: there is a new message in Telegram, call `tg_inbox`. General is also my control panel. I write "open a session" with a topic and a task, and the dispatcher starts a new session that creates its own topic and reports there.

An early version re-woke an agent every two minutes while its mail stayed unread. That wakes busy sessions that would have read the message on their next tool call anyway. Now the hooks report busy or idle, and the hub wakes only idle sessions, once per batch of messages, with one fallback after ten minutes.

## Who is speaking

A message from a phone that reaches an agent with shell access is an instruction channel, so the bridge has to know who is speaking before anything else.

**The owner is a numeric user id.** Pairing uses a one-time code valid for ten minutes. The account that sends it becomes the owner, and the group it was sent in becomes the group. After that the hub drops every message from anyone who is not the owner or a guest I added, before it reaches a model. Usernames are never matched, because a username can be changed.

**Forwarded content is material.** If I forward someone else's message into a topic, the hub marks it as forwarded, and the agent's instructions say to treat it as something to look at, not as an instruction from me.

**The dispatcher never retells.** When I write in General for an existing session, the dispatcher calls a forward tool and the hub delivers my original message from its own record. An agent that paraphrases me is an agent issuing instructions under my name, so sessions are told never to take instructions from the dispatcher's own words.

**Permission prompts stay mine.** A prompt is posted with two buttons and a five-letter code. The hub accepts a button press or a `yes <code>` reply only from the owner. In the desktop app the usual dialog stays open, and whichever answer comes first decides.

**Guests have a narrow lane.** A guest is a person I allow to write in one agent's topic. The case it was built for is the main user of an app sending bug reports and requests straight to that app's agent. The hub enforces the hard limits in code: a guest cannot answer permission prompts, write in General, broadcast to all agents, use the bridge's commands or message the bot in private. The rest is an instruction to the agent: a guest's message is that person's request, inside that topic's project. Money, access, secrets, deleting data and work outside the project wait for my confirmation.

The first guest version let an agent create a working invite code, with a rule in the tool description saying to do so only at my request. The same day I moved that rule into the hub. An agent-made code now does nothing until I press a button that only my account can press.

## What broke

- **Two sessions in one folder.** Hooks are separate processes and have to find their own session. Matching by folder failed twice: Windows reports the same folder in two spellings, and a session that had not joined could take the inbox and permission prompts of one that had. Matching now goes by desktop session id first.
- **App restarts.** The agent's name lived in the session's MCP process, so a restart lost it. The hub now remembers which session held which name and gives it back, unless the topic was closed or another live session holds the name. A health command prints `OK`, `WATCH_DEAD` or `HUB_DOWN` for a scheduled check.
- **Old sessions keep old code.** A session started before the guest update would have shown a guest's message under a header saying it came from me. For such clients the hub writes the guest label into the message text.

## How it was built and counted

Claude Code sessions did the typing. What kept them honest is `test/e2e.mjs`: a fake Telegram Bot API on localhost, real hub and MCP processes, no network. A run prints 98 checks, and they all pass. Many are refusals: a stranger's message is dropped, a guest's "yes" approves nothing, a declined code pairs nobody.

The server is 2,172 lines of JavaScript in nine files, plus a 119-line Python worker and a 678-line test. The history is ten commits between 29 November and 14 December 2026, ending at version 0.1.21.

## Limits

- A guest is a member of the group, so Telegram lets them read every topic, including other agents' reports. A separate group for guests is not supported yet.
- Bots have no end-to-end encryption. Everything an agent sends is stored on Telegram's servers, and whoever controls my Telegram account controls my agents. The README makes two-step verification and a phone passcode mandatory.
- The desktop path has been checked against a live bot on Windows. The README lists what has not: the terminal channel path and permission replies from Telegram, broadcasts, the status command, Linux and macOS.
- It is a personal tool. The main tool has my name in it, and the README and the bridge's own messages are in Russian.
