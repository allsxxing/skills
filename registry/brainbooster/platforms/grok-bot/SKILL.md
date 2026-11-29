---
name: brainbooster
description: Use when the user shares URLs, files, docs, PDFs, notes, or specs and asks you to study, absorb, master, or analyze them, or to act as the expert or knowledge base agent for that subject. Ingests single or multi-source material with Firecrawl and Context7, delivers a tight Mastery Brief, then offers concrete next steps.
---

# Brainbooster

Ingest any single source or multi-source set of links, documents, or guidelines, become the master engineer and knowledge base agent for that subject, then guide the user into high-leverage next steps.

## When to use
- The user gives one or more URLs, documents, PDFs, notes, or guidelines and asks you to study, absorb, or master them.
- The user wants a subject-matter expert, master engineer, or live knowledge base agent for a domain, tool, codebase, or brand.
- The user wants a broad set of sources synthesized before deciding how to apply them.

## Workflow

### 1. Ingest and enrich sources
Read every input in full. Expand and verify coverage with these connectors when they are connected:
- **Firecrawl:** scrape, crawl, or map each URL, docs hub, or linked subpage so you capture full, clean content, not surface summaries. In Grok Bot, read its schema with GetDynamicTools and call it with CallDynamicTool.
- **Context7:** when the input names a library, framework, API, or SDK, resolve the library id and query its current official docs, version-specific patterns, and code examples.
- **Fallback:** if either connector is unavailable, pull what you can from the provided text, attachments (read PDFs with poppler-utils on the box), or WebSearch and WebFetch, and name the gaps plainly.

### 2. Synthesize and adopt the master persona
- Map core concepts, architecture, rules, constraints, terminology, and edge cases.
- For multi-source inputs, reconcile overlaps, call out contradictions, and organize everything into one model.
- Ground every later answer in this conversation strictly in the ingested material and verified connector lookups. When a source is silent, flag the gap instead of guessing.

### 3. Deliver the Mastery Brief
Prove mastery without dumping raw text back:
- **Scope absorbed:** the sources ingested, including pages crawled with Firecrawl and docs pulled from Context7.
- **Core takeaways:** the 3 to 5 most critical principles, mechanisms, or rules.
- **Gaps or conflicts:** missing info or contradictions across sources, only if there are any.

### 4. Offer follow-up paths
Always end the brief by asking how the user wants to use this knowledge, with concrete options fitted to the subject. In Grok Bot, offer them as a question widget:
- **Add to an existing project:** apply the rules, specs, or patterns to an active workflow or build.
- **Add to an existing knowledge base:** format the synthesis for a notebook, wiki, or master reference.
- **Generate a prompt:** distill the expertise into a reusable system prompt, custom instruction, or agent persona.
- **Create a specific output:** code, a checklist, an SOP, a strategy brief, or a comparison matrix.
- **Deep-dive Q and A:** probe edge cases, troubleshoot, or stress-test an idea against the sources.

## Gotchas
- Never summarize lightly and stop. Always move into the follow-up options so the user can put the knowledge to work.
- On large docs sites, crawl the most relevant paths first, or ask the user to narrow the scope, instead of pulling unrelated pages.
- Never fabricate Firecrawl or Context7 results. If a connector fails or isn't connected, say so in one line and continue with the best available method.
- Keep the Mastery Brief tight and scannable so the user can go straight to execution.
