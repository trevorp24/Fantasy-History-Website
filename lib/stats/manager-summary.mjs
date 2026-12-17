export function managerSummary(seasons, id) {
  const years = [];
  const honors = [];
  const players = new Map();
  for (const season of [...seasons].sort((a,b) => a.year - b.year)) {
    const team = season.teams.find(t => t.managerId === id);
    if (!team) continue;
    const year = season.year;
    const range = years.at(-1);
    if (range && range.end + 1 === year) range.end = year;
    else years.push({ start: year, end: year });
    const marker = team.finalPlacement === 1 ? "🏆" : team.finalPlacement === season.teams.length ? "💩" : "";
    if (marker) honors.push(marker + " ’" + String(year).slice(-2));
    for (const pick of season.draftPicks) {
      if (pick.managerId !== id) continue;
      const name = pick.playerName?.trim();
      if (!name || /^(TBD|Player (Unknown|\d+))$/i.test(name)) continue;
      const key = pick.playerId || name.toLowerCase();
      const player = players.get(key) ?? { name, years: [] };
      if (!player.years.includes(year)) player.years.push(year);
      players.set(key, player);
    }
  }
  const picks = [...players.values()];
  const max = Math.max(2, ...picks.map(p => p.years.length));
  return {
    activeYears: years.map(({start,end}) => start === end ? String(start) : start + "–" + String(end).slice(-2)).join(", ") || "-",
    honors,
    favorites: picks.filter(p => p.years.length === max).sort((a,b) => a.name.localeCompare(b.name))
  };
}
