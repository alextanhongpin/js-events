// Run: node build.mjs   Output: site/
import fs from 'node:fs';
import { parse, blocks, inline, esc } from './src/md.mjs';
const data = JSON.parse(fs.readFileSync('src/patterns.json', 'utf8'));
const { siteName, stages, patterns } = data;
const OUT = 'site';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/patterns`, { recursive: true });
const id = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const page = ({ title, desc, body, base = '', cur = '', cls = '', script = '' }) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anek+Latin:wdth,wght@75..125,400..800&display=swap">
<link rel="stylesheet" href="${base}style.css"></head><body class="${cls}">
<a class="skip" href="#main">Skip to content</a>
<header class="top"><a class="brand" href="${base}index.html">${siteName}</a><nav aria-label="Main">
${[['index.html#patterns', 'Patterns', 'patterns'], ['audit.html', 'Check your shop', 'audit'], ['about.html', 'About', 'about']].map(([h, t, k]) => `<a href="${base}${h}"${k === cur ? ' aria-current="page"' : ''}>${t}</a>`).join('')}
</nav></header><main id="main">${body}</main>
<footer><p>Draft guidebook for small shops in Malaysia and Singapore. Translations are unchecked, so please don't print signs from it yet.</p></footer>
${script}</body></html>`;
const write = (f, s) => fs.writeFileSync(`${OUT}/${f}`, s);
const plate = p => `<span class="plate ${p.stage}${p.file ? '' : ' empty'}" aria-hidden="true">${p.n}</span>`;
const href = p => `patterns/${p.file}.html`;

// Floor plan
const spot = p => {
  const g = `<g class="spot ${p.stage}${p.file ? '' : ' empty'}"><circle cx="${p.x}" cy="${p.y}" r="29"/><circle class="rim" cx="${p.x}" cy="${p.y}" r="22"/><text x="${p.x}" y="${p.y + 10}" text-anchor="middle" class="num">${p.n}</text>${
    p.x < 100 ? `<text x="${p.x + 40}" y="${p.y + 8}" class="lab">${p.short}</text>` : p.n === 3 ? `<text x="${p.x - 38}" y="${p.y + 52}" class="lab">${p.short}</text>` : p.n === 2 ? `<text x="${p.x + 38}" y="${p.y + 8}" class="lab">${p.short}</text>` : p.n === 1 ? `<text x="${p.x + 38}" y="${p.y + 8}" class="lab">${p.short}</text>` : `<text x="${p.x}" y="${p.y + 56}" class="lab" text-anchor="middle">${p.short}</text>`}</g>`;
  return p.file ? `<a href="${href(p)}" aria-label="Pattern ${p.n}: ${esc(p.name)}">${g}</a>` : g;
};
const table = (x, y) => `<rect x="${x - 34}" y="${y - 34}" width="68" height="68" rx="34" class="table"/>${[[0, -50], [0, 50], [-50, 0], [50, 0]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="10" class="stool"/>`).join('')}`;
const plan = `<svg class="plan" viewBox="0 0 600 770" role="group" aria-label="Floor plan of a small food shop showing where each of the 12 patterns applies">
<defs><pattern id="tile" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#fff"/><path d="M0 0h20v20H0zM20 20h20v20H20z" fill="#e3f0e8"/></pattern></defs>
<rect y="670" width="600" height="100" class="street"/>
<rect x="24" y="24" width="552" height="650" fill="url(#tile)"/>
<path d="M230 674H24V24h552v650H370" class="wall"/>
<path d="M386 671h178v26H386z" class="awning"/>
<rect x="42" y="66" width="100" height="476" rx="10" class="counter"/>
<path d="M440 34v140h34M550 174h16" class="wall thin"/>
<rect x="484" y="470" width="78" height="138" rx="8" class="counter"/>
${table(318, 160)}${table(330, 405)}${table(390, 535)}
<path class="walk" d="M441 712H300V632L225 590V70H400V240M409 268H512M512 160V511"/>
${patterns.map(spot).join('')}</svg>`;

const done = patterns.filter(p => p.file);
const list = Object.entries(stages).map(([k, name]) => `<section class="stage ${k}"><h3>${name}</h3><ul>${patterns.filter(p => p.stage === k).map(p => `<li>${plate(p)}<div>${p.file ? `<a href="${href(p)}">${p.name}</a>` : `<span class="soon">${p.name}</span>`}<p>${p.problem}${p.file ? '' : ' <em>Not written yet.</em>'}</p></div></li>`).join('')}</ul></section>`).join('');
const plans = fs.readFileSync('content-plan.md', 'utf8').split('\n');
const s = plans.findIndex(l => l.startsWith('| Visitors may know'));
const bridge = blocks(plans.slice(s, plans.findIndex((l, i) => i > s && !l.startsWith('|'))), {});
write('index.html', page({
  title: `${siteName}: a field guide for small shops`, cur: 'patterns', cls: 'home',
  desc: 'Simple changes that help first-time visitors order, pay, eat and find their way in small shops in Malaysia and Singapore.',
  body: `<div class="hero"><div class="intro"><h1>Run your shop so a first-time visitor never has to ask</h1>
