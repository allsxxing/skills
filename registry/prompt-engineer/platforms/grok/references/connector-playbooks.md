# Connector and Tool Playbooks

GJ's priority connectors and tools. Use these notes when a prompt or agent task touches one of them. Docs last verified 2026-12-19 CT; re-verify changeable flags and UI paths before relying on them.

General prompt pattern for connector tasks: name the connector and account, state the exact resource (project, repo, site, mailbox), state read vs. write, require verification of the result from the tool's own output, and stop before irreversible actions (deletes, sends, publishes, payments) unless approved.

## 1. Cloudflare (Workers, Pages, D1, DNS, ase-mem0-mcp)

- Use for Workers, static assets/Pages, D1 databases, and DNS for GJ's domains.
- `ase-mem0-mcp` is GJ's own mem0 Cloudflare worker. Keep it; never replace it with a Mem0 cloud API key.
- Do not remove or flag leftover Resend env vars on the fantasyx-mcp Vercel project (related standing rule).
- Prompt tips: name the account, worker/project, and environment; ask for wrangler commands only when code work is requested; verify deploys with the deployment URL or dashboard.
- Docs: https://developers.cloudflare.com/workers/ , https://developers.cloudflare.com/d1/ , https://developers.cloudflare.com/dns/ . Context7: /llmstxt/developers_cloudflare_workers_llms-full_txt

## 2. Vercel (Next.js, Blob, MCP)

- Next.js deployments, preview and production URLs, environment variables.
- Vercel Blob backs the private handoff store used by handoff_push / handoff_fetch on the allsxxing Skills MCP.
- Prompt tips: name the project and team; distinguish preview vs. production; never print secret values.
- Docs: https://vercel.com/docs/frameworks/full-stack/nextjs , https://vercel.com/docs/vercel-blob , https://vercel.com/docs/agent-resources/vercel-mcp . Context7: /websites/vercel

## 3. Firecrawl (search, scrape, crawl, map, deep research)

- Scrape: one URL as markdown, HTML, or JSON. Map: list a site's URLs. Crawl: follow links across a site. Search: web results with content. Deep research is documented as a use case.
- Prompt tips: state the target URLs or domain, the output format, and page limits; ask for source URLs with every extracted fact.
- Docs: https://docs.firecrawl.dev/introduction , https://docs.firecrawl.dev/features/map , https://docs.firecrawl.dev/features/crawl , https://docs.firecrawl.dev/use-cases/deep-research . Context7: /firecrawl/firecrawl-docs

## 4. GitHub (allsxxing/skills, repos, PRs, Actions)

- `allsxxing/skills` is the skills registry behind the allsxxing Skills MCP; update skills with skills_submit rather than hand edits when possible.
- PRs: check status checks before merge; GJ's standing rule is to merge once checks are green and report the merge commit.
- Prompt tips: name owner/repo, branch, and PR number; require the check results in the report.
- Docs: https://docs.github.com/en/pull-requests , https://docs.github.com/en/actions . Context7: /github/docs

## 5. Zoho MCP (Zoho Mail, Zoho Invoice, Zoho Payments)

- Zoho MCP is Zoho's remote MCP server for AI agents; its supported services list includes Mail, Invoice, and Payments.
- Zoho Mail API uses OAuth tokens and region-specific data centers.
- Prompt tips: name which Zoho app and account; drafts only for email unless GJ approves the send; never send invoices, record payments, or issue refunds without explicit approval.
- Docs: https://www.zoho.com/mcp/ , https://www.zoho.com/mcp/services/zoho-services.html , https://www.zoho.com/mail/help/api/getting-started-with-api.html , https://www.zoho.com/invoice/api (listed by search; page returned 403 to automated fetch), https://www.zoho.com/us/payments/developerdocs/

## 6. Framer (sites, CMS, MCP)

- Framer MCP lets connected AI tools create and edit pages across breakpoints, manage CMS collections and items, review SEO, and work on a branch for review before merge or publish.
- GJ manages sites through his primary email login; prefer that account.
- Prompt tips: name the site/project; make changes on a branch; never publish without approval.
- Docs: https://www.framer.com/mcp/ , https://www.framer.com/help/articles/what-you-can-do-with-framer-mcp/ , https://www.framer.com/developers/cms . Context7: /websites/framer_developers_server-api-reference

## 7. GIPHY (uploads, tags, channels)

- Upload on desktop: Create > Use Upload; add up to 20 comma-separated tags, a source URL, and Public or Private visibility; bulk uploads share the Add Info settings.
- Creator/brand channels exist; apply through GIPHY's creator channel process.
- GJ has a dedicated GIPHY Desk bot; route expert GIPHY work there.
- Prompt tips: generate tag lists (max 20), title, and source URL alongside upload instructions.
- Docs: https://support.giphy.com/hc/en-us/articles/360019977552-How-to-Upload , https://support.giphy.com/hc/en-us/articles/4405176151834-Content-Tagging-Guidelines , https://support.giphy.com/hc/en-us/articles/4631422637082-Apply-for-a-Creator-Channel

## 8. Google AI Studio and Google Flow

- AI Studio: Playground for prompts and models, Build mode for apps, API keys and billing.
- Flow: Veo video generation from text, frames, ingredients, and @characters.
- See `platform-notes.md` for prompting details and docs: https://aistudio.google.com/docs/ai-studio , https://support.google.com/flow/answer/16353334 , https://deepmind.google/models/veo/prompt-guide/

## 9. Meta Muse / Meta AI

- Editable files: Soul.md (behavior), Memory.md (facts), Identity.md (name, avatar, vibe) under Assistant icon > Identity. Skills are built-in by Meta.
- Any append for Muse gets the provenance header; append, never overwrite.
- Docs: https://www.meta.com/help/superintelligence/2225571704857152/ , https://www.meta.com/help/superintelligence/2797651547267109/

## 10. PastePal (Mac, iPhone, iCloud sync)

- Syncs through GJ's own iCloud account. Turn on: Settings > Sync > Enable iCloud Sync on each device; same Apple ID everywhere. Keep PastePal running on the Mac.
- Universal Keyboard is GJ's iPhone keyboard for PastePal.
- **Hard rule: NEVER use PastePal's "Clean up" button; it wipes all uncategorized clips, and GJ wants recent uncategorized clips kept.**
- GJ reports sync is often broken: items stay in Mac collections but sometimes do not show on his iPhones. Troubleshoot per the official checklist (wait, Low Power Mode, iCloud status, VPN).
- Docs: https://docs.indiegoodies.com/pastepal/tutorials/sync-devices , https://docs.indiegoodies.com/pastepal/Mac/icloud-sync

## 11. Real Sports (GJ's "Realapp" tracker)

- Real Sports is a social sports data platform (live plays, player performances, polls, collections). GJ tracks sports betting picks on it, and Slip Logger adds placed-slip legs to the Real tracker.
- **Domain check:** https://www.realapp.com/ is "Real Sports App". https://realapp.io/ is an unrelated drone simulator site. Use realapp.com for Real Sports.
- Prompt tips: name the sport, player/team, market, line, and odds for each leg; keep legs in slip order.
- Docs: https://docs.realapp.link/basics/faqs
