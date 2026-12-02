// Index: the classic ruled index card. The question is typed on a plain
// face under a red header rule; the answer is handwritten in blue-black ink
// on pale blue rules. Cloze answers get a yellow highlighter stroke.
// Every length scales with --k (the card size), so one theme fits all sizes.

const INK = '#1d2433';
const PEN = '#1d3c8f';
const RED = '#d8433f';
const RULE = '#b9d0ea';
const STOCK = '#fdfdfb';
const HIGHLIGHT = 'linear-gradient(100deg,rgba(255,229,77,0) 0,rgba(255,229,77,.95) 4%,rgba(255,236,110,.85) 94%,rgba(255,229,77,0) 100%)';

export default {
  id: 'index',
  label: 'Index card classic',
  mood: 'A ruled index card: typed question, handwritten answer, one red rule.',
  fonts: ['Courier+Prime:ital,wght@0,400;0,700;1,400', 'Kalam:wght@400;700'],
  arabic: ['Noto+Naskh+Arabic:wght@400;700'],
  cjk: ['Klee+One:wght@400;600'],
  css: `
.theme-index{background:${STOCK};color:${INK};font-family:"Courier Prime","Courier New","Noto Naskh Arabic","Klee One","Noto Sans JP",ui-monospace,monospace;padding:calc(var(--k)*3.2mm) calc(var(--k)*4.4mm) calc(var(--k)*3.4mm)}
.theme-index .face-top{height:calc(var(--k)*6.4mm);align-items:center;border-bottom:calc(var(--k)*.45mm) solid ${RED};margin:0 calc(var(--k)*-4.4mm);padding:0 calc(var(--k)*4.4mm)}
.theme-index .face-tags{gap:.7em}
.theme-index .face-tag{font-size:.78em;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${RED}}
.theme-index .face-num{font-size:.8em;color:#7d8597}
.theme-index .face-num::before{content:"№ ";letter-spacing:0}
.theme-index .face-body{padding:calc(var(--k)*1.5mm) 0}
.theme-index .face-text{font-weight:700;font-size:1.75em;line-height:1.16;letter-spacing:-.01em}
.theme-index .face-img{border:calc(var(--k)*.3mm) solid ${INK};background:#fff;padding:.15em}
.theme-index .face-foot{text-align:center;font-style:italic;font-size:.86em;color:#5b6375}
.theme-index .face-hint::before{content:"hint · ";font-style:normal;color:${RED}}
.theme-index .cloze-gap{display:inline-block;min-width:3.2em;border-bottom:calc(var(--k)*.45mm) solid ${RED};color:${RED};font-weight:400}
.theme-index.face-back{background-color:${STOCK};background-image:repeating-linear-gradient(to bottom,transparent 0,transparent calc(var(--k)*6.1mm - .28mm),${RULE} calc(var(--k)*6.1mm - .28mm),${RULE} calc(var(--k)*6.1mm));background-position:0 calc(var(--k)*9.6mm - .28mm)}
.theme-index.face-back .face-top{background:${STOCK}}
.theme-index .face-ref{font-size:.8em;color:#7d8597}
.theme-index.face-back .face-fit{font-family:"Kalam","Noto Naskh Arabic","Klee One","Noto Sans JP","Comic Sans MS",cursive;color:${PEN}}
.theme-index.face-back .face-text{font-weight:400;font-size:1.95em;line-height:1.22;letter-spacing:0}
.theme-index.face-back.is-cloze .face-text{font-family:"Courier Prime","Courier New","Noto Naskh Arabic","Klee One",monospace;color:${INK};font-size:1.6em}
.theme-index .face-note{margin-top:.45em;font-size:1.02em;line-height:1.3;color:#4a5f99}
.theme-index mark.cloze{color:${INK};background:${HIGHLIGHT};padding:0 .12em;border-radius:.15em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
`,
};
