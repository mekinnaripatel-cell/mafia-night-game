# Mafia Night — 12-player online game

A small real-time multiplayer Mafia game built with HTML, CSS, JavaScript, Node.js, Express and Socket.IO.

## Run locally

1. Install Node.js 18 or newer.
2. Unzip this project and open a terminal in the project folder.
3. Run `npm install`
4. Run `npm start`
5. Open `http://localhost:3000` in your browser.

For a 12-person game on one Wi-Fi network, share the host computer's local network address with the other players.

## Make it playable worldwide

This project needs to be deployed to a public Node.js hosting service that supports WebSockets (for example, Render, Railway, or a VPS). Deploy the project folder, use `npm install` as the build/install command and `npm start` as the start command. Share the public HTTPS URL; the host creates a room and shares its room link.

The server must remain running while a game is in progress. Rooms are held in server memory, so a server restart clears active rooms. For a public launch, add persistent storage, rate limits, moderation/reporting, reconnect handling and stronger anti-cheat protections.

## Rules in this starter version

- Exactly 12 players are required to start.
- Roles: 3 Mafia, 1 Detective, 1 Doctor, 7 Villagers.
- Mafia choose a night target; the majority of submitted Mafia choices wins.
- Detective privately receives whether their chosen target is Mafia.
- Doctor protects one player from the night attack.
- Day voting eliminates the player with the most votes; a tie means no elimination.
- Villagers win when all Mafia are eliminated. Mafia win when they equal or outnumber the other living players.

## Important MVP limitations

This is a starter game, not a production-hardened service. It uses in-memory rooms and simple timers. There is no voice/video chat, text chat, persistent accounts, spectator mode, reconnect recovery, or database. Players should use the same stable server URL for the whole game.
