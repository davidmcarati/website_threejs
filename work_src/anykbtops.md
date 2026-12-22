---
title: "AnyKBtoPS — keyboard and mouse beside a real DualSense"
subtitle: "A Windows app that turns keyboard and mouse into a virtual controller for PlayStation Remote Play, while a real DualSense stays connected and untouched."
slug: anykbtops
kicker: "Case study · Windows input · C# / .NET 10"
tags: csharp, dotnet, windows-input, coding-agents
date: 2026-12-22
points: "150 unit tests, all passing | 250 Hz loop, 10 µs P95 idle | No network, no injection | One runtime NuGet package"
card: "A Windows app that turns keyboard and mouse into a virtual controller for PlayStation Remote Play while a real DualSense stays connected and native. Offline, no injection, one runtime dependency, 150 unit tests, and a hardware log that records only what a person observed."
links: "Source on GitHub|https://github.com/davidmcarati/AnyKBtoPS"
---

AnyKBtoPS is a Windows app that turns keyboard and mouse input into a virtual game controller for PlayStation Remote Play through [Chiaki-ng](https://github.com/chiaki-ng/chiaki-ng), an open-source Remote Play client. It exists for one sequence: play with keyboard and mouse, pick up the DualSense when a game needs adaptive triggers or haptics, put it down, keep playing. No mode switch and no reconnect.

It is meant to run on a developer workstation, the kind of machine that holds credentials. A program that sits between a keyboard and a game has to be readable end to end and touch nothing outside its job. So the constraints came before the features.

## The constraints, and what each one ruled out

- **The client stays unmodified.** No DLL or process injection, no reading another process's memory. That rules out patching the client. Input has to arrive as a controller that Windows itself lists.
- **The physical controller is never touched.** No hiding it, no exclusive access, no writing to it. That rules out wrapping the real pad and re-emitting it through a virtual one. The app only watches it.
- **Offline, no elevation, no driver installation.** No sockets, no update check, no telemetry. The app runs as a normal user. The user installs the virtual-controller driver themselves, after checking its signature.
- **No system-wide trust changes.** This ruled out a newer driver that looked better on paper.

## How it is built

```text
Keyboard + mouse -> AnyKBtoPS -> virtual controller --+
                                                      +--> Chiaki-ng -> PlayStation 5
Physical DualSense -----------------------------------+    (direct, untouched)
```

C# on .NET 10 with a WPF interface, in ten projects. Four of them (controller state, analog maths, profiles, mapping) target plain `net10.0` and may not reference Windows APIs, WPF or the driver package, so most of the logic is tested without hardware.

Mouse motion comes from Raw Input, which bypasses Windows pointer acceleration. Keys and mouse buttons come from low-level hooks that exist only while capture is armed. Capture never starts by itself: F8 arms it, Ctrl+Alt+F12 is the emergency release, and a session lock or sleep disarms it. The Windows key is never blocked, and a key-up is blocked only if its key-down was, so other apps never see a stuck key.

A separate thread runs at 250 Hz on a high-resolution waitable timer: read the input frame, evaluate the mapping, arbitrate against the physical pad, submit a report if the state changed. Every path that stops input ends with a neutral report. Game-specific behaviour lives in JSON profiles; three are built in.

## Decisions

### Read the client before writing arbitration

The specification said to check how the client handles two controllers before writing any switching logic. Chiaki-ng's source shows that it already merges every connected pad: buttons are OR-ed, triggers take the maximum, sticks take the larger magnitude. A neutral virtual pad therefore never masks the DualSense. The one case the merge cannot handle is a held virtual value: a virtual trigger parked at 40% means the real one only registers above 40%.

So arbitration is small: the app reads the DualSense's input reports through a shared, read-only handle. When a stick passes 0.35, a trigger passes 0.15 or any button is pressed, the virtual pad goes neutral and held trigger values are cleared. A stick must fall below 60% of its threshold to count as idle again, so drift does not flip the state. Keyboard and mouse resume after 400 ms of pad idle plus one deliberate key press or mouse movement.

### The virtual pad is a DualShock 4, on purpose

The driver, ViGEmBus, can emulate a DualShock 4 or an Xbox 360 pad. A fake DualSense would be worse than either. The client sends adaptive-trigger effects and haptics only to devices with DualSense hardware ids, so an impostor could pull that feedback away from the real pad. "Never impersonate a DualSense" is a hard rule in the repository.

One consequence: the virtual DS4 carries Sony's real vendor and product ids, so the app separates virtual from physical by walking each device's Plug and Play ancestry.

### A retired driver over a self-signed certificate

ViGEmBus is retired upstream. The alternative, HIDMaestro, runs in user mode and offers DualSense profiles, but its installer adds a self-signed certificate to the machine's Trusted Root store. It is rejected until it ships with a properly signed driver. ViGEmBus is accepted with conditions: only the final release, 1.22.0; the installer's signature and SHA-256 checked by hand and recorded; every driver call behind one interface, so the backend can be replaced.

### Mouse speed, not mouse distance

A mouse sets where the camera points. A stick sets how fast it turns. The pipeline converts hand speed, in inches per second, into stick deflection over an averaging window, so the result does not depend on the mouse's polling rate. A test feeds the same hand speed at 125, 1,000 and 8,000 Hz and requires the outputs to agree within 0.05. When the mouse asks for more than full deflection, the app shows a saturation indicator. It does not queue the surplus.

## What the hardware found

The unit tests passed and the first hardware run still failed. Two of the defects from that first day with a real controller:

- An idle Bluetooth DualSense looked "in use" about 300 times a second, so the virtual pad was held neutral. In that report format one byte holds a counter next to two button bits, and the parser read a counter bit as the mute button. The regression test is built from real captured bytes.
- Slow mouse movement made the camera jerk. With a fixed 8 ms window, ticks holding zero counts flipped the output between zero and the anti-deadzone. The window now grows, up to 50 ms, until it holds at least four counts.

## Working with an agent

A coding agent typed the code. What it worked from is in the repository: a specification in 23 sections, one of them addressed to the implementation agent, and an `AGENTS.md` with ten hard rules. Rule 10:

> **No invented APIs, no invented results.** Check library APIs against their source or docs. Never mark a hardware test as passed unless someone observed it.

Every fixed defect has to leave a regression test and a specific preventive rule. There are ten, each dated and tied to a defect that happened. Warnings are build errors. CI runs on Windows with actions pinned to commit hashes, restores packages in locked mode, runs the tests, and fails on any package with a known vulnerability.

The specification also said to stop after the proof of concept until the hardware gate passed. I asked for the full application anyway. That override is written down as a decision record, and the hardware test plan stayed mandatory.

## The numbers

| What | Value | How it was counted |
|---|---|---|
| Commits | 15, 14 of them on one day | `git log` |
| Source | 10,285 lines of C#, 692 of XAML | `wc -l` on tracked files in `src` |
| Unit tests | 150, all passing | ran the suite on a clean copy |
| Runtime packages | 1 | `Directory.Packages.props` |
| Loop processing P50 / P95 / P99 | 5 / 10 / 20 µs at 250 Hz | diagnostics page, idle, mapping not exercised |
| Memory | 158.8 MB, over the 150 MB target | diagnostics page, private bytes |
| Input-to-report latency | not measured | there was no input during that run |

The recorded hardware run: Windows 11, unmodified Chiaki-ng 1.10.1, a DualSense over Bluetooth, Astro's Playroom. Keyboard movement, mouse camera and buttons worked. With the virtual pad connected, the DualSense kept its haptics and adaptive-trigger resistance.

## Limits

- Gyro next to the virtual DS4 was not checked separately. Code reading suggests the virtual pad may compete with the DualSense for motion data, and that risk stays open.
- One configuration is recorded: Bluetooth, DualShock 4 type. USB, the Xbox 360 type and long switching runs have no recorded result.
- Touchpad coordinates and motion sensors are not emulated.
- Idle CPU with the window hidden and hot-path allocations are not measured either.
- There is no release build. Installation is a PowerShell script that builds from source. Checksums and an SBOM are planned, not shipped.
- The driver is a retired kernel-mode component. The interface to replace it exists. A replacement does not.
- The documents lag the code: the README still says gameplay is unverified, and hard rule 1 still says devices are opened only with access mask 0, although the monitor added later opens a shared read handle. Both need reconciling.
