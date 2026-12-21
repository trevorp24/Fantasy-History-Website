(()=>{
 const mq=matchMedia('(max-width:900px)');
 mq.onchange=()=>location.reload();
 if(!mq.matches)return;
 const all=(s,e=document)=>Array.from(e.querySelectorAll(s));
 const el=(tag,cls='')=>Object.assign(document.createElement(tag),{className:cls});
 const menu=document.querySelector('aside'),more=document.querySelector('#moreMenu'),shade=document.querySelector('#shade');
 function open(show){
  menu.classList.toggle('open',show);
  menu.querySelector('details').open=true;
  shade.hidden=!show;
  more.setAttribute('aria-expanded',show);
  document.querySelector('main').inert=show;
 }
 more.onclick=()=>open(shade.hidden);
 shade.onclick=()=>open(false);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')open(false)});
 for(const strip of all('.champion-banners'))strip.append(...Array.from(strip.children).reverse());
 function select(bar,label,items){
  const field=el('select');
  field.setAttribute('aria-label',label);
  items.forEach((item,i)=>field.add(new Option(item,i)));
  bar.append(field);
  return field;
 }
 for(const track of all('.bracket-rounds')){
  const rounds=all(':scope>section',track),bar=el('div','mbar');
  track.before(bar);
  rounds.forEach((round,i)=>{
   const button=el('button');
   button.textContent=round.querySelector('small')?.textContent||'Round '+(i+1);
   button.onclick=()=>track.scrollLeft=i*track.clientWidth;
   bar.append(button);
  });
  track.onscroll=()=>Array.from(bar.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===Math.round(track.scrollLeft/track.clientWidth)));
  bar.children[Math.max(0,rounds.findLastIndex(r=>r.querySelector('.bracket-pair')))]?.click();
  track.onscroll();
 }
 const table=document.querySelector('[data-manager-row]')?.closest('table');
 if(table){
  table.classList.add('people');
  const bar=el('div','mbar'),buttons=all('thead button[data-sort]',table);
  table.before(bar);
  const label=b=>b.dataset.label||b.textContent.replace(/[↑↓]/g,'').trim();
  const field=select(bar,'Sort managers',buttons.map(label)),flip=el('button');
  field.selectedIndex=Math.max(0,buttons.findIndex(b=>b.classList.contains('active')));
  flip.textContent='Reverse order';
  bar.append(flip);
  flip.onclick=field.onchange=()=>buttons[field.selectedIndex].click();
  const labels=all('thead th',table).map(label);
  for(const row of all('[data-manager-row]',table))Array.from(row.cells).forEach((c,i)=>c.dataset.label=labels[i]);
 }
 for(const picker of all('.picker')){
  const years=all('button[data-id]',picker).reverse();
  if(!years.length||years.some(y=>!/^20\d\d$/.test(y.dataset.id)))continue;
  const bar=el('div','mbar');
  picker.before(bar);
  picker.hidden=true;
  const field=select(bar,'Season',years.map(y=>y.dataset.id+' season'));
  field.onchange=()=>years[field.selectedIndex].click();
  field.onchange();
 }
 for(const view of all('[data-draft-view=round]')){
  const rounds=all('section.subsection',view),bar=el('div','mbar');
  view.prepend(bar);
  const field=select(bar,'Round',['All rounds',...rounds.map(r=>r.querySelector('h3').textContent)]);
  const input=el('input');
  input.type='search';input.placeholder='Find player';input.setAttribute('aria-label','Find player');
  bar.append(input);
  const empty=el('p');empty.textContent='No matching picks';view.append(empty);
  input.oninput=field.onchange=()=>{
   rounds.forEach((r,i)=>{
    const rows=all('tbody tr',r);
    rows.forEach(row=>row.hidden=!row.cells[2]?.textContent.toLowerCase().includes(input.value.trim().toLowerCase()));
    r.hidden=(field.selectedIndex!==0&&field.selectedIndex!==i+1)||rows.every(row=>row.hidden);
    r.querySelector('.subsection-header span').hidden=!!input.value;
   });
   empty.hidden=rounds.some(r=>!r.hidden);
  };
  field.selectedIndex=rounds.length?1:0;
  input.oninput();
  input.addEventListener('input',()=>{if(input.value){field.selectedIndex=0;input.oninput()}});
 }
 const results=document.querySelector('#results');
 function fold(){
  for(const sides of all('#results .sides')){
   if(sides.previousElementSibling?.classList.contains('fold'))continue;
   const button=el('button','fold');
   button.onclick=e=>{
    e?.stopPropagation();
    const show=button.getAttribute('aria-expanded')==='false';
    button.setAttribute('aria-expanded',show);
    button.textContent=show?'Hide details ▴':'View details ▾';
   };
   button.onclick();sides.before(button);
  }
 }
 if(results){fold();new MutationObserver(fold).observe(results,{childList:true})}
 for(const t of all('main table:not(.people)')){
  if(/(history|current-season)\.html$/.test(location.pathname)&&t.querySelector('.row-toggle')){
   const current=!!t.querySelector('[data-current-roster]');
   t.classList.add('compact',current?'standing':'past');
   const labels=all('thead th',t).map(h=>h.textContent.split(' (')[0]);
   for(const row of all('tbody tr:not(.manager-detail-row)',t)){
    Array.from(row.cells).forEach((c,i)=>c.dataset.label=labels[i]);
   }
   continue;
  }
  const wrap=el('div','scrollgrid');t.before(wrap);wrap.append(t);
 }
})();
