const escapeText = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function playoffBrackets(season, managerName) {
  if (!season) return "";
  const teams = new Map(season.teams.map(team => [team.teamId, team]));
  function side(game, key) {
    const team = teams.get(game[key + "TeamId"]);
    const score = game[key + "Score"];
    const won = team && game.winnerManagerId === team.managerId;
    const points = (game.completed || game.winnerManagerId) && Number.isFinite(score) ? score.toFixed(2) : "";
    return `<div class="bracket-side${won ? " advanced" : ""}">
      <b>${escapeText(team?.playoffSeed || "-")}</b>
      <div><strong>${team ? escapeText(managerName(team.managerId)) : "TBD"}</strong>
      <small>${escapeText(team?.teamName ?? "")}</small></div>
      <strong>${points}</strong></div>`;
  }
  function bracket(title, tier, rounds) {
    const columns = rounds.map((round, index) => {
      const week = 15 + index;
      const games = season.matchups.filter(g => g.week === week && g.playoffTier === tier);
      const pairs = games.map(g => `<div class="bracket-pair">${side(g,"home")}${side(g,"away")}</div>`).join("");
      return `<section><h3>${round} <small>Week ${week}</small></h3>
        <div class="bracket-games">${pairs || '<span class="bracket-wait">Awaiting matchups</span>'}</div></section>`;
    }).join("");
    return `<article class="bracket"><h2>${title}</h2><div class="bracket-rounds">${columns}</div></article>`;
  }
  return `<section class="playoffs">
    ${bracket("Winners Bracket", "WINNERS_BRACKET", ["Quarterfinals","Semifinals","Championship"])}
    ${bracket("Losers Bracket", "LOSERS_CONSOLATION_LADDER", ["Ladder round 1","Ladder round 2","Ladder round 3"])}
  </section>`;
}
