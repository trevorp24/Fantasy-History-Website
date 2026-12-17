import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, BarChart3, BookOpen, CalendarDays, ChevronDown, ClipboardList, Home, Search, Swords, Trophy, Users } from "lucide-react";
import { ThemeToggle } from "@/app/components/ThemeToggle";
import { loadLeagueData } from "@/lib/data/loadLeague";
import packageJson from "@/package.json";
import "./globals.css";

function lastUpdatedLabel() {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short"
  }).format(new Date());
}

export const metadata: Metadata = {
  title: "Chudgate League Archive",
  description: "Fantasy football history, records, rivalries, manager profiles, and draft archive for Chudgate."
};

const nav = [
  { group: "2026 Season" },
  { href: "/", label: "Home", icon: Home },
  { href: "/current-season", label: "Current Season", icon: BarChart3 },
  { href: "/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/trades", label: "Roster Moves", icon: ArrowLeftRight },
  { divider: true },
  { group: "League Archive" },
  { href: "/history", label: "League History", icon: BookOpen },
  { href: "/managers", label: "Manager Stats", icon: Users },
  { href: "/records", label: "Awards", icon: Trophy },
  { href: "/rivalries", label: "Rivalries", icon: Swords },
  { href: "/drafts", label: "Drafts", icon: ClipboardList },
  { href: "/player-lookup", label: "Player Lookup", icon: Search }
];

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const data = loadLeagueData();
  const lastUpdated = lastUpdatedLabel();
  const managerById = new Map(data.managers.map((manager) => [manager.id, manager.displayName]));
  const championBanners = data.seasons
    .filter((season) => season.year === 2026 || season.status === "complete")
    .sort((a, b) => a.year - b.year)
    .flatMap((season) => {
      const final = season.matchups.find(game => game.week === 17 && game.playoffTier === "WINNERS_BRACKET");
      const winner = season.teams.find(team => season.year === 2026
        ? team.managerId === final?.winnerManagerId
        : team.finalPlacement === 1);
      return winner || season.year === 2026 ? [{ season: season.year, winner }] : [];
    });

  return (
    <html lang="en">
      <body>
        <div className="shell">
          <aside className="sidebar">
            <Link className="brand" href="/">
              <span className="brand-mark">C</span>
              <span>
                <strong>Chudgate</strong>
                <small>Fantasy Football League</small>
              </span>
            </Link>
            <details className="nav-menu" open>
              <summary>
                <span>Pages</span>
                <ChevronDown aria-hidden size={17} />
              </summary>
              <nav aria-label="Primary">
                {nav.map((item, index) => {
                  if ("divider" in item) return <span className="nav-divider" aria-hidden="true" key={`divider-${index}`} />;
                  if ("group" in item) return <span className="nav-group-label" key={`group-${item.group}`}>{item.group}</span>;
                  const Icon = item.icon;
                  return (
                    <Link key={item.href} href={item.href}>
                      <Icon aria-hidden size={18} />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </details>
            <ThemeToggle />
          </aside>
          <main>
            {championBanners.length > 0 && (
              <section className="champion-banners" aria-label="Championship banners">
                {championBanners.map(({ season, winner }, index) => (
                  <div
                    className={`champion-banner ${index === championBanners.length - 1 ? "latest" : ""}`}
                    style={{ animationDelay: `${index * -0.45}s` }}
                    key={season}
                  >
                    <span>Chudgate</span>
                    <span className="banner-year">{season}</span>
                    {winner && <>
                      <strong>{managerById.get(winner.managerId) ?? "Owner unavailable"}</strong>
                      <small>{winner.wins}-{winner.losses}{winner.ties ? `-${winner.ties}` : ""}</small>
                    </>}
                  </div>
                ))}
              </section>
            )}
            {children}
          </main>
        </div>
        <span className="site-version">
          <span>v{packageJson.version}</span>
          <small>Updated {lastUpdated}</small>
        </span>
      </body>
    </html>
  );
}
