# Mafia Night: HERE-inspired team edition v4

## Rules
- 2–15 players. 2–7: one Mafia; 8–15: two Mafia.
- No Detective. Doctor present for 3+ players; 2 players have Mafia + Villager.
- Night: Mafia jointly select **one** victim and Doctor chooses **one** person to protect. The town sees only whether both actions are complete, not the targets.
- When both actions complete, the server reveals the outcome. If Doctor protected the victim, no identity is revealed and nobody dies.
- Night timer: 90 seconds maximum; incomplete actions at timeout result in no Mafia kill if no agreed target.
- Day: a centered voting dialog opens for living players. Voting lasts the **full 3 minutes**, even if all players have voted. Highest-voted living player is eliminated; tied highest votes cause no elimination. Players can change their votes before time runs out.
- Private Mafia chat, kill confirmation, optional sounds, mobile-friendly HERE-inspired design.

## Deployment
Upload all project files to GitHub, preserving public/ directory. On Render, build `npm install`, start `npm start`. Run `npm test`.

## Known limitations
2-player Mafia is inherently unbalanced. Rooms are stored in memory and lost on server restart. No authentication or moderation. Browser and multi-client integration testing still required. The invitation sender name is supplied by the link and is not verified. HERE-inspired styling is not an official brand approval.
