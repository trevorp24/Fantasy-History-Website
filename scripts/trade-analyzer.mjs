import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = file => JSON.parse(fs.readFileSync(file,'utf8'));
const raw = read('data/raw/moggate_2026.json');
const names = new Map(raw.teams.map(t=>{
  const m=raw.members.find(m=>m.id===t.primaryOwner);
  return [t.id,m.firstName+' '+m.lastName];
}));
const scores=new Map(), players=new Map();
const cumulative=new Map();
const last=raw.scoringPeriodId-1;
const folder='data/snapshots/2026/';
for(const file of [...fs.readdirSync(folder).filter(f=>/^moggate_2026_2026-.*json$/.test(f)).sort().map(f=>folder+f),'data/raw/moggate_2026.json']){
  const snapshot=read(file);
  for(const team of snapshot.teams) for(const entry of team.roster.entries){
    const p=entry.playerPoolEntry.player;
    players.set(p.id,p.fullName);
    const actual=(p.stats??[]).filter(s=>s.statSourceId===0&&s.seasonId===2026&&Number.isFinite(s.appliedTotal));
    const total=actual.find(s=>s.statSplitTypeId===0&&s.scoringPeriodId===0);
    const live=actual.find(s=>s.scoringPeriodId===snapshot.scoringPeriodId);
    if(total&&(!live||live.appliedTotal===0))cumulative.set(p.id+':'+(snapshot.scoringPeriodId-1),Math.round(total.appliedTotal*100));
    for(const s of p.stats??[]){
      if(s.statSourceId!==0 || s.seasonId!==2026 || !s.scoringPeriodId || s.scoringPeriodId>=snapshot.scoringPeriodId || !Number.isFinite(s.appliedTotal)) continue;
      scores.set(p.id+':'+s.scoringPeriodId,Math.round(s.appliedTotal*100));
    }
  }
}
const week=date=>1+Math.floor((Date.parse(new Date(date).toLocaleDateString('en-CA',{timeZone:'America/New_York'})+'T00:00Z')-Date.UTC(2026,8,8))/604800000);
const recovered=new Set();
for(const id of players.keys())for(let w=1;w<=last;w++){
  const key=id+':'+w;
  if(scores.has(key))continue;
  const after=cumulative.get(key),before=cumulative.get(id+':'+(w-1));
  if(after!==undefined&&before!==undefined){
    scores.set(key,after-before);
    recovered.add(key);
  }
}
const topics=read('data/raw/moggate_2026_activity.json').topics.filter(t=>!t.isDeleted).sort((a,b)=>a.date-b.date);
const events=topics.flatMap(t=>t.messages.filter(m=>!m.isDeleted).map(m=>({...m,time:t.date})));
const lineups=new Map();
for(let w=1;w<=last;w++){
  const file='data/boxscores/'+raw.id+'/'+raw.seasonId+'/'+w+'.json';
  if(!fs.existsSync(file))continue;
  const rows=read(file);
  lineups.set(w,new Map(rows.map(r=>[r.playerId,r])));
  for(const r of rows)if(Number.isFinite(r.points)){
    const key=r.playerId+':'+w;
    scores.set(key,Math.round(r.points*100));
    recovered.delete(key);
  }
}
// Recover one missing week only when every other score in the interval is known.
for(const id of players.keys()){
  let prev=0;
  for(let w=1;w<=last;w++){
    const total=cumulative.get(id+':'+w);
    if(total===undefined)continue;
    let delta=total-cumulative.get(id+':'+prev);
    const gaps=[];
    for(let k=prev+1;k<=w;k++){
      const key=id+':'+k;
      if(scores.has(key))delta-=scores.get(key);
      else gaps.push(key);
    }
    if(gaps.length===1&&Number.isFinite(delta)){
      scores.set(gaps[0],delta);
      recovered.add(gaps[0]);
    }
    prev=w;
  }
}
const trades=[];
for(const t of topics){
  const moves=t.messages.filter(m=>m.messageTypeId===244&&!m.isDeleted);
  if(!moves.length)continue;
  const ids=[...new Set(moves.map(m=>m.to))];
  assert.equal(ids.length,2);
  const sides=ids.map(id=>({name:names.get(id),total:0,items:moves.filter(m=>m.to===id).map(m=>{
    const exit=events.find(e=>e.targetId===m.targetId&&e.time>t.date&&
      (e.messageTypeId===244&&e.from===id||[179,181].includes(e.messageTypeId)&&e.to===id||e.messageTypeId===239&&e.for===id));
    assert(players.has(m.targetId));
    return {name:players.get(m.targetId),end:exit?week(exit.time):last+1,id:m.targetId,points:0,count:0,log:[]};
  })}));
  const weeks=[],missing=[];
  const start=week(t.date);
  for(const side of sides)for(const p of side.items){
    Object.assign(p,tally(p.id,ids[sides.indexOf(side)],start,p.end));
    for(const [w,value] of p.log)(value===null?missing:weeks).push(w);
    side.total+=p.points;
    side.bench=(side.bench??0)+p.bench;
  }
  for(const list of [weeks,missing])list.splice(0,list.length,...[...new Set(list)].sort((a,b)=>a-b));
  sides.sort((a,b)=>b.total-a.total);
  trades.push({date:new Date(t.date).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'}),sides,weeks,missing,gap:sides[0].total-sides[1].total,size:moves.length});
}
console.table(trades.map(t=>[t.date,t.weeks.join(),t.missing.join(),t.sides[0].name,t.gap/100]));
const board=[...names.values()].map(name=>{
  const deals=trades.filter(t=>t.sides.some(s=>s.name===name));
  const played=deals.filter(t=>t.weeks.length&&!t.missing.length);
  const margins=played.map(t=>t.sides[0].name===name?t.gap:-t.gap);
  return {name,deals:deals.length,wins:margins.filter(x=>x>0).length,losses:margins.filter(x=>x<0).length,net:margins.reduce((a,b)=>a+b,0),played:played.length};
});
assert.equal(board.reduce((n,r)=>n+r.net,0),0);
assert.equal(board.reduce((n,r)=>n+r.deals,0),2*trades.length);
const base=read('data/playerbase/espn-players.json').players;
const pickups=[];
for(const t of topics){
  const moves=t.messages.filter(m=>!m.isDeleted && [178,179,180,181,239].includes(m.messageTypeId));
  if(!moves.length)continue;
  const team=m=>m.messageTypeId===239?m.for:m.to;
  const id=team(moves[0]);
  assert(names.has(id)&&moves.every(m=>team(m)===id));
  const add=moves.find(m=>[178,180].includes(m.messageTypeId));
  const drops=moves.filter(m=>m!==add);
  const waiver=add?.messageTypeId===180;
  const exit=add&&events.find(e=>e.time>t.date&&e.targetId===add.targetId&&
    (e.messageTypeId===244&&e.from===id||[179,181,239].includes(e.messageTypeId)&&team(e)===id));
  const sides=[add?[add]:[],drops].map(list=>({total:0,items:list.map(m=>({
    name:players.get(m.targetId)||base[m.targetId]?.name||'Player '+m.targetId,id:m.targetId,count:0,points:0
  }))}));
  const weeks=[],missing=[];
  const stats=add?tally(add.targetId,id,week(t.date),exit?week(exit.time):last+1):{log:[],bench:0,starts:0};
  for(const [w,value] of stats.log)(value===null?missing:weeks).push(w);
  const points=weeks.length?stats.points:null;
  const ended=exit?new Date(exit.time).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'}):null;
  pickups.push({name:names.get(id),date:new Date(t.date).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'}),
    kind:waiver?'Waiver':add?'Free agent':'Drop',bid:waiver?add.from:null,sides,weeks,missing,points,ended,bench:stats.bench,starts:stats.starts,log:stats.log});
}
const waiverBoard=board.map(({name})=>{
  const rows=pickups.filter(p=>p.name===name);
  return {name,claims:rows.filter(p=>p.kind==='Waiver').length,free:rows.filter(p=>p.kind==='Free agent').length,
    spent:rows.reduce((sum,p)=>sum+(p.bid??0),0),played:rows.filter(p=>p.points!==null).length,
    bench:rows.reduce((n,p)=>n+p.bench,0),
    points:rows.reduce((n,p)=>n+(p.points??0),0)};
});
console.log('Transactions, scored, bids',pickups.length,pickups.filter(p=>p.points!==null).length,waiverBoard.reduce((a,b)=>a+b.spent,0));
const ui=fs.readFileSync(new URL('./trade-analyzer.html',import.meta.url),'utf8');
const json=JSON.stringify({trades:trades.reverse(),board,last,pickups:pickups.reverse(),waiverBoard}).replaceAll('<','\\u003c');
export const tradeContent=ui.replace('DATA_HERE',()=>json);
function tally(playerId,teamId,start,end){
  const result={points:0,bench:0,count:0,starts:0,log:[]};
  for(let w=Math.max(1,start);w<Math.min(end,last+1);w++){
    const row=lineups.get(w)?.get(playerId);
    if(lineups.has(w)&&row?.teamId!==teamId)continue;
    const key=playerId+':'+w;
    const value=scores.get(key);
    const active=![20,21].includes(row?.slot);
    if(!row||!raw.settings.rosterSettings.lineupSlotCounts[row.slot]||value===undefined){
      result.log.push([w,null,false]);continue;
    }
    result.log.push([w,value,recovered.has(key),active]);
    result.count++;
    if(active){result.points+=value;result.starts++}
    else result.bench+=value;
  }
  return result;
}
