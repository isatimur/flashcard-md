// Chalk: a slate chalkboard. Chalk lettering on the front, a teacher's hand
// on the back, a hand-drawn frame and coloured chalk for tags and answers.
// Prints dark: use it for small decks, or keep it for the study page.

const SLATE = '#22362f';
const CHALK = '#f3f1ea';
const YELLOW = '#f6d662';
const MINT = '#a8d8c4';
const TEXTURE = `radial-gradient(ellipse 60% 45% at 18% 22%,rgba(255,255,255,.085),transparent 70%),radial-gradient(ellipse 50% 40% at 85% 80%,rgba(255,255,255,.06),transparent 70%),radial-gradient(ellipse 30% 22% at 70% 18%,rgba(255,255,255,.04),transparent 70%),repeating-linear-gradient(-18deg,rgba(255,255,255,.018) 0,rgba(255,255,255,.018) .5mm,transparent .5mm,transparent 2.2mm)`;

export default {
  id: 'chalk',
  label: 'Chalkboard',
  mood: 'Chalk on slate: lettered prompts, a handwritten answer, coloured chalk.',
  fonts: ['Fredericka+the+Great', 'Patrick+Hand'],
  arabic: ['Aref+Ruqaa:wght@400;700'],
  cjk: ['Yomogi'],
  css: `
.theme-chalk{background:${TEXTURE},${SLATE};color:${CHALK};font-family:"Patrick Hand","Aref Ruqaa","Yomogi","Noto Sans JP","Comic Sans MS",cursive;padding:calc(var(--k)*4.4mm) calc(var(--k)*5.4mm) calc(var(--k)*4mm);text-shadow:0 0 .06em rgba(243,241,234,.55)}
.theme-chalk::before{content:"";position:absolute;inset:calc(var(--k)*2.2mm);border:calc(var(--k)*.4mm) solid rgba(243,241,234,.32);border-radius:calc(var(--k)*1.4mm) calc(var(--k)*.6mm) calc(var(--k)*1.8mm) calc(var(--k)*.8mm);pointer-events:none}
.theme-chalk .face-top{align-items:center}
.theme-chalk .face-tags{gap:.6em}
.theme-chalk .face-tag{font-size:.92em;color:${YELLOW};letter-spacing:.03em}
.theme-chalk .face-tag::before{content:"✶ "}
.theme-chalk .face-num{font-size:.92em;color:${MINT}}
.theme-chalk .face-body{padding:calc(var(--k)*1mm) 0}
.theme-chalk .face-text{font-family:"Fredericka the Great","Aref Ruqaa","Yomogi","Noto Sans JP",serif;font-size:2.05em;line-height:1.16;letter-spacing:.01em}
.theme-chalk .face-img{background:${CHALK};border-radius:calc(var(--k)*1mm);padding:.15em;transform:rotate(-1.5deg)}
.theme-chalk .face-foot{text-align:center;font-size:.96em;color:${MINT}}
.theme-chalk .face-hint::before{content:"psst: "}
.theme-chalk .cloze-gap{display:inline-block;min-width:2.6em;color:${YELLOW};border-bottom:calc(var(--k)*.4mm) dashed ${YELLOW};font-family:"Patrick Hand",cursive}
.theme-chalk.face-back{background:${TEXTURE},#1f312b}
.theme-chalk .face-ref{font-size:.9em;color:${MINT}}
.theme-chalk.face-back .face-text{font-family:"Patrick Hand","Aref Ruqaa","Yomogi","Noto Sans JP",cursive;font-size:2.15em;line-height:1.12}
.theme-chalk.face-back.is-cloze .face-text{font-size:1.75em;line-height:1.22}
.theme-chalk .face-note{margin-top:.4em;font-size:1.06em;line-height:1.25;color:${MINT}}
.theme-chalk mark.cloze{background:none;color:${YELLOW};text-decoration:underline wavy rgba(246,214,98,.8);text-decoration-thickness:calc(var(--k)*.3mm);text-underline-offset:.2em}
.theme-chalk sup,.theme-chalk sub{color:${YELLOW}}
`,
};
