# Mafia Night - HERE-inspired edition

Unofficial company-game concept. No externally hotlinked assets. All sounds are synthesized with the Web Audio API and enabled by user click.

## Player rules
- 2-15 players. 2-7 players: 1 Mafia. 8-15: 2 Mafia.
- Detective: 1 at 3-15 players. Doctor: 1 at 4-15 players. Both cannot fit at 2 players alongside Mafia; 2-player mode has Mafia + Villager.
- Mafia have a private night-only chat. Each living Mafia member proposes one target; **all must agree** for a kill, and the team can kill at most one person per night. Disagreement/no vote = no kill.
- Tied day votes = no elimination. Doctor can protect self.

## Run and deploy
`npm install`, `npm test`, `npm start`. Render: build `npm install`, start `npm start`. Upload all files and public/ to GitHub.

## Limitations
2-player games are inherently unbalanced. Rooms are in memory and disappear on restart. Disconnected players can rejoin with their tab session token. No account identity or moderation. Test with real clients before public launch.
