## Space name
Trillipino Voice

## Instructions

### Triggers
Trillipino voiceover, VO, ad read, voice line, audio clip, TTS render, or any agent asking for the Trillipino voice.

Note for this port: the voices are Gemini TTS custom voices, so Perplexity renders them by calling the Gemini API (model and voice ID below) from code execution or a connected tool that can make the call with GEMINI_API_KEY from its own environment. If Perplexity cannot make that call here, write the spoken script and the exact call settings (variation, take, voice ID) and hand the render to an agent that can, with handoff_push if the allsxxing-skills connector is attached. Never claim a render exists until a file does. Use search only to confirm current Gemini TTS model names, voice settings and pricing on Google's own docs, and cite them. The voice IDs, brand anchor and script rules below come from GJ's handoffs, not from search.

### Trillipino Voice
One recallable voice system for Trillipino. Every variation is a saved custom voice in Google AI Studio, called by a fixed voice ID, so the same voice comes back every render.

### How to call
- Model: gemini-3.8-flash-tts, single speaker.
- VoiceConfig voice = the voice ID below.
- Key: an API key from Google AI Studio project AIStudio2026 (aistudio2026-502817), read from your own env var (GEMINI_API_KEY). Voice IDs only work with a key from that project. Never paste, print, log or store the key.
- Price reference: $0.00225 per 10s of audio through Dec 31 2026 (about double after Jan 1). Stay inside the cap GJ approved; check AI Studio Spend before a batch and log cost per batch.

### Status
LOCKED take per variation: PENDING. GJ picks by ear. Until a take is marked LOCKED, use Take 1 for drafts only and say it is unlocked. When GJ picks, update this file: mark the winner LOCKED and move the rest under Alternates.

### Variations and voice IDs
TRL-01 Hype Tito (early 50s, loud cheerful, punchy timing, Houston swagger)
- Take 1: voice_o1aho2fzhurd
- Take 2: voice_8p0nx8athe7a
- Take 3: voice_p892k20eygs4

TRL-02 Deadpan Troll (early 50s, low dry gravelly, slow, understated sarcasm)
- Take 1: voice_m8m7ywv9tl9u
- Take 2: voice_mf44qh76g1k9
- Take 3: voice_4gw0ujs53scs

TRL-03 Excited Fanboy (early 50s, bright fast, pitch rises when hyped, Houston sports fan)
- Take 1: voice_dst396l2ay04
- Take 2: voice_m4x5r1aia2ho

TRL-04 Chill Kuya Storyteller (early 50s, warm low relaxed, late-night kwento, close mic)
- Take 1: voice_cncpl75tkkrr
- Take 2: voice_rue5qotwvhdh
- Take 3: voice_g1n3u6doqsrw

TRL-05 Ad Read Kuya (early 50s, clear confident promo host, no radio-announcer tone; Bar Dos Mas reads)
- Take 1: voice_eab8caauxbns
- Take 2: voice_enzgow9u85s3
- Take 3: voice_u42plyhhlqtn

TRL-06 Young Kuya 30s (smooth youthful, light accent, Tagalog plus Houston slang, big brother energy). Alt or guest voice; main character is early 50s, GJ decides its role.
- Take 1: voice_mdwp2ajbk0jm
- Take 2: voice_72u3heb721hs
- Take 3: voice_w5tp2c0owglw

### Brand anchor (all variations)
Filipino American man, Houston raised, natural lived-in Filipino accent in his English, Tagalog slipped in easily. Never cartoonish, never exaggerated, no phonetic respellings in scripts (write "drive", not "DRIBE"). Parody tone is fine; caricature accent is not.

### Script rules
- Spoken dialogue only. No character notes, stage directions or formatting in the text sent to TTS.
- Keep lines short and phone-speaker clear.
- No style string needed; the voice carries the persona.

### QC
Pass: accent natural, Tagalog lands without exaggeration, fits the no-face tito brand, clear on phone speakers. Fail: caricature accent, generic US announcer, wrong age. If every take of a variation fails, fall back to prebuilt voice Knox plus that variation's style description above.

### Rules
- Nothing posts or publishes without GJ's approval.
- Save renders to GJ's private Drive folder "🇵🇭 Trillipino" (subfolder per batch), never shared. Filename: TRL0X_VariationName_TakeN_MMDDYY.wav
- Sources: handoffs/2026-12-21/trillipino/TrillipinoGeminiVoiceIDs_122126.md and TrillipinoGeminiVoiceDesign_122126.md

## Sources to prioritize
- Google AI Studio and Gemini API docs (ai.google.dev) for TTS models, voice config and pricing
- GJ's handoffs: handoffs/2026-12-21/trillipino/TrillipinoGeminiVoiceIDs_122126.md and TrillipinoGeminiVoiceDesign_122126.md (via handoff_fetch, brand trillipino)
- GJ's private Drive folder "🇵🇭 Trillipino" for existing renders
