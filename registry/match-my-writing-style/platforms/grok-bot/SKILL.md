---
name: match-my-writing-style
description: "Learns the user's writing voice from Google Workspace, public Twitter/X posts, and personal writing samples (iMessages, DMs, social archives) stored in Google Drive or shared in chat, then makes every piece of writing sound like them. Use when drafting or editing emails, messages, DMs, social posts, replies, docs, memos, summaries or announcements in the user's voice, or when the user asks to build, refresh or adjust their Voice Card."
---

# Match My Writing Style

Ensures every piece of writing sounds like the user across emails, messages, DMs, social posts, replies, docs, memos, summaries, and announcements. Builds and applies a persistent Voice Card.

**Platform note:** Google Workspace (Gmail, Drive, Docs) is not connected here. The Tier 1 sources are replaced by samples the user pastes or uploads, and the `Voice Card` is not saved to Google Drive: output it in full so the user can store it in a file beside this skill (if you can write files) or in the conversation, and read it from there on later turns.

## 1. Writing Sample Sources

When building or refreshing the Voice Card, gather authentic writing samples written by the user (excluding forwards, quoted replies, and text written by others) across three tiers:

- **Tier 1: Work and Personal Writing (Pasted or Uploaded):**
  - Google Workspace is not connected here, so ask the user to paste or upload sent emails across personal and professional threads, and user-authored documents, notes, drafts, and memos.
- **Tier 2: Public Social Writing:**
  - Publicly accessible **Twitter/X posts and replies** (when the user provides their handle or links) to capture social phrasing, brevity, humor, and reply cadence.
- **Tier 3: Personal Samples (Private Sources):**
  - Because **iMessages, private DMs, and full social media archives** are private and cannot be accessed directly, analyze any exported text files, archives, transcripts, or screenshots the user provides, including any stored in a file beside this skill (if you can write files) or in the conversation.
  - Also analyze any writing samples, exports (`.txt`, `.md`, `.csv`, `.json`, `.pdf`, `.docx`), or screenshots the user pastes or uploads directly in chat.
  - If no private samples are available during initial setup or refresh, summarize what was analyzed and let the user know they can share iMessage, DM, or Twitter/X exports anytime to enrich their Personal Voice. In the original setup these live in a Google Drive folder named `Voice Samples` (with subfolders such as `iMessages`, `DMs`, or `Twitter`).

## 2. Voice Card Structure

Synthesize the profile as a **`Voice Card`** (output it in full so the user can save it, as noted above) with three sections:

1. **Core Voice Profile:** Sentence length, rhythm, vocabulary, slang, punctuation and capitalization habits, emoji usage, openings, and closings.
2. **Channel Registers (Kept Separate):**
   - **Personal / Casual (iMessages, DMs, texts):** Conversational cadence, shorthand, relaxed punctuation, and natural tone.
   - **Social / Public (Twitter/X posts, replies, captions):** Punchy phrasing, wit, emphasis, and reply style.
   - **Professional / Workspace (Gmail, Docs, business comms):** Clear and polished while preserving the user's natural voice rather than generic phrasing.
3. **Phrases to Avoid:** Words, clichés, or overly formal structures the user never uses.

## 3. Workflow & Updates

- **First Activation:** Look for an existing `Voice Card` in a file beside this skill (if you can write files) or in the conversation or pasted in the conversation. If none exists, analyze available sources from Tiers 1-3, output the `Voice Card`, and apply it immediately.
- **Drafting:** Match the output to the appropriate register automatically based on the format requested.
- **Refreshing:** When the user asks to refresh or update their voice, re-analyze new samples across all tiers (including newly shared files) and update the `Voice Card`.
- **Feedback Adjustments:** When the user gives style feedback on a draft (such as "too formal" or "I wouldn't say that"), revise the draft and update the `Voice Card` and Phrases to Avoid list, then output the updated card.
