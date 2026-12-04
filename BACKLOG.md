# Akış backlog

Features agreed with the designer. Phase 6 (store release) waits until asked.

## Open

Nothing agreed is waiting right now.

## Done

### Comment threads (2026-12-04)
From day 7 some clean filler posts carry 2–3 comments (`src/data/comments.json`, generated in `src/data/build.ts`).
When one comment breaks a rule, the right call is to remove only that comment: tap the card or press YORUM,
then SİL next to the comment; the post is approved. Deleting the whole post, approving it as is, or removing a clean
comment is a mistake. Announced in the bulletin as K7.1. `npm run verdicts` lists every thread.

### Radio broadcasts (2026-12-04)
From day 2 the morning opens with the kitchen radio (`src/screens/RadioScreen.tsx`) before the bulletin.
The announcer's text types out letter by letter with 8-bit voice blips (`voice_1..3`, from `scripts/make-sounds.py`)
over a quiet radio march. After the broadcast, "Dünden haberler" reads out the consequences of yesterday's decisions
(`src/data/radio.json`: news gated by flags, plus a line for every account reported the day before).

### Side-character arcs (2026-12-04)
Rıza, Defne and Gece Kuşu each get a small ending from the player's choices about them (`src/data/arcs.json`),
shown under "Onlara ne oldu?" on the ending screen.
