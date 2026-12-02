// Tagged: bold, colour-coded by tag. The front is a full-bleed block in the
// card's tag colour with a heavy condensed headline; the back is white with
// a colour spine, so a sorted pile reads like a shelf of folders.

export default {
  id: 'tagged',
  label: 'Bold colour-coded',
  mood: 'Full-bleed colour per tag, heavy condensed type. Sort a pile at a glance.',
  fonts: ['Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,400..800', 'IBM+Plex+Mono:wght@500;600'],
  arabic: ['Noto+Kufi+Arabic:wght@400;600;800'],
  cjk: ['Zen+Kaku+Gothic+New:wght@500;700'],
  css: `
.theme-tagged{font-family:"Bricolage Grotesque","Arial Narrow","Noto Kufi Arabic","Zen Kaku Gothic New","Noto Sans JP",sans-serif;padding:calc(var(--k)*3.6mm) calc(var(--k)*4.4mm) calc(var(--k)*3.8mm)}
.theme-tagged.face-front{background:var(--tag);color:var(--tag-ink)}
.theme-tagged.face-front::after{content:"";position:absolute;inset-inline-end:calc(var(--k)*-14mm);bottom:calc(var(--k)*-18mm);width:calc(var(--k)*44mm);height:calc(var(--k)*44mm);border-radius:50%;background:currentColor;opacity:.1;pointer-events:none}
.theme-tagged .face-top{font-family:"IBM Plex Mono",ui-monospace,monospace;align-items:center}
.theme-tagged .face-tags{gap:.45em}
.theme-tagged .face-tag{font-size:.74em;font-weight:600;letter-spacing:.12em;text-transform:uppercase;border:calc(var(--k)*.32mm) solid currentColor;border-radius:99em;padding:.18em .7em .14em}
.theme-tagged .face-tag+.face-tag{opacity:.75}
.theme-tagged .face-num{font-size:.78em;font-weight:600;letter-spacing:.06em}
.theme-tagged .face-num::before{content:"#"}
.theme-tagged .face-body{align-items:flex-end;justify-content:flex-start;padding-top:calc(var(--k)*1.6mm)}
.theme-tagged .face-fit{width:100%;text-align:start;position:relative;z-index:1}
.theme-tagged .face-text{font-weight:800;font-stretch:78%;font-size:2.35em;line-height:.98;letter-spacing:-.012em;font-variation-settings:"opsz" 96}
.theme-tagged .face-img{margin:0 0 .35em;border-radius:calc(var(--k)*1.2mm);background:#fff}
.theme-tagged .face-foot{position:relative;z-index:1;font-family:"IBM Plex Mono",ui-monospace,monospace;font-size:.78em;font-weight:500;margin-top:calc(var(--k)*1.4mm);opacity:.9}
.theme-tagged .face-hint::before{content:"→ "}
.theme-tagged .cloze-gap{display:inline-block;min-width:2.6em;padding:0 .2em;background:var(--tag-ink);color:var(--tag);border-radius:.12em;font-stretch:100%;font-size:.8em;vertical-align:.08em}
.theme-tagged.face-back{background:#ffffff;color:#141414;border-inline-start:calc(var(--k)*3.4mm) solid var(--tag);padding-inline-start:calc(var(--k)*4.2mm)}
.theme-tagged .face-ref{font-size:.74em;font-weight:500;letter-spacing:.02em;color:#5c5f66}
.theme-tagged.face-back .face-num{color:var(--tag);filter:saturate(1.1) brightness(.85)}
.theme-tagged.face-back .face-text{font-weight:700;font-stretch:88%;font-size:2em;line-height:1.04;letter-spacing:-.008em}
.theme-tagged.face-back.is-cloze .face-text{font-weight:600;font-stretch:96%;font-size:1.5em;line-height:1.16}
.theme-tagged .face-note{margin-top:.5em;font-size:.98em;line-height:1.3;font-weight:400;color:#44474f;font-stretch:100%}
.theme-tagged mark.cloze{background:var(--tag);color:var(--tag-ink);padding:0 .18em;border-radius:.1em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
`,
};
