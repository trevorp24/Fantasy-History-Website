import Link from "next/link";
import { playoffBrackets } from "@/lib/stats/playoff-brackets.mjs";
import "./brackets.css";
import { loadLeagueData, formatPoints } from "@/lib/data/loadLeague";

export default function HomePage() {
  const data = loadLeagueData();
  const completedSeasons = data.seasons.filter((season) => season.year < 2026 && season.status === "complete");
  const previousSeason = [...completedSeasons].sort((a, b) => b.year - a.year)[0];
  const previousWinner = previousSeason?.teams.find((team) => team.finalPlacement === 1);
  const previousLoser = previousSeason
    ? [...previousSeason.teams]
      .filter((team) => team.finalPlacement !== undefined)
      .sort((a, b) => (b.finalPlacement ?? 0) - (a.finalPlacement ?? 0))[0]
    : undefined;
  const upcomingSeason = data.seasons.find((season) => season.year === 2026);
  const managerById = new Map(data.managers.map((manager) => [manager.id, manager]));
  const teamById = new Map(upcomingSeason?.teams.map((team) => [team.teamId, team]) ?? []);

  const recapWeek = upcomingSeason ? Math.max(0, ...upcomingSeason.matchups.filter((matchup) =>
    matchup.completed || matchup.homeProjectedScore !== undefined || matchup.awayProjectedScore !== undefined
  ).map((matchup) => matchup.week)) : 0;
  const weeklyTotals = recapWeek && upcomingSeason
    ? upcomingSeason.matchups
      .filter((matchup) => matchup.week === recapWeek)
      .flatMap((matchup) => {
        const useFinal = matchup.completed;
        return [
          {
            team: matchup.homeTeamId ? teamById.get(matchup.homeTeamId) : undefined,
            total: useFinal ? matchup.homeScore : matchup.homeProjectedScore,
            projected: !useFinal
          },
          {
            team: matchup.awayTeamId ? teamById.get(matchup.awayTeamId) : undefined,
            total: useFinal ? matchup.awayScore : matchup.awayProjectedScore,
            projected: !useFinal
          }
        ];
      })
      .filter((row): row is { team: NonNullable<typeof row.team>; total: number; projected: boolean } => Boolean(row.team) && row.total !== undefined)
      .sort((a, b) => b.total - a.total)
    : [];
  const highestScorer = weeklyTotals[0];
  const lowestScorer = weeklyTotals[weeklyTotals.length - 1];
  const recapIsProjected = weeklyTotals.length > 0 && weeklyTotals.every((row) => row.projected);
  const recapMatchups = upcomingSeason?.matchups
    .filter((matchup) => recapWeek && matchup.week === recapWeek && matchup.homeTeamId && matchup.awayTeamId)
    .map((matchup) => {
      const home = matchup.homeTeamId ? teamById.get(matchup.homeTeamId) : undefined;
      const away = matchup.awayTeamId ? teamById.get(matchup.awayTeamId) : undefined;
      const homeScore = matchup.completed ? matchup.homeScore : matchup.homeProjectedScore;
      const awayScore = matchup.completed ? matchup.awayScore : matchup.awayProjectedScore;
      const margin = homeScore !== undefined && awayScore !== undefined ? Math.abs(homeScore - awayScore) : undefined;
      return { home, away, homeScore, awayScore, margin };
    })
    .filter((row): row is typeof row & { margin: number; homeScore: number; awayScore: number } => row.margin !== undefined && row.homeScore !== undefined && row.awayScore !== undefined) ?? [];
  const biggestEdge = [...recapMatchups].sort((a, b) => b.margin - a.margin)[0];
  const closestMatchup = [...recapMatchups].sort((a, b) => a.margin - b.margin)[0];
  const managerLabel = (managerId?: string, fallback = "Owner unavailable") => managerId ? managerById.get(managerId)?.displayName ?? fallback : fallback;
  const matchupLabel = (row?: typeof biggestEdge) => row ? `${managerLabel(row.home?.managerId, "Home")} ${formatPoints(row.homeScore)} - ${formatPoints(row.awayScore)} ${managerLabel(row.away?.managerId, "Away")}` : "No matchup yet";


  return (
    <>
      <header className="history-accent">
        <h1>Chudgate 2026</h1>
      </header>
      <div dangerouslySetInnerHTML={{ __html: playoffBrackets(upcomingSeason, managerLabel) }} />
      <section className="grid home-summary">
        <div className="card spotlight-card">
          <div className="stacked-spotlight">
            <div>
              <span className="tag gold">Previous winner</span>
              <h2>{previousWinner?.teamName ?? "Unavailable"}</h2>
              <p>{previousWinner ? `${managerById.get(previousWinner.managerId)?.displayName ?? "Owner unavailable"} won ${previousSeason?.year}.` : "Winner appears when ESPN provides final placements."}</p>
              {previousWinner && <strong>{previousWinner.wins}-{previousWinner.losses}{previousWinner.ties ? `-${previousWinner.ties}` : ""} - {formatPoints(previousWinner.pointsFor)} PF</strong>}
            </div>
            <div>
              <span className="tag red">Previous loser</span>
              <h2>{previousLoser?.teamName ?? "Unavailable"}</h2>
              <p>{previousLoser ? `${managerById.get(previousLoser.managerId)?.displayName ?? "Owner unavailable"} finished ${previousLoser.finalPlacement ?? "last"} in ${previousSeason?.year}.` : "Loser appears when ESPN provides final placements."}</p>
              {previousLoser && <strong>{previousLoser.wins}-{previousLoser.losses}{previousLoser.ties ? `-${previousLoser.ties}` : ""} - {formatPoints(previousLoser.pointsFor)} PF</strong>}
            </div>
          </div>
        </div>



        <div className="card">
          <span className={recapIsProjected ? "tag gold" : "tag green"}>{recapWeek ? `Week ${recapWeek}${recapIsProjected ? " projected" : ""}` : "2026"}</span>
          <h2>Weekly Recap</h2>
          <div className="weekly-recap-grid">
            <span>
              <small>Highest scorer</small>
              <b>{highestScorer ? formatPoints(highestScorer.total) : "-"}</b>
              <strong>{highestScorer ? managerLabel(highestScorer.team.managerId) : "No scores yet"}</strong>
              <em>{highestScorer ? "Manager total" : "Scores appear when ESPN updates."}</em>
            </span>
            <span>
              <small>Lowest scorer</small>
              <b>{lowestScorer ? formatPoints(lowestScorer.total) : "-"}</b>
              <strong>{lowestScorer ? managerLabel(lowestScorer.team.managerId) : "No scores yet"}</strong>
              <em>{lowestScorer ? "Manager total" : "Scores appear when ESPN updates."}</em>
            </span>
            <span>
              <small>{recapIsProjected ? "Biggest projected edge" : "Biggest blowout"}</small>
              <b>{biggestEdge ? formatPoints(biggestEdge.margin) : "-"}</b>
              <strong>{matchupLabel(biggestEdge)}</strong>
              <em>{biggestEdge ? "Manager matchup" : "Scores appear when ESPN updates."}</em>
            </span>
            <span>
              <small>Closest matchup</small>
              <b>{closestMatchup ? formatPoints(closestMatchup.margin) : "-"}</b>
              <strong>{matchupLabel(closestMatchup)}</strong>
              <em>{closestMatchup ? "Manager matchup" : "Scores appear when ESPN updates."}</em>
            </span>
          </div>
        </div>
      </section>

      <section className="section card">
        <div className="row-between">
          <h2>Active Members for 2026</h2>
          <Link className="text-button" href="/managers">Manager history</Link>
        </div>
        <div className="member-grid">
          {upcomingSeason?.teams.map((team) => (
            <div className="member-tile" key={team.teamId}>
              <strong>{managerById.get(team.managerId)?.displayName ?? "Owner unavailable"}</strong>
              <span>{team.teamName}</span>
            </div>
          ))}
        </div>
      </section>



      <section className="section grid cols-2">
        <Link className="card link-card" href="/history">
          <h2>League History</h2>
        </Link>
        <Link className="card link-card" href="/rivalries">
          <h2>Rivalries</h2>
        </Link>
      </section>
    </>
  );
}
