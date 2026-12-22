---
title: "NOVA — a desktop assistant that keeps its memory at home"
subtitle: "A native Rust assistant with encrypted local memory, a 3D map of what it knows, a local or cloud model behind one trait, and an MCP server with its own sign-in."
slug: nova
kicker: "Case study · Desktop AI assistant · Rust / Bevy / egui / MCP"
tags: rust, ai-assistant, mcp, local-models
date: 2026-12-22
points: "27,323 lines of Rust | 54 MCP tools behind OAuth | AES-256-GCM, OS keychain | Local Gemma or cloud GPT"
card: "A native Rust desktop assistant I wrote for myself. Its memory is encrypted on disk with the key in the OS keychain, and a local or cloud model sits behind one trait. Other assistants reach the same memory through 54 MCP tools, and none of them can delete anything."
---

NOVA is a desktop assistant I wrote for myself in Rust. It is a native window with a chat panel and, behind it, a 3D map of everything the assistant remembers about me. The memory lives in encrypted files on my machine. The model that does the talking is replaceable: Gemma running locally through Ollama, or a GPT model through the OpenAI API.

It exists because the assistant I had been talking to lived in other vendors' chat windows, and each conversation started from a blank page. I had notes exported from those chats, and later the full conversation export. I wanted one place that kept all of it between conversations and let me see what it held.

An earlier attempt, in June 2026, wired together Open WebUI, a Node.js tool server and separate speech services. That folder never got a commit. The version described here was first committed on 19 October 2026.

## Three crates

| Crate | Lines | Job |
|---|---|---|
| `nova-core` | 10,850 | Memory: parsing documents, layers, links, retrieval, prompt assembly, encrypted stores. No HTTP client in its dependencies. |
| `nova-llm` | 870 | Two traits, `ChatModel` and `Embedder`, and two backends. |
| `nova-app` | 12,749 | The window, the chat, the map, the in-chat tools, the MCP server and its sign-in. |

`ChatModel` has four methods: `name`, `check`, `stream` and `converse`. `converse` is `stream` plus tools, and its default implementation ignores the tools, so a model without tool use just answers. Ollama streams one JSON object per line and the OpenAI Responses API streams server-sent events. Both are read from a blocking `ureq` reader, with no async in the model crate. Embeddings stay local (`bge-m3` in Ollama), whichever model is talking.

## A chat window inside a game engine

Bevy draws the map: neurons, synapses, bloom, and a small force layout stepped every frame. egui draws the panels.

- **Bloom on the UI.** egui gets its own camera, created by hand, so the panels are drawn after the bloomed scene and do not glow with it.
- **No async in the frame.** Each chat turn runs on a worker thread: recall, prompt assembly, streaming. It sends tokens over a standard channel and a Bevy system drains the channel once a frame. The only tokio runtime in the process belongs to the MCP server, on its own thread.
- **Markdown.** The first chat panel had hand-written "light markdown". It lasted under nine hours. Replies are now parsed once with `pulldown-cmark` into a block tree in the core crate.
- **Colour emoji.** egui draws fonts in one colour. Each emoji is laid out as an invisible character and a Twemoji picture is painted over it, so wrapping, selection and copying still see the real text.
- **A freeze in the background.** After sitting behind other windows the app stopped responding. The render thread was spinning inside the GPU driver in a vsync'd present. NOVA now presents without vsync and paces itself: 60 frames a second in focus, 30 otherwise.

## The prompt does not move

The system prompt is the stable part: rules, a pinned profile and long reference documents. It is identical between turns, so the model server can cache it. What was recalled for this particular message goes into a note attached to the message itself, next to the question, where a small model is least likely to overlook it.

A reference document over 30,000 characters goes in as a table of contents and its passages arrive through recall, because the local model runs with a 32,768-token window.

## What the model is allowed to do

With the cloud model NOVA has eight function tools: search its memory, search, list, read and grep past conversations, read and rewrite its own self-description, and remember a fact. Web search is the provider's tool, behind a setting. A reply gets at most six tool rounds, and on the last one tools are switched off and it has to answer. No tool opens a file or runs a command. The local model has no tools.

Three rules limit what leaves the machine or changes the assistant:

- Memories marked sensitive (health, family, money) are not sent to the cloud model unless I turn that on. It is off by default, and requests go out with `store: false`.
- Agreements and sensitive facts learned in conversation are saved as candidates. A candidate is used nowhere until I say yes in a list on the toolbar, so stray text cannot quietly become a rule.
- The assistant may rewrite the part of the prompt that describes itself, up to 8,000 characters, with a reason. Every version is kept and I can restore any of them.

Memory, conversations, pictures and embedding caches are sealed with AES-256-GCM. The key is generated on first run and kept in the OS keychain, never on disk. The API key goes to the keychain too.

## Letting other assistants in

The same memory is served over the Model Context Protocol on localhost, built on `rmcp` and `axum`. An outside assistant such as ChatGPT reaches it through a Cloudflare tunnel. It started with four tools on 20 October and has 54 now: search, graph walks, history, diagnostics and patches.

No tool call is answered without a token. I wrote a small OAuth 2.1 authorization server for it: dynamic client registration, authorization code with PKCE, refresh tokens. Approval happens at my desk. The sign-in page asks for a one-time code that only the NOVA window or its terminal shows, valid for ten minutes and five attempts. Tokens are stored as SHA-256 hashes, and deleting one file signs everyone out.

Writes go through patches: all or nothing, with a dry run, an idempotency key, a version check, a journal and rollback. A connection's rights (link, update, delete) are set in a settings file, and "delete" only ever means proposing a removal to me. Removals, merges, the assistant's own rules and anything sensitive become proposals that wait for my yes.

A second port, not reachable through the tunnel, streams which memories an outside assistant is touching, and the window lights those nodes on the map.

## The judge that saved its own echo

After each exchange a local model, constrained to a JSON schema, decides whether I said something worth keeping. The first version read the assistant's whole reply. When the reply retold a memory, the judge took it for news and saved it again, sometimes as a "replacement" that glued two topics together.

The fix was to narrow the input and stop trusting the output:

- Facts come only from my message.
- A replacement must name a memory the judge was shown. One much shorter than what it replaces is kept beside it instead.
- Wording that means "now" marks a lasting state, whatever the model answered.

## Checks

- 76 tests, counted as `#[test]` attributes: 57 integration tests in the core crate, run against temporary directories with test keys, never the OS keychain, and 19 unit tests, seven of them on the OpenAI client.
- `nova --bench` runs scenario files against throwaway copies of the real memory. The scenarios name real memories, so they stay out of the repository.
- `NOVA_DEMO` walks a fixed camera tour of the map, saves screenshots and the average FPS, and quits.
- `--ask`, `--prompt` and `--judge` run a turn, print the exact system prompt, or show what would be remembered, without the window.

The history is 29 commits between 19 October and 7 November 2026, 25 of them in the first three days. Line counts are `wc -l` over every `.rs` file. The 27,323 total includes 2,841 lines of integration tests.

## Limits

- The README still calls it an early stage, and its stack paragraph describes a model host and a coding-tool integration that the code does not contain.
- It has one user. My name is written into the prompts and tool descriptions, and the interface is in Russian only.
- The window and the MCP server each hold their own copy of the memory and notice each other's writes by file modification time. Each store is one sealed JSON document, rewritten whole on every save. There is no file lock.
- There is no CI and no packaged release.
- There is no voice, which the June attempt had.
