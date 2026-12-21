import fs from 'node:fs';
import path from 'node:path';

// Static Lucide icons keep weekly builds independent of installed packages.
const dock = `<div id="shade" hidden></div><div id="dock"><a href="index.html"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>Home</a><a href="current-season.html"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M11 5h10"/><path d="M11 12h10"/><path d="M11 19h10"/><path d="M4 4h1v5"/><path d="M4 9h2"/><path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02"/></svg>Standings</a><a href="trades.html"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/></svg>Moves</a><a href="history.html"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>History</a><button id="moreMenu" aria-expanded="false"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/></svg>More</button></div>`;

export function mobileLayout(file, html) {
  const links = dock.replace('href="'+file+'"', 'href="'+file+'" aria-current="page"');
  return html.replace('initial-scale=1"', 'initial-scale=1,viewport-fit=cover"')
    .replace('</head>', '<link rel="stylesheet" href="mobile.css?v=2"></head>')
    .replace('<body>', () => '<body>'+links)
    .replace('</body>', '<script src="mobile.js?v=2"></script></body>')
    .replaceAll('href="history.html"', 'href="history.html?v=2"');
}

export function copyMobileAssets(dir) {
  for (const file of ['mobile.css','mobile.js']) {
    fs.copyFileSync(new URL(file, import.meta.url), path.join(dir,file));
  }
}
