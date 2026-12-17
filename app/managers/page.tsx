import { ManagersTable } from "@/app/managers/ManagersTable";
import { managerSummary } from "@/lib/stats/manager-summary.mjs";
import "./summary.css";
import { loadLeagueData } from "@/lib/data/loadLeague";

export default function ManagersPage() {
  const data = loadLeagueData();
  const activeManagerIds = new Set(data.seasons.find((season) => season.year === 2026)?.teams.map((team) => team.managerId) ?? []);

  const managerRows = data.careerRecords.map((record) => ({
    record,
    ...managerSummary(data.seasons, record.manager.id),
    isActive: activeManagerIds.has(record.manager.id),
    placements: data.seasons.flatMap((season) => {
      const team = season.teams.find((seasonTeam) => seasonTeam.managerId === record.manager.id);
      return team ? [{ year: season.year, placement: team.finalPlacement || undefined, teamName: team.teamName }] : [];
    })
  }));

  return (
    <>
      <header className="page-header history-accent">
        <h1>Manager Stats</h1>
      </header>
      <section className="card">
        <ManagersTable rows={managerRows} />
      </section>
    </>
  );
}
