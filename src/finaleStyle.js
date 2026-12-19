import css from './finale.css'
const style = document.createElement('style')
style.textContent = css
document.head.append(style)
document.body.insertAdjacentHTML(
  'beforeend',
  `
<section id="finale" hidden>
<div id="finalHud">
 <div id="finalWarning"></div>
 <div id="finalClock"></div>
</div>
<div id="finalLine"></div><div id="finalCredit"></div><div id="finalShade"></div>
<div id="finalPause" class="front" hidden><div><h1>Delivery on hold</h1><nav class="choices"><button id="finalResume" data-icon="play" class="start">Resume</button>
<button id="finalRestart" data-icon="restart">Restart run</button><button id="finalExit" data-icon="home">Title screen</button></nav></div></div>
</section>`,
)
