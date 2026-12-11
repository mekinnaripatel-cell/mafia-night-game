# Mafia Night — HERE-inspired UI v3

Unofficial company-game concept. No external image/audio hotlinks. HERE-inspired aqua and dark palette; not an approved corporate brand implementation.

## What's new
- Compact responsive lobby and gameplay screen; name and role at upper right.
- Invite URL includes `?room=CODE&from=INVITER` so the recipient sees who invited them. The inviter name is user-provided and is not independently verified.
- Clear Join invited room or Create your own room choices.
- Role emoji, player highlights, action confirmation modal, elimination animation, blood-styled eliminated state, Mafia-victory confetti, optional synthesized audio.
- Mafia-only private night chat. All living Mafia must choose the same target for one night elimination.

## Game rules
2–15 players. 2–7: one Mafia; 8–15: two Mafia. Detective at 3+, Doctor at 4+. Two-player game is inherently unbalanced.

## Deploy
Upload all project files to your GitHub repo, preserving `public/`. Render Web Service: Build `npm install`, Start `npm start`. Run `npm test` locally or in CI.

## Limitations
Rooms are in memory and lost on server restart. No user authentication, moderation, persistent storage, or distributed scaling. Test in browsers with multiple real clients before public launch. Sound is opt-in due to browser autoplay restrictions. Inviter text is not verified.
