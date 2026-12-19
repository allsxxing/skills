---
name: onboard-bardosmas-email
description: Guides Bar Dos Mas shared email onboarding in desktop Gmail, including Bar Dos Mas label filter, Send Mail As aliases rsvp@bardosmas.co, hola@bardosmas.co, hola@dosmas.co via smtp.gmail.com username hola@dosmas.co, reply same address, and sender verification test. Use for Bar Dos Mas email setup or troubleshooting.
metadata:
  organization: "Bar Dos Mas"
  target_site: "mail.google.com"
  version: "1.0"
---

## Grok Bot notes

This copy runs in Grok Bot as a skill. Tool names below (fx_*, skills_*, leagueloom___, Firecrawl, Context7) work only if that connector is connected here. If one is missing, say so in one line and never fake its result.

# Bar Dos Mas Gmail Onboarding

## Safety
- Never ask for the Gmail_SendMailAs App Password in chat. User pastes it from Proton Pass directly into Gmail only.
- Never change hola@dosmas.co main Google password. That revokes team App Passwords.
- Stay scoped to mail.google.com and groups.google.com.
- Pause at every human gate for user review.

## Preflight
- Desktop Gmail open and signed in.
- Proton Pass invite accepted, Gmail_SendMailAs item ready.
- Confirm authorized aliases: rsvp@bardosmas.co, hola@bardosmas.co, hola@dosmas.co, or confirmed subset.

## Phase 1, label filter
- Gmail search options, Has the words: to:(rsvp@bardosmas.co OR hola@bardosmas.co OR hola@dosmas.co)
- Create filter.
- Skip Inbox unchecked. Apply label Bar Dos Mas checked. Never send to Spam checked.
- Human gate confirm, then Create filter.

## Phase 2, Send Mail As per alias
- Settings, See all settings, Accounts and Import.
- For each alias: Add another email address, Name Bar Dos Mas, email alias, Treat as alias unchecked, Next Step.
- SMTP server smtp.gmail.com, port 587 TLS, fallback 465 SSL.
- Username always hola@dosmas.co, never rsvp or hola@bardosmas.co.
- Human gate: user pastes App Password from Proton Pass, spaces removed, clicks Add Account.
- Verify ownership from Gmail confirmation email or Google Groups.
- Repeat for every authorized alias. Gmail has no wildcard aliases.
- Set When replying to a message: Reply from the same address the message was sent to.

## Phase 3, verification test
- Compose from rsvp@bardosmas.co to user personal Gmail.
- Subject: Bar Dos Mas - Send As Test. Body: Testing outgoing sender header.
- Human gate confirm From alias before Send.
- Pass: From header shows rsvp@bardosmas.co.
- Fail rewritten to hola@dosmas.co: admin must pre-verify the Google Group inside hola@dosmas.co Send mail as settings first.

## Daily playbook
- Mobile Gmail aliases appear after force close and reopen.
- Claim in Google Groups before replying to RSVP.
- Reply All CC group so teammates see reply.
- Mark complete in Google Groups when finished.
- Auth error 535: username hola@dosmas.co, strip password spaces, port 587 TLS.
- Missing group mail: Google Groups subscription Each email.