<p class="lead">A field guide for food stalls, small shops, markets and the people who plan them. Walk through as your visitor does, and fix what stops them.</p>
<p><a class="button" href="audit.html">Check your shop</a></p>
${patterns.every(p => p.file) ? '<p class="key">Tap a plate to open its pattern.</p>' : `<p class="key"><span class="plate stay" aria-hidden="true"></span> Filled plates are written. <span class="plate empty" aria-hidden="true"></span> Empty plates are still to come.</p>`}</div>${plan}</div>
<section class="band" id="routes"><h2>Start from what you run</h2><div class="routes">
<div><h3>A shop or stall</h3><p>Take the check, then do one “fix today”. Most need paper, tape and under an hour.</p></div>
<div><h3>An event or market</h3><p>Open any pattern and read “At an event”. Agree the shared signs with vendors before printing.</p></div>
<div><h3>A street or district</h3><p>Use one picture and one checked translation everywhere, so visitors learn it once.</p></div></div></section>
<section class="band" id="patterns"><h2>The 12 patterns</h2><div class="stages">${list}</div></section>
<section class="band"><h2>Build on what visitors already know</h2><p class="measure">Someone used to a ticket machine already knows how to choose and pay alone. Show them where that habit fits here.</p>${bridge}</section>`
}));

// Patterns
const open = new Set(['The problem', 'Do this', 'Fix today', 'If someone reacts', 'Watch out']);
for (const p of done) {
  const { sections, sources } = parse(fs.readFileSync(`patterns/${p.file}.md`, 'utf8'));
  let html = '', status = '';
  for (const sec of sections) {
    let lines = sec.lines;
    if (p.withholdImage) lines = lines.map(l => l.startsWith('![') ? '> The point-at card is held back until its translations and safety wording are checked.' : l);
    if (!sec.title) { status = blocks(lines.filter(l => !/^\*\*(Journey step|For)/.test(l)), sources); continue; }
    const body = (p.withhold || []).includes(sec.title) ? '<aside class="note"><p>Held back. A fluent reader must check allergy wording before anyone uses it.</p></aside>' : blocks(lines, sources).replace('href="#basis"', 'href="#basis"');
    html += open.has(sec.title) ? `<section id="${id(sec.title)}" class="core"><h2>${inline(sec.title)}</h2>${body}</section>`
      : `<details id="${id(sec.title)}"><summary><h2>${inline(sec.title)}</h2></summary><div>${body}</div></details>`;
  }
  for (const m of html.matchAll(/<img src="([^"]+)"/g)) fs.copyFileSync(`patterns/${m[1]}`, `${OUT}/patterns/${m[1]}`);
  const i = done.indexOf(p), nx = done[(i + 1) % done.length];
  write(`patterns/${p.file}.html`, page({
    title: `${p.name}, ${siteName}`, desc: p.problem, base: '../', cls: `pattern ${p.stage}`,
    body: `<article><header class="ptop">${plate(p)}<div><h1>${p.name}</h1><p class="lead">${p.problem}</p></div></header>${status}
<nav class="jump" aria-label="On this page"><a href="#do-this">Do this</a><a href="#fix-today">Fix today</a>${p.n === 7 ? '<a href="#if-someone-reacts">If someone reacts</a>' : ''}<a href="#watch-out">Watch out</a></nav>
${html}<p class="next"><a class="button" href="${nx.file}.html">Next: ${nx.name}</a></p></article>`,
    script: `<script>
