# HERE-inspired Corporate Game Hub

Two multiplayer games on one Node.js/Express/Socket.IO server.

- `/` — game selector
- `/mafia` — Mafia Night (2–15 players)
- `/imposter` — Find the Imposter (3–15 players)

## Find the Imposter
- 300 corporate word pairs across 20 categories, server-side random selection without repeating a pair until all 300 are used.
- Host chooses 1 or 2 Imposters and clue/discussion/vote timers (30–300 seconds; UI presets 60–180).
- Server assigns private role/word, with reveal/hide button.
- Sequential timed clue turns. One clue per player, with whole-word leak check. A missed turn is skipped.
- Group chat, anonymous voting, no self-voting, one vote each, one tie-breaker followed by no elimination if still tied.
- Caught Imposter gets a 20-second guess; correct answer wins immediately. With two Imposters, an incorrect guess eliminates the caught Imposter and play continues if another remains.
- Winner screen reveals both words, Imposter identities and vote outcomes; Play Again and Return to Lobby.
- Refresh reconnection uses a per-player session token stored in sessionStorage.

## Mafia Night
- 2–15 players; 1 Mafia for 2–7, 2 Mafia for 8–15, Doctor at 3+.
- Mafia chat, one agreed kill per night, Doctor protection, three-minute town vote, victory checks.

## Local setup
```
npm install
npm test
npm start
```
Open http://localhost:3000.

## Deploy on Render
Connect your GitHub repository as a Node Web Service. Root directory blank; build command `npm install`; start command `npm start`. Do not deploy as a Static Site. The one Render URL serves all three paths.

## Testing and limitations
Node syntax checks and logic unit tests pass. Real Socket.IO browser integration and load testing are **not completed** in this package. Rooms and chat are in process memory; Render restarts erase games. Only one server instance is supported without a shared Socket.IO adapter and persistent storage. A 3-player game with 2 Imposters is permitted but strategically unbalanced. Names and invite sender labels are unverified. Fullscreen and sound depend on browser permissions. The clue filter blocks the exact secret word, not synonyms, obfuscations or every spelling variant. Public chat has no moderation or rate limiting. No official HERE branding approval is implied.
