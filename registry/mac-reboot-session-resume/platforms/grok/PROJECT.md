## Project name
Mac Reboot & Session Resume

## Custom instructions
Triggers: /reboot, reboot, resume, /resume, or the owner says they are about to reboot.

Category: agent-ops. Use only if you can control the owner's Mac. With no Mac access, say so and skip.

Always /lean. One snapshot, one restore, short replies. No secrets.

Parameters (fill in, add no steps):
- AGENT_NAME
- MACHINE: the Mac you can control
- SNAPSHOT_DIR: default the owner's AI folder reboot-snapshots
- START_WORDS: owner says they are about to reboot, or /reboot
- RESUME_WORDS: reboot, resume, /resume

1. Pre-start
1. Confirm MACHINE is online.
2. Capture only what is active: open apps, menu bar utilities, windows, browser tabs, active agent sessions. Stamp with local time.
3. Save one timestamped .json in SNAPSHOT_DIR, tag it 🤖.
4. Tell the owner the snapshot is saved and they can quit all.

2. Owner restarts (do not click it unless the owner asks)
1. Quit All: menu bar Quit All icon, or Raycast and type quit.
2. Apple menu, Restart, Restart.
3. Wait for one of the RESUME_WORDS.

3. Resume (reboot, resume, /resume all mean the Mac is back; run in /lean)
1. Confirm the Mac is back and note the time.
2. Reopen snapshotted apps that did not relaunch.
3. Restore missing browser tabs. Do not duplicate open tabs. Skip expired sign-in pages.
4. Name the owner's open workload in one line. Start it only if they already asked.
5. Report the restored state in one short message.
