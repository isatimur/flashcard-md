// Kanso: minimal Japanese study card. A large mincho prompt in open space,
// the card number in a red hanko seal, and a quiet gothic answer on the back.

const SUMI = '#1f1f1f';
const SHU = '#c8302c';
const PAPER = '#fbfaf7';
const MUTED = '#8a8782';

export default {
  id: 'kanso',
  label: 'Minimal Japanese study',
  mood: 'Open space, a mincho prompt and a red seal. Calm, for long study sessions.',
  fonts: ['Shippori+Mincho:wght@500;700', 'Zen+Kaku+Gothic+New:wght@400;500;700'],
  arabic: ['Noto+Naskh+Arabic:wght@400;700'],
  cjk: [],
  css: `
.theme-kanso{background:${PAPER};color:${SUMI};font-family:"Zen Kaku Gothic New","Hiragino Sans","Noto Naskh Arabic","Noto Sans JP",sans-serif;padding:calc(var(--k)*4.2mm) calc(var(--k)*5mm) calc(var(--k)*3.8mm)}
.theme-kanso .face-top{align-items:flex-start}
.theme-kanso .face-tags{gap:.9em}
.theme-kanso .face-tag{font-size:.7em;font-weight:500;letter-spacing:.28em;text-transform:uppercase;color:${MUTED}}
.theme-kanso .face-num{display:grid;place-items:center;min-width:calc(var(--k)*6.4mm);height:calc(var(--k)*6.4mm);padding:0 .25em;background:${SHU};color:${PAPER};font-family:"Shippori Mincho",serif;font-weight:700;font-size:.82em;border-radius:calc(var(--k)*.6mm);transform:rotate(-2deg)}
.theme-kanso .face-body{padding:calc(var(--k)*1mm) 0}
.theme-kanso .face-text{font-family:"Shippori Mincho","Hiragino Mincho ProN","Yu Mincho","Noto Naskh Arabic","Noto Serif JP",serif;font-weight:500;font-size:3.1em;line-height:1.18;letter-spacing:.02em}
.theme-kanso.face-front.is-cloze .face-text{font-size:2.2em;line-height:1.32}
.theme-kanso .face-img{filter:grayscale(.2)}
.theme-kanso .face-foot{display:flex;align-items:center;gap:.8em;font-size:.8em;color:${MUTED};letter-spacing:.04em}
.theme-kanso .face-foot::before{content:"";flex:none;width:calc(var(--k)*7mm);height:calc(var(--k)*.3mm);background:${SHU}}
.theme-kanso .cloze-gap{display:inline-block;min-width:2.4em;color:${SHU};font-weight:400;letter-spacing:.1em}
.theme-kanso.face-back .face-num{background:transparent;color:${SHU};box-shadow:inset 0 0 0 calc(var(--k)*.35mm) ${SHU}}
.theme-kanso .face-ref{font-family:"Shippori Mincho","Hiragino Mincho ProN","Noto Naskh Arabic",serif;font-size:.86em;color:${MUTED};letter-spacing:.04em;padding-top:.3em}
.theme-kanso.face-back .face-text{font-family:"Zen Kaku Gothic New","Hiragino Sans","Noto Naskh Arabic","Noto Sans JP",sans-serif;font-weight:500;font-size:1.8em;line-height:1.32;letter-spacing:.01em}
.theme-kanso.face-back.is-cloze .face-text{font-family:"Shippori Mincho","Hiragino Mincho ProN","Noto Naskh Arabic",serif;font-size:1.55em;line-height:1.45}
.theme-kanso .face-note{margin-top:.7em;padding-top:.6em;border-top:calc(var(--k)*.25mm) solid #e3e0da;font-size:.92em;line-height:1.5;color:#5d5a55}
.theme-kanso mark.cloze{background:none;color:${SHU};font-weight:700;text-decoration:underline;text-decoration-thickness:calc(var(--k)*.35mm);text-underline-offset:.22em}
`,
};
