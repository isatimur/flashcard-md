// Study mode: one HTML file that shows the deck one card at a time.
// Space flips, the arrow keys move, K marks a card known, S shuffles.
// Progress stays in localStorage under a key made from the deck's text.
// The card faces are rendered here, escaped, inside a <template>; the script
// only moves them around, so no user text ever passes through the script.

import { esc } from './text.mjs';
import { expandCards } from './cards.mjs';
import { SIZES } from './layout.mjs';
import { faceHtml, pickTheme, settings, shell, FIT_SCRIPT } from './render.mjs';

/** FNV-1a over the card text: a stable key, so an edited deck starts fresh. */
export function fingerprint(deck) {
  const text = JSON.stringify([deck.title, (deck.cards || []).map((c) => [c.front, c.back])]);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

const STUDY_CSS = `
body.study{min-height:100vh;background:radial-gradient(120% 80% at 50% 0%,#2a2e36 0%,#17191e 62%) fixed,#17191e;color:#eceef2;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column}
.s-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px 28px;padding:22px clamp(16px,4vw,40px) 0;max-width:1100px;width:100%;margin:0 auto}
.s-kicker{font:600 12px/1 ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.12em;text-transform:uppercase;color:#ffe14d}
.s-head h1{font-size:clamp(20px,3vw,28px);line-height:1.15;font-weight:650;margin-top:8px;max-width:30ch}
.s-sub{font-size:14px;color:#a3aab6;margin-top:6px}
.s-progress{min-width:min(320px,100%);flex:0 1 320px}
.s-count{font-size:14px;color:#b9bfca;font-variant-numeric:tabular-nums}
.s-bar{height:6px;border-radius:6px;background:#30343d;margin-top:8px;overflow:hidden}
.s-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#3ddc97,#ffe14d);border-radius:6px;transition:width .3s}
.s-main{flex:1;display:flex;flex-direction:column;align-items:center;gap:22px;padding:28px 16px 36px}
.s-stage{perspective:1600px;display:grid;place-items:center;min-height:40vh}
.s-card{display:block;cursor:pointer;border-radius:4px;outline-offset:6px;zoom:var(--z,1)}
.s-card:focus-visible{outline:3px solid #ffe14d}
.s-flip{position:relative;width:var(--cw);height:var(--ch);transform-style:preserve-3d;transition:transform .5s cubic-bezier(.3,.7,.2,1)}
.s-flip.is-flipped{transform:rotateY(180deg)}
.s-flip.no-anim{transition:none}
.s-flip .face{left:0;top:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 2px 4px rgba(0,0,0,.25),0 24px 60px rgba(0,0,0,.45);border-radius:2px}
.s-flip .face-back{transform:rotateY(180deg)}
.s-known-badge{position:absolute;z-index:3;top:-12px;inset-inline-end:-12px;background:#3ddc97;color:#0d2b1f;font:700 12px/1 system-ui,sans-serif;padding:7px 10px;border-radius:99px;box-shadow:0 4px 12px rgba(0,0,0,.3);transform:translateZ(1px)}
.s-done{text-align:center;max-width:36ch;font-size:18px;line-height:1.5;padding:40px 0}
.s-done b{display:block;font-size:28px;margin-bottom:8px;color:#ffe14d}
.s-controls,.s-tools{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.s-btn{font:600 15px/1 system-ui,sans-serif;color:#eceef2;background:#2a2e36;border:1px solid #3b404b;border-radius:10px;padding:12px 16px;cursor:pointer;display:inline-flex;align-items:center;gap:8px;min-height:44px}
.s-btn:hover{background:#343944}
.s-btn:focus-visible,.s-tools input:focus-visible{outline:3px solid #ffe14d;outline-offset:2px}
.s-btn.primary{background:#ffe14d;color:#17191e;border-color:#ffe14d}
.s-btn.good{background:#1f3b30;border-color:#2f6b52;color:#bff3dc}
.s-btn.good[aria-pressed="true"]{background:#3ddc97;color:#0d2b1f;border-color:#3ddc97}
.s-tools .s-btn{font-weight:500;font-size:14px;min-height:40px;padding:10px 14px;background:transparent}
.s-tools label{display:inline-flex;align-items:center;gap:8px;font-size:14px;color:#c9ced8;padding:0 6px;min-height:40px;cursor:pointer}
.s-tools input{width:18px;height:18px;accent-color:#3ddc97}
kbd{font:600 11px/1 ui-monospace,"SF Mono",Menlo,monospace;border:1px solid currentColor;border-radius:4px;padding:3px 5px;opacity:.7}
.s-keys{font-size:13px;color:#8d94a1;text-align:center}
@media (max-width:560px){.s-btn kbd{display:none}.s-keys{display:none}}
@media (prefers-reduced-motion:reduce){.s-flip,.s-bar i{transition:none}}
`;

const STUDY_SCRIPT = (key) => `(function(){
var KEY=${JSON.stringify(key)};var tpl=document.getElementById('deck');var pairs=[].slice.call(tpl.content.querySelectorAll('.s-pair'));
var N=pairs.length;var all=pairs.map(function(p){return Number(p.getAttribute('data-n'))});
var st={order:all.slice(),known:[],pos:0,skip:true};
try{var saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&Array.isArray(saved.order)&&saved.order.length===N){st=saved}}catch(e){}
var known=new Set(st.known);var flip=document.querySelector('.s-flip');var card=document.querySelector('.s-card');var done=document.querySelector('.s-done');
var count=document.querySelector('.s-count');var bar=document.querySelector('.s-bar i');var kb=document.querySelector('[data-act=known]');var skip=document.querySelector('[data-act=skip]');
skip.checked=st.skip!==false;
function save(){st.known=[].slice.call(known);st.skip=skip.checked;try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
function list(){return skip.checked?st.order.filter(function(n){return !known.has(n)}):st.order}
function zoom(){var cw=flip.offsetWidth||1,ch=flip.offsetHeight||1;var z=Math.min((Math.min(innerWidth-32,820))/cw,(innerHeight*0.56)/ch,2.6);card.style.setProperty('--z',String(Math.max(0.4,z)))}
function show(){var l=list();if(st.pos>=l.length)st.pos=Math.max(0,l.length-1);
 count.textContent=l.length?('Card '+(st.pos+1)+' of '+l.length+' · '+known.size+' of '+N+' known'):(known.size+' of '+N+' known');
 bar.style.width=(N?known.size/N*100:0)+'%';
 if(!l.length){card.hidden=true;done.hidden=false;kb.disabled=true;return}
 card.hidden=false;done.hidden=true;kb.disabled=false;var n=l[st.pos];
 var src=pairs[all.indexOf(n)];flip.classList.add('no-anim');flip.classList.remove('is-flipped');flip.innerHTML='';
 [].forEach.call(src.children,function(f){flip.appendChild(f.cloneNode(true))});
 if(known.has(n)){var b=document.createElement('span');b.className='s-known-badge';b.textContent='Known';flip.appendChild(b)}
 kb.setAttribute('aria-pressed',known.has(n)?'true':'false');card.setAttribute('aria-label','Card '+n+', front. Press Space to flip.');
 zoom();if(window.flashcardFit)window.flashcardFit(flip);flip.offsetWidth;flip.classList.remove('no-anim');save()}
function turn(){if(card.hidden)return;var on=flip.classList.toggle('is-flipped');card.setAttribute('aria-label','Card, '+(on?'back':'front')+'. Press Space to flip.')}
function move(d){var l=list();if(!l.length)return;st.pos=(st.pos+d+l.length)%l.length;show()}
function mark(){var l=list();if(!l.length)return;var n=l[st.pos];if(known.has(n))known.delete(n);else{known.add(n);if(!skip.checked)st.pos=(st.pos+1)%l.length}show()}
function shuffle(){var o=st.order;for(var i=o.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=o[i];o[i]=o[j];o[j]=t}st.pos=0;show()}
function reset(){known.clear();st.order=all.slice();st.pos=0;show()}
var acts={prev:function(){move(-1)},next:function(){move(1)},flip:turn,known:mark,shuffle:shuffle,reset:reset};
document.addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(b&&acts[b.getAttribute('data-act')]){acts[b.getAttribute('data-act')]();if(e.detail)b.blur()}});
card.addEventListener('click',turn);skip.addEventListener('change',function(){st.pos=0;show()});
document.addEventListener('keydown',function(e){if(e.metaKey||e.ctrlKey||e.altKey)return;var t=e.target;var k=e.key;
 if(t&&t.tagName==='INPUT'&&k===' ')return;
 if(k===' '||k==='ArrowUp'||k==='ArrowDown'||(k==='Enter'&&t===card)){e.preventDefault();turn()}
 else if(k==='ArrowRight'){e.preventDefault();move(1)}else if(k==='ArrowLeft'){e.preventDefault();move(-1)}
 else if(k==='k'||k==='K'){mark()}else if(k==='s'||k==='S'){shuffle()}});
addEventListener('resize',zoom);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(window.flashcardFit)window.flashcardFit(flip)});
show();})();`;

/** Render the study page. */
export function renderStudy(deck, opts = {}) {
  const s = settings(deck, opts);
  const theme = pickTheme(s.theme);
  const size = SIZES[s.size];
  if (!size) throw new Error(`unknown size "${s.size}"`);
  const cards = expandCards(deck);
  const pairs = cards.map((c) => `<div class="s-pair" data-n="${c.n}">${faceHtml(c, 'front', theme)}${faceHtml(c, 'back', theme)}</div>`).join('\n');
  const body = `<header class="s-head"><div><p class="s-kicker">Study · ${cards.length} card${cards.length === 1 ? '' : 's'}</p><h1 dir="auto">${esc(deck.title)}</h1>${deck.subtitle ? `<p class="s-sub" dir="auto">${esc(deck.subtitle)}</p>` : ''}</div>
<div class="s-progress"><p class="s-count" aria-live="polite"></p><div class="s-bar"><i></i></div></div></header>
<main class="s-main" id="study">
<div class="s-stage"><div class="s-card" role="button" tabindex="0" aria-label="Card. Press Space to flip."><div class="s-flip"></div></div>
<div class="s-done" hidden><b>All cards known.</b>Shuffle and go again, or turn off “Skip known cards” to review them all.<br><br><button type="button" class="s-btn primary" data-act="reset">Start again</button></div></div>
<nav class="s-controls" aria-label="Study controls"><button type="button" class="s-btn" data-act="prev">← Prev</button><button type="button" class="s-btn primary" data-act="flip">Flip <kbd>Space</kbd></button><button type="button" class="s-btn good" data-act="known" aria-pressed="false">Known <kbd>K</kbd></button><button type="button" class="s-btn" data-act="next">Next →</button></nav>
<div class="s-tools"><button type="button" class="s-btn" data-act="shuffle">Shuffle <kbd>S</kbd></button><label><input type="checkbox" data-act="skip" checked> Skip known cards</label><button type="button" class="s-btn" data-act="reset">Reset progress</button></div>
<p class="s-keys">Space flips · ← → move · K marks known · S shuffles · progress stays in this browser</p>
</main>
<template id="deck">
${pairs}
</template>`;
  const head = `:root{--cw:${size.w}mm;--ch:${size.h}mm;--k:${size.k}}`;
  return shell({
    deck,
    title: `${deck.title} · study`,
    themes: [theme],
    head,
    body,
    webfonts: opts.webfonts !== false,
    extraCss: STUDY_CSS,
    script: `${FIT_SCRIPT}\n${STUDY_SCRIPT(`flashcard-md:${fingerprint(deck)}`)}`,
  }).replace('<body>', '<body class="study">');
}
