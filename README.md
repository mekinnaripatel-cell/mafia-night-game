# HERE Team Games: complete project

Two Socket.IO browser games on **one Render Web Service**.

- `/` and `/games`: game selection
- `/games/mafia`: Mafia Night (2–15 players)
- `/games/find-the-imposter`: Find the Imposter (3–15 players)

## Find the Imposter
- 300 fun, easy-to-explain word pairs across 20 categories, suitable for international English-speaking groups.
- Secret word and role privately sent to each player.
- **No typed clues or group chat**. Players discuss verbally while a configurable timer runs.
- Anonymous one-vote-per-person voting; one tie-break round, then no elimination if still tied.
- Caught Imposter gets a 20-second guess. Correct guess wins; incorrect guess eliminates the Imposter and continues if another remains.
- Play Again uses a different word pair until the pool is exhausted.

## Mafia Night
- 2–15 players; 1 Mafia for 2–7, 2 for 8–15; Doctor for 3+.
- Private Mafia chat, at most one agreed Mafia kill per night, Doctor protection, town voting.

## Install / Deploy
1. Extract this ZIP.
2. Upload **the contents of the `here-team-games` folder** to your GitHub repository root, keeping `public/` intact. Remove outdated root-level files as needed.
3. Render Web Service: Root Directory blank; Build `npm install`; Start `npm start`.
4. Run `npm test` locally or in CI.

## Known limitations
Rooms are in memory and will be lost on Render restart. No authentication or chat moderation. This version has passed syntax and logic tests but **has not been end-to-end tested with live Socket.IO clients**. 2-player Mafia and 3-player/2-Imposter games are unbalanced. The invitation sender name is supplied by the link and is not verified. HERE-inspired theme is unofficial. The Render hostname itself is not changed by route updates.
