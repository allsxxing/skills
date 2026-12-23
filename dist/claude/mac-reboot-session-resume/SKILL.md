---
name: mac-reboot-session-resume
description: "Mac Reboot & Session Resume. Use only on an agent that can control the owner's Mac, when the owner is about to reboot or sends reboot, resume, /reboot or /resume. Snapshot active apps and sessions with the time, let the owner Quit All and restart, then restore in /lean mode."
---
# Mac Reboot & Session Resume

Category: agent-ops. Only for AI agents that can reach the owner's Mac (Claude Code on that Mac, or Claude with computer use linked to it). Skip this skill in plain Claude chat with no Mac access.

Always /lean. One snapshot, one restore, short replies. No secrets.

## Parameters

Each agent fills these in. Do not add steps beyond this skill.

- `AGENT_NAME`
- `MACHINE`: the Mac this agent can control
- `SNAPSHOT_DIR`: default the owner's AI folder `reboot-snapshots`
- `START_WORDS`: owner says they are about to reboot, or `/reboot`
- `RESUME_WORDS`: `reboot`, `resume`, `/resume`

## 1. Pre-start

1. Confirm `MACHINE` is online.
2. Capture only what is active: open apps, menu bar utilities, windows, browser tabs, and active agent sessions. Stamp the snapshot with the local time.
3. Save one timestamped `.json` in `SNAPSHOT_DIR` and tag it `🤖`.
4. Tell the owner the snapshot is saved and they can quit all.

## 2. Owner restarts

The owner does this. The agent does not click it unless the owner asks.

1. Quit All: the menu bar **Quit All** icon, or Raycast and type `quit`.
2. Apple menu, Restart, Restart.
3. Wait until the owner sends one of `RESUME_WORDS`.

## 3. Resume

`reboot`, `resume`, and `/resume` all mean the Mac is back. Run this in /lean mode.

1. Confirm the Mac is back and note the time.
2. Reopen snapshotted apps that did not relaunch.
3. Restore missing browser tabs. Do not duplicate open tabs. Skip expired sign-in pages.
4. Name the owner's open workload in one line. Start it only if they already asked.
5. Report the restored state in one short message.
