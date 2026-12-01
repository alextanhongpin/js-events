// Run: node build-review.mjs   Output: review/ (self-contained pages to send to reviewers)
import fs from 'node:fs';
import { esc } from './src/md.mjs';

const cfg = JSON.parse(fs.readFileSync('src/review.json', 'utf8'));
const { patterns } = JSON.parse(fs.readFileSync('src/patterns.json', 'utf8'));
const OUT = 'review';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
const nn = n => String(n).padStart(2, '0');
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// 1. Every "Sample wording" table
const phrases = Object.fromEntries(Object.keys(cfg.languages).map(l => [l, []]));
for (const p of patterns) {
  const md = fs.readFileSync(`patterns/${p.file}.md`, 'utf8');
  const part = md.split(/^## /m).find(s => s.startsWith('Sample wording'));
  if (!part) throw new Error(`No sample wording in ${p.file}`);
  const rows = part.split('\n').filter(l => l.startsWith('|')).map(l => l.split('|').slice(1, -1).map(c => c.trim()));
  const body = rows.slice(2), en = body.find(r => r[0] === 'English');
  if (!en) throw new Error(`No English row in ${p.file}`);
  for (const lang of Object.keys(cfg.languages)) {
    const r = body.find(x => x[0] === lang);
    if (!r || r.length !== en.length) throw new Error(`${p.file}: ${lang} row missing or wrong length`);
    en.slice(1).forEach((e, i) => phrases[lang].push({ id: `p${nn(p.n)}-${i}`, n: p.n, where: p.name, en: e, t: r[i + 1], safety: cfg.safety.includes(nn(p.n)) }));
  }
}

// 2. Every phrase on the allergy card
const card = [...fs.readFileSync('patterns/diet-allergy-card.svg', 'utf8').matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map(m => m[1]);
const strip = s => s.replace(/<[^>]+>/g, '').trim();
const cardRows = [];
cardRows.push([strip(card[0]), strip(card[1]), ...strip(card[2]).split(' · ')]);
for (let i = 3; i < 3 + 45; i += 3) cardRows.push([strip(card[i]), strip(card[i + 1]), ...strip(card[i + 2]).split(' · ')]);
for (let i = 49; i < 58; i += 3) { // symbol, English + Malay (tspan), Chinese · Japanese
  const m = card[i + 1].match(/^([^<]+)<tspan[^>]*>([^<]+)<\/tspan>/);
  cardRows.push([m[1].trim(), m[2].trim(), ...strip(card[i + 2]).split(' · ')]);
}
if (cardRows.length !== 19 || cardRows.some(r => r.length !== 4 || r.some(c => !c))) throw new Error('Allergy card layout changed: check build-review.mjs');
['Malay', 'Chinese', 'Japanese'].forEach((lang, k) => cardRows.forEach((r, i) => phrases[lang].push({ id: `card-${i}`, n: 7, where: 'Allergy card', en: r[0], t: r[k + 1], safety: true })));

const css = `:root{color-scheme:light}*{box-sizing:border-box}body{margin:0 auto;max-width:52rem;padding:1rem;background:#f4f9f6;color:#12352c;font:17px/1.55 "Noto Sans","Noto Sans Tamil","PingFang SC","Hiragino Sans","Apple SD Gothic Neo",system-ui,sans-serif}
h1{font-size:2rem;line-height:1.15;margin:.5rem 0}h2{margin:2.2rem 0 .5rem}a{color:#0b6b4f}.warn{background:#fde3e1;border-left:6px solid #a3261c;padding:.7rem 1rem}.info{background:#fff;border-left:6px solid #0b6b4f;padding:.7rem 1rem}.doubt{background:#fff3cd;padding:.4rem .8rem;margin:.4rem 0}
fieldset{border:2px solid #b9d3c6;background:#fff;border-radius:12px;margin:.9rem 0;padding:.6rem 1rem 1rem;min-width:0}fieldset.safety{border-color:#a3261c}legend{font-weight:700;padding:0 .4rem}.t{font-size:1.5rem;line-height:1.5;margin:.2rem 0;overflow-wrap:anywhere}.where{color:#48655c;margin:0}
.opts{display:flex;flex-wrap:wrap;gap:.3rem 1.3rem;margin:.5rem 0}.opts label{padding:.3rem 0}input[type=radio]{width:1.15em;height:1.15em;vertical-align:-.15em}
.f{display:block;margin:.5rem 0}.f input,.f textarea{display:block;width:100%;font:inherit;padding:.45rem .6rem;border:2px solid #7d998d;border-radius:8px;background:#fff;color:inherit}textarea{min-height:3.2rem}
button{font:inherit;font-weight:700;background:#0b6b4f;color:#fff;border:0;border-radius:999px;padding:.7rem 1.4rem;margin:.3rem .5rem .3rem 0;cursor:pointer}button.plain{background:#fff;color:#0b6b4f;border:2px solid #0b6b4f}:focus-visible{outline:3px solid #12352c;outline-offset:2px}img{max-width:100%;width:26rem;display:block}
#bar{position:sticky;bottom:0;background:#dcebe3;border-top:2px solid #b9d3c6;margin:2rem -1rem 0;padding:.6rem 1rem}#bar p{margin:.2rem 0}
@media (max-width:520px){#bar button{padding:.35rem .8rem;font-size:.9rem}#bar p{font-size:.85rem;margin:0}}
@media print{#bar,.noprint{display:none}fieldset{break-inside:avoid}body{background:#fff;font-size:11pt}}`;

const page = (title, body, script = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><style>${css}</style></head><body>${body}${script}</body></html>`;

const script = key => `<script>
const f=document.getElementById('form'),K='review-${key}',msg=document.getElementById('msg');
const items=[...document.querySelectorAll('fieldset[data-id]')];
const val=n=>{const e=f.elements[n];return e?e.value:''};
const count=()=>{const d=items.filter(x=>val(x.dataset.id+'-v')).length;document.getElementById('count').textContent=d+' of '+items.length+' answered'};
try{const s=JSON.parse(localStorage.getItem(K)||'{}');for(const[k,v]of Object.entries(s))if(f.elements[k])f.elements[k].value=v}catch{}
f.addEventListener('input',()=>{let ok=true;try{localStorage.setItem(K,JSON.stringify(Object.fromEntries(new FormData(f))))}catch{ok=false}msg.textContent=ok?'Saved on this device.':'This browser can’t save. Download before you close.';count()});
f.addEventListener('submit',e=>e.preventDefault());
const cell=s=>{s=String(s||'').replace(/\\r?\\n/g,' ');if(/^[=+\\-@\\t]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
const csv=()=>{const r=[['page','reviewer','background','date','id','safety','where','english_or_question','draft','verdict','correction_or_answer','means_or_source','note']];
for(const x of items){const d=x.dataset,i=d.id;r.push(['${key}',val('reviewer'),val('background'),val('date'),i,d.safety,d.where,d.en,d.t,val(i+'-v'),val(i+'-c'),val(i+'-m'),val(i+'-n')])}
return '\\ufeff'+r.map(a=>a.map(cell).join(',')).join('\\r\\n')};
document.getElementById('dl').onclick=()=>{if(!val('reviewer').trim()){msg.textContent='Add your name at the top first.';f.elements.reviewer.focus();return}
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv()],{type:'text/csv'}));a.download='review-${key}.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);msg.textContent='Downloaded review-${key}.csv. Please send it back.'};
count();
</script>`;
const who = label => `<h2>About you</h2><label class="f">Your name <input name="reviewer" autocomplete="off"></label><label class="f">${label} <input name="background" autocomplete="off"></label><label class="f">Date <input name="date" type="date"></label>`;
const bar = '<div id="bar"><p id="count"></p><button type="button" id="dl">Download my answers</button> <button type="button" class="plain" onclick="print()">Print</button><p id="msg" role="status"></p></div>';
const data = o => Object.entries(o).map(([k, v]) => `data-${k}="${esc(String(v))}"`).join(' ');

// Language pages
const allSigns = fs.readdirSync('patterns').filter(f => f.endsWith('.svg')).sort();
const summary = [];
for (const [lang, c] of Object.entries(cfg.languages)) {
  const dir = c.code === 'ar' ? 'rtl' : 'ltr', used = new Set();
  const field = p => {
    const hints = Object.entries(cfg.doubts[lang] || {}).filter(([k]) => p.t.toLowerCase().includes(k.toLowerCase()));
    hints.forEach(([k]) => used.add(k));
    return `<fieldset class="${p.safety ? 'safety' : ''}" ${data({ id: p.id, safety: p.safety ? 'yes' : 'no', where: `${p.n} ${p.where}`, en: p.en, t: p.t })}><legend>${esc(p.en)}</legend><p class="t" lang="${c.code}" dir="${dir}">${esc(p.t)}</p><p class="where">${p.n}. ${esc(p.where)}</p>${hints.map(([, h]) => `<p class="doubt"><strong>Please check:</strong> ${esc(h)}</p>`).join('')}
<div class="opts" role="radiogroup" aria-label="Verdict">${['Good', 'Change', 'Not sure'].map(v => `<label><input type="radio" name="${p.id}-v" value="${v}"> ${v}</label>`).join('')}</div>
<label class="f">Better wording <input name="${p.id}-c" lang="${c.code}" dir="${dir}"></label>${p.safety ? `<label class="f">What does the draft say, in your own English? <input name="${p.id}-m"></label>` : ''}<label class="f">Note <input name="${p.id}-n"></label></fieldset>`;
  };
  const unmatched = () => Object.entries(cfg.doubts[lang] || {}).filter(([k]) => !used.has(k));
  const list = phrases[lang], safe = list.filter(p => p.safety), rest = list.filter(p => !p.safety);
  const signs = c.signs === 'all' ? allSigns : c.signs;
  const html = `<form id="form"><h1>${lang} review</h1>
<p>Signs for small shops in Malaysia and Singapore, for visitors. Please check that each phrase is correct, natural, polite and short enough for a sign.</p>
<div class="info"><p><strong>How:</strong> choose Good, Change or Not sure. “Not sure” is useful. For Change, write better wording. Then download your answers and send the file back.</p></div>
${who(`How do you know ${lang}? (first language, country, how you use it)`)}
<h2>1. Safety first</h2><div class="warn"><p>A mistake here could hurt someone. Please say in your own English what each draft means. Two people should check these, separately.</p></div>${safe.map(field).join('')}
<h2>2. Other phrases</h2>${rest.map(field).join('')}
${signs.length ? `<h2>3. Signs and cards</h2><p>The same wording on real layouts. Check small text, line breaks and anything not listed above. These are drafts: please don't print or share them.</p>${unmatched().map(([, h]) => `<p class="doubt"><strong>Please check:</strong> ${esc(h)}</p>`).join('')}${signs.map(s => { const id = `sign-${slug(s.replace('.svg', ''))}`, name = s.replace('.svg', '').replace(/-/g, ' '); return `<fieldset ${data({ id, safety: s.startsWith('diet') ? 'yes' : 'no', where: 'Sign', en: name, t: s })}><legend>${name}</legend><img alt="Draft sign: ${name}" src="data:image/svg+xml;base64,${fs.readFileSync(`patterns/${s}`).toString('base64')}"><div class="opts" role="radiogroup" aria-label="Verdict">${['Good', 'Change', 'Not sure'].map(v => `<label><input type="radio" name="${id}-v" value="${v}"> ${v}</label>`).join('')}</div><label class="f">What to change <textarea name="${id}-c"></textarea></label></fieldset>`; }).join('')}` : ''}
<h2>Anything else?</h2><fieldset ${data({ id: 'overall', safety: 'no', where: 'Overall', en: 'Anything else', t: '' })}><legend>Would these sound right to a visitor from where you live?</legend><div class="opts" role="radiogroup" aria-label="Verdict">${['Good', 'Change', 'Not sure'].map(v => `<label><input type="radio" name="overall-v" value="${v}"> ${v}</label>`).join('')}</div><label class="f">Comments <textarea name="overall-c"></textarea></label></fieldset>${bar}</form>`;
  const missed = signs.length ? [] : unmatched().map(([k]) => k);
  fs.writeFileSync(`${OUT}/${c.code}.html`, page(`${lang} review`, html, script(c.code)));
  summary.push({ lang, code: c.code, total: list.length, safe: safe.length, signs: signs.length, missed });
}

// Authority page
let total = 0;
const groups = cfg.questions.map(g => `<h2>${esc(g.who)}</h2>${g.stop ? '<p class="warn">Settle before publishing.</p>' : ''}${g.items.map((q, i) => { total++; const id = `${slug(g.who)}-${i}`; return `<fieldset class="${g.stop ? 'safety' : ''}" ${data({ id, safety: g.stop ? 'yes' : 'no', where: g.who, en: q, t: `Pattern ${Number(g.pattern)}` })}><legend>Question ${i + 1}</legend><p>${esc(q)}</p><p class="where">Main pattern: ${Number(g.pattern)}. ${esc(patterns.find(p => p.n === Number(g.pattern)).name)}</p><div class="opts" role="radiogroup" aria-label="Status">${['Confirmed', 'Needs change', 'No answer yet'].map(v => `<label><input type="radio" name="${id}-v" value="${v}"> ${v}</label>`).join('')}</div><label class="f">Answer <textarea name="${id}-c"></textarea></label><label class="f">Who said so, link and date <input name="${id}-m"></label></fieldset>`; }).join('')}`).join('');
fs.writeFileSync(`${OUT}/authorities.html`, page('Rules and safety review', `<form id="form"><h1>Rules and safety questions</h1><p>Ask the body named, or someone qualified. Record the answer, who gave it and the date. Rules can differ by state and council, so note the place.</p>${who('Your role, and the place these answers cover')}${groups}${bar}</form>`, script('authorities')));

// Index
fs.writeFileSync(`${OUT}/index.html`, page('Review pack', `<h1>Review pack</h1><p class="warn"><strong>Not for publication.</strong> Contains unchecked allergy text. Send a page only to its reviewer.</p>
<h2>Languages</h2><ul>${summary.map(s => `<li><a href="${s.code}.html">${s.lang}</a>: ${s.total} phrases, ${s.safe} of them safety${s.signs ? `, ${s.signs} ${s.signs === 1 ? 'sign' : 'signs'}` : ''}</li>`).join('')}</ul>
<h2>Rules and safety</h2><ul><li><a href="authorities.html">Questions for authorities and specialists</a>: ${total} questions</li></ul>
<h2>How to run it</h2><ol><li>Send one page to each reviewer. It is a single file and works offline.</li><li>Safety phrases need two reviewers per language, working separately. A phrase passes when both say Good and their own English matches ours.</li><li>They download their answers and send the CSV file back.</li><li>Make the changes in <code>patterns/</code>, then rebuild and send changed safety phrases back once more.</li><li>Release the allergy card only when its language passes and a food-safety trainer has approved it.</li></ol>`));
console.log(summary.map(s => `${s.lang}: ${s.total} phrases (${s.safe} safety), ${s.signs} signs${s.missed.length ? `; hints not shown: ${s.missed.join(', ')}` : ''}`).join('\n') + `\nAuthority questions: ${total}`);