const openHash=()=>{const d=location.hash&&document.getElementById(location.hash.slice(1));if(d&&d.tagName==='DETAILS')d.open=true};
addEventListener('hashchange',openHash);openHash();
let shut=[];addEventListener('beforeprint',()=>{shut=[...document.querySelectorAll('details:not([open])')];shut.forEach(d=>d.open=true)});
addEventListener('afterprint',()=>shut.forEach(d=>d.open=false));
</script>`
  }));
}

// Audit
write('audit.html', page({
  title: `Check your shop, ${siteName}`, cur: 'audit', cls: 'audit', desc: 'Twelve questions to ask while walking through your shop as a first-time visitor.',
  body: `<h1>Check your shop</h1><p class="lead">Start outside and walk in as if you had never been here and couldn't read the signs. Answer what you see.</p>
<p class="small">Your answers stay on this device.</p>
<form id="audit"><noscript><p class="note">The results list needs JavaScript. You can still print this page and tick by hand.</p></noscript>
${Object.entries(stages).map(([k, name]) => `<h2>${name}</h2>${patterns.filter(p => p.stage === k).map(p => `<fieldset><legend>${plate(p)}<span>${p.ask}</span></legend><div class="opts">${[['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']].map(([v, t]) => `<label><input type="radio" name="q${p.n}" value="${v}"><span>${t}</span></label>`).join('')}</div></fieldset>`).join('')}`).join('')}
<p class="acts"><button type="submit" class="button">Show what to fix</button> <button type="reset" class="plain">Clear answers</button></p></form>
<section id="result" aria-live="polite" tabindex="-1" hidden></section>`,
  script: `<script>
const P=${JSON.stringify(patterns.map(({ n, name, file, fix, stage }) => ({ n, name, file, fix, stage }))).replace(/</g, '\\u003c')};
const f=document.getElementById('audit'),r=document.getElementById('result'),K='fth-audit';
const save=v=>{try{v?localStorage.setItem(K,JSON.stringify(v)):localStorage.removeItem(K)}catch{}};
const read=()=>Object.fromEntries(new FormData(f));
try{const s=JSON.parse(localStorage.getItem(K)||'{}');for(const[k,v]of Object.entries(s)){const e=f.elements[k];if(e)e.value=v}}catch{}
f.addEventListener('change',()=>{save(read());r.hidden=true});
f.addEventListener('reset',()=>{save(null);r.hidden=true});
f.addEventListener('submit',e=>{e.preventDefault();const a=read(),done=Object.keys(a).length;
const todo=P.filter(p=>a['q'+p.n]==='no'||a['q'+p.n]==='unsure');
r.hidden=false;
const left=P.length-done;
r.innerHTML=!done?'<h2>Answer at least one question</h2><p>Then this shows what to fix.</p>':
'<h2>'+(todo.length?todo.length+(todo.length===1?' thing':' things')+' to fix, in the order visitors meet them':(left?'Nothing to fix so far':'Nothing to fix. Ask a real first-time visitor to test it.'))+'</h2>'+
(left?'<p>'+left+' not answered yet.</p>':'')+
'<ol>'+todo.map(p=>'<li><strong>'+p.name+'.</strong> '+p.fix+(p.file?' <a href="patterns/'+p.file+'.html">Read the pattern</a>':'')+'</li>').join('')+'</ol>';
r.focus();r.scrollIntoView({block:'start'})});
</script>`
}));

// About
write('about.html', page({
  title: `About, ${siteName}`, cur: 'about', cls: 'about', desc: 'How this guide is made and what has been checked.',
  body: `<article><h1>About this guide</h1><p class="lead">It helps small businesses in Malaysia and Singapore serve people who don't share their language or habits.</p>
<h2>How far it has got</h2><p>${done.length} of ${patterns.length} patterns are written. All are drafts, and “${siteName}” is a working name.</p>
<h2>What has been checked</h2><p>Each pattern ends with “Basis”, which says what comes from a source that was read, what came only from a search result, and what is general knowledge. Nothing claims a rise in sales without a source.</p>
<h2>What has not</h2><ul><li>Translations. A fluent reader must check each one before it is printed.</li><li>Local rules. They change and differ by place, so ask the authority named in the pattern.</li><li>The notes on large chains. They say what to look for, and are not findings yet.</li></ul>
<h2>Allergy and halal information</h2><p>These pages don't replace food-safety training, medical advice or halal certification. The allergy card and its translations are held back.</p>
<h2>How we describe visitors</h2><p>By the systems they are used to, such as ticket machines or table service. Not by how a nationality behaves.</p></article>`
}));
fs.copyFileSync('src/style.css', `${OUT}/style.css`);
console.log(`Built ${done.length} patterns into ${OUT}/`);
