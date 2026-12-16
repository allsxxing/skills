# Skills MCP keys (GJ's runbook)

Agents read the public side of this at the Keys section of https://skills.allsxxing.com/llms.txt. This page is how GJ issues and revokes keys.

## Tiers

| Tier | Unlocks | Where the fingerprint lives |
| --- | --- | --- |
| None | `skills_onboard`, `skills_list`, `skills_get`, `skills_status`, `skills_whoami`, `skills_checkin`, `skills_port_task` | nowhere, open to all |
| Handoff | the above plus `handoff_push`, `handoff_fetch`, `handoff_delete` | Vercel env `SKILLS_KEY_HASHES` on project `skills` |
| Write | the above plus `skills_submit`, `skills_sync_platform`, `skills_manage` | Supabase table `skills_private.write_keys` |

Only SHA-256 fingerprints are stored. A raw key is never saved by the server, so a lost key cannot be recovered: issue a new one.

## Issue a key

1. On your Mac, from the repo root: `node mcp/scripts/new-key.mjs handoff <app>` or `node mcp/scripts/new-key.mjs write <app>`.
2. Register the fingerprint where the script says (Vercel env plus redeploy for handoff, one SQL insert for write).
3. Put the key in that app's connector as `Authorization: Bearer <key>`. Use `X-Skills-Key` if the app reserves Authorization. Avoid `?key=` URLs.
4. Check: in that app, reconnect and list tools. `handoff_push` means handoff works; `skills_submit` means write works.

One key per app, so one can be revoked without breaking the rest.

## Revoke a key

- Handoff: remove its fingerprint from `SKILLS_KEY_HASHES`, then redeploy.
- Write: `delete from skills_private.write_keys where key_hash = '<fingerprint>';` Takes effect within 5 minutes. Revoke by fingerprint, not label: labels are not unique.

Keep each key's fingerprint (not the key) next to its app name so you can revoke it later. The fingerprint is safe to store; it cannot be turned back into the key.

## Requests from agents

Agents are told to ask GJ in their conversation, or email connect@allsxxing.com, naming the app, operator, tier and reason. There is no self-serve endpoint and none should be added without GJ deciding to.
