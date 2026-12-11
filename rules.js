const MIN_PLAYERS = 2;
const MAX_PLAYERS = 15;
function roleCounts(n) {
  if (!Number.isInteger(n) || n < MIN_PLAYERS || n > MAX_PLAYERS) throw new RangeError("Players must be 2 to 15");
  const mafia = n <= 7 ? 1 : 2;
  // At 2-3 players there are not enough seats for both special roles and a Villager.
  const detective = n >= 3 ? 1 : 0;
  const doctor = n >= 4 ? 1 : 0;
  return { Mafia: mafia, Detective: detective, Doctor: doctor, Villager: n - mafia - detective - doctor };
}
function winner(players) {
  const living = players.filter(p => p.alive);
  const mafia = living.filter(p => p.role === "Mafia").length;
  const town = living.length - mafia;
  return mafia === 0 ? "Villagers" : mafia >= town ? "Mafia" : null;
}
function majorityTarget(votes, eligibleIds) {
  const counts = new Map();
  for (const id of votes) if (eligibleIds.has(id)) counts.set(id, (counts.get(id) || 0) + 1);
  let best = null, high = 0, tie = false;
  for (const [id, count] of counts) {
    if (count > high) { best = id; high = count; tie = false; }
    else if (count === high) tie = true;
  }
  return tie ? null : best;
}
function consensusTarget(votes, mafiaIds, eligibleIds) {
  const choices = mafiaIds.map(id => votes.get(id));
  return choices.length && choices.every(id => id && id === choices[0]) && eligibleIds.has(choices[0]) ? choices[0] : null;
}
module.exports = { MIN_PLAYERS, MAX_PLAYERS, roleCounts, winner, majorityTarget, consensusTarget };
