// Picture: kids' picture cards. A chunky rounded frame in the tag colour,
// a big picture, round friendly letters, and a bright word on the back.

export default {
  id: 'picture',
  label: "Kids' picture cards",
  mood: 'Big pictures, chunky rounded frames and friendly round letters.',
  fonts: ['Fredoka:wght@500;600;700', 'Baloo+2:wght@500;700'],
  arabic: ['Baloo+Bhaijaan+2:wght@500;700'],
  cjk: ['M+PLUS+Rounded+1c:wght@500;700'],
  css: `
.theme-picture{background:#ffffff;color:#1e1b2e;font-family:"Fredoka","Baloo Bhaijaan 2","M PLUS Rounded 1c","Noto Sans JP","Arial Rounded MT Bold",sans-serif;padding:calc(var(--k)*5mm) calc(var(--k)*5.4mm) calc(var(--k)*4.6mm)}
.theme-picture::before{content:"";position:absolute;inset:calc(var(--k)*2.2mm);border:calc(var(--k)*1.5mm) solid var(--tag);border-radius:calc(var(--k)*5mm);pointer-events:none}
.theme-picture.face-front{background-color:#fff;background-image:radial-gradient(color-mix(in srgb,var(--tag) 16%,transparent) 14%,transparent 15%);background-size:calc(var(--k)*4.2mm) calc(var(--k)*4.2mm)}
.theme-picture .face-top{align-items:center;position:relative;z-index:1}
.theme-picture .face-tag{font-size:.78em;font-weight:600;background:var(--tag);color:var(--tag-ink);border-radius:99em;padding:.12em .75em .1em;letter-spacing:.02em}
.theme-picture .face-num{display:grid;place-items:center;width:calc(var(--k)*5.6mm);height:calc(var(--k)*5.6mm);border-radius:50%;background:var(--tag);color:var(--tag-ink);font-size:.8em;font-weight:700}
.theme-picture .face-body{position:relative;z-index:1;padding:calc(var(--k)*.6mm) 0}
.theme-picture .face-text{font-weight:600;font-size:2.15em;line-height:1.08}
.theme-picture .face-img{height:6.2em;margin-bottom:.2em;filter:drop-shadow(0 .06em 0 rgba(0,0,0,.12))}
.theme-picture.img-only .face-img{height:15em;margin:0 auto}
.theme-picture .face-foot{position:relative;z-index:1;text-align:center;font-family:"Baloo 2","Baloo Bhaijaan 2",sans-serif;font-weight:500;font-size:.92em;color:#4b4760}
.theme-picture .cloze-gap{display:inline-block;min-width:2.4em;background:color-mix(in srgb,var(--tag) 22%,#fff);border-radius:.3em;color:color-mix(in srgb,var(--tag) 75%,#000)}
.theme-picture.face-back{background:color-mix(in srgb,var(--tag) 13%,#fff)}
.theme-picture .face-ref{font-family:"Baloo 2","Baloo Bhaijaan 2",sans-serif;font-weight:500;font-size:.84em;color:#4b4760}
.theme-picture.face-back .face-text{font-weight:700;font-size:2.7em;line-height:1.02;color:color-mix(in srgb,var(--tag) 72%,#120d24);letter-spacing:.005em}
.theme-picture.face-back.is-cloze .face-text{font-weight:600;font-size:1.7em;line-height:1.18;color:#1e1b2e}
.theme-picture .face-note{margin-top:.45em;font-family:"Baloo 2","Baloo Bhaijaan 2",sans-serif;font-weight:500;font-size:1.05em;line-height:1.25;color:#3a3550}
.theme-picture mark.cloze{background:var(--tag);color:var(--tag-ink);border-radius:.25em;padding:0 .2em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
`,
};
