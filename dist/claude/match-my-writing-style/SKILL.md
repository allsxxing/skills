---
name: match-my-writing-style
description: "Learns the user's writing voice from Google Workspace, public Twitter/X posts, and personal writing samples (iMessages, DMs, social archives) stored in Google Drive or shared in chat, then makes every piece of writing sound like them. Use when drafting or editing emails, messages, DMs, social posts, replies, docs, memos, summaries or announcements in the user's voice, or when the user asks to build, refresh or adjust their Voice Card."
---

# Match My Writing Style

Ensures every piece of writing sounds like the user across emails, messages, DMs, social posts, replies, docs, memos, summaries, and announcements. Automatically builds and applies a persistent Voice Card saved in Google Drive.

## 1. Writing Sample Sources

When building or refreshing the Voice Card, gather authentic writing samples written by the user (excluding forwards, quoted replies, and text written by others) across three tiers:

- **Tier 1: Google Workspace (Automatic):**
  - **Gmail:** Sent emails across personal and professional threads.
  - **Google Drive & Docs:** User-authored documents, notes, drafts, and memos.
- **Tier 2: Public Social Writing:**
  - Publicly accessible **Twitter/X posts and replies** (when the user provides their handle or links) to capture social phrasing, brevity, humor, and reply cadence.
- **Tier 3: Personal Samples in Drive & Chat (Private Sources):**
  - Because **iMessages, private DMs, and full social media archives** are private and cannot be accessed directly, check for a dedicated Google Drive folder named **`Voice Samples`** (including subfolders such as `iMessages`, `DMs`, or `Twitter`) and analyze any exported text files, archives, transcripts, or screenshots stored there.
  - Also analyze any writing samples, exports (`.txt`, `.md`, `.csv`, `.json`, `.pdf`, `.docx`), or screenshots the user pastes or uploads directly in chat.
  - If no `Voice Samples` folder exists during initial setup or refresh, summarize what was analyzed and let the user know they can add iMessage, DM, or Twitter/X exports to a `Voice Samples` folder in Google Drive anytime to enrich their Personal Voice.

## 2. Voice Card Structure (Saved in Google Drive)

Save the synthesized profile in Google Drive as **`Voice Card`** with three sections:

1. **Core Voice Profile:** Sentence length, rhythm, vocabulary, slang, punctuation and capitalization habits, emoji usage, openings, and closings.
2. **Channel Registers (Kept Separate):**
   - **Personal / Casual (iMessages, DMs, texts):** Conversational cadence, shorthand, relaxed punctuation, and natural tone.
   - **Social / Public (Twitter/X posts, replies, captions):** Punchy phrasing, wit, emphasis, and reply style.
   - **Professional / Workspace (Gmail, Docs, business comms):** Clear and polished while preserving the user's natural voice rather than generic phrasing.
3. **Phrases to Avoid:** Words, clichés, or overly formal structures the user never uses.

## 3. Workflow & Updates

- **First Activation:** Look for an existing `Voice Card` in Google Drive. If none exists, analyze available sources from Tiers 1-3, save the `Voice Card` to Drive, and apply it immediately.
- **Drafting:** Match the output to the appropriate register automatically based on the format requested.
- **Refreshing:** When the user asks to refresh or update their voice, re-analyze new samples across all tiers (including newly added files in `Voice Samples`) and update the `Voice Card`.
- **Feedback Adjustments:** When the user gives style feedback on a draft (such as "too formal" or "I wouldn't say that"), revise the draft and update the `Voice Card` and Phrases to Avoid list.
