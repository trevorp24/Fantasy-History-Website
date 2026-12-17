import fs from "node:fs";

export function extractWeek(data, week) {
  const rows = [];
  for (const game of data.schedule.filter(g => g.matchupPeriodId === week)) {
    for (const side of [game.home,game.away]) {
      if (!side?.teamId) continue;
      const entries = side.rosterForCurrentScoringPeriod?.entries ?? side.rosterForMatchupPeriod?.entries;
      if (!entries?.length) throw Error("No historical lineup for team "+side.teamId);
      for (const e of entries) {
        const player = e.playerPoolEntry.player;
        const actual = player.stats?.find(s => s.statSourceId===0 && s.seasonId===data.seasonId && s.scoringPeriodId===week && s.statSplitTypeId===1);
        rows.push({teamId:side.teamId,playerId:e.playerId,slot:e.lineupSlotId,points:actual?.appliedTotal??null});
      }
    }
  }
  if (!rows.some(r=>Number.isFinite(r.points))) throw Error("No actual weekly scores");
  return rows;
}

export async function backfill(data,{leagueId,season,cookie}) {
  if(data.id!==leagueId || data.seasonId!==season) throw Error("Wrong league or year");
  const dir="data/boxscores/"+leagueId+"/"+season;
  fs.mkdirSync(dir,{recursive:true});
  const last=Math.min(data.scoringPeriodId-1,data.status.finalScoringPeriod);
  for(let week=1;week<=last;week++){
    const file=dir+"/"+week+".json";
    if(fs.existsSync(file)&&week<last-1)continue;
    const url=`https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/${season}/segments/0/leagues/${leagueId}?view=mMatchup&view=mMatchupScore&scoringPeriodId=${week}`;
    const res=await fetch(url,{headers:{accept:"application/json",cookie,"user-agent":"Mozilla/5.0"},redirect:"error",signal:AbortSignal.timeout(30000)});
    if(!res.ok)throw Error("Week "+week+" ESPN status "+res.status);
    const box=await res.json();
    if(box.id!==leagueId||box.seasonId!==season)throw Error("Wrong box score");
    const rows=extractWeek(box,week);
    fs.writeFileSync(file,JSON.stringify(rows));
    console.log("Week",week,rows.length,"lineup entries");
  }
}
