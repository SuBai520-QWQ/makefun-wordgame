import { HOW_TO_PLAY, ROUND_LENGTH, WORDS } from './data.js';
import { getSuggestions, scoreWord } from './game.js';

const app = document.querySelector('#app');
const srStatus = document.querySelector('#sr-status');

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
}

function letterTiles(bank, returned) {
  return Object.entries(bank)
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([letter, count]) => `<span class="letter-tile ${returned.includes(letter) ? 'tile-returned' : ''}" aria-label="${letter}, ${count} available${returned.includes(letter) ? ', saved bridge' : ''}"><b>${letter}</b><small>${count > 1 ? `×${count}` : '·'}</small></span>`)
    .join('');
}

function chainMarkup(chain, history) {
  if (!chain.length) return '<span class="chain-empty">Your chain will appear here</span>';
  return chain.map((word, index) => {
    const saved = new Set(history[index].returned);
    const letters = [...word].map((letter) => {
      if (!saved.delete(letter)) return letter;
      return `<mark>${letter}</mark>`;
    }).join('');
    return `<span class="chain-word"><b>${letters}</b><small>${String(index + 1).padStart(2, '0')} · +${history[index].points}</small></span>${index < chain.length - 1 ? '<span class="chain-link" aria-hidden="true">↗</span>' : ''}`;
  }).join('');
}

function shell(content, active = '') {
  return `<div class="page-shell ${active ? `page-${active}` : ''}">
    <header class="topbar">
      <button class="brand" data-action="home" aria-label="Return to KINSHIP home"><span class="brand-mark">K</span><span>KINSHIP</span></button>
      <div class="topbar-note"><span class="dot"></span> shared-letter wordplay</div>
      <button class="help-button" data-action="howto" aria-label="How to play">?</button>
    </header>
    ${content}
    <footer class="footer"><span>Five threads. One bright chain.</span><span>© 2026 KINSHIP</span></footer>
  </div>`;
}

function introView() {
  return shell(`<section class="intro-grid">
    <div class="intro-copy">
      <p class="eyebrow">A shared-letter word game</p>
      <h1>Keep the<br><em>kinship.</em></h1>
      <p class="lede">Spend letters to weave a five-word chain. Shared letters return to your loom, so the smartest word is rarely the longest one.</p>
      <button class="primary-button" data-action="start">Start weaving <span>→</span></button>
      <div class="micro-note">No timer. Just five thoughtful words.<br><span class="keycap">ENTER</span> weave &nbsp; <span class="keycap">H</span> help outside the word box</div>
    </div>
    <div class="loom-card" aria-label="Example word chain">
      <div class="loom-glow"></div>
      <div class="loom-header"><span>THE LOOM</span><span>EXAMPLE CHAIN</span></div>
      <div class="example-chain"><span>STAR</span><i>↗</i><span>ROSE</span><i>↗</i><span>SEED</span></div>
      <div class="loom-divider"></div>
      <div class="loom-meta"><span class="mini-bridge">R</span><span class="mini-bridge">S</span><span>STAR → ROSE saves both shared letters</span></div>
      <div class="letter-preview"><span>R</span><span>S</span><span>+</span><span>E</span><span>D</span></div>
      <p class="loom-caption">Long words score. Clever bridges score more.</p>
    </div>
  </section>
  <section class="how-strip">
    ${HOW_TO_PLAY.map((step) => `<article class="how-card"><span class="step-number">${step.label}</span><div><h2>${step.title}</h2><p>${step.text}</p></div></article>`).join('')}
  </section>
  <p class="intro-footnote">10 per letter · 12 per distinct shared letter · 5 per earlier word &nbsp; / &nbsp; ${WORDS.length} curated words · free suggestions in every turn</p>`, 'intro');
}

function playView(state) {
  const suggestions = getSuggestions(state);
  const progress = Math.min(100, (state.turn / ROUND_LENGTH) * 100);
  const previous = state.chain.at(-1);
  return shell(`<section class="game-wrap">
    <div class="game-heading">
      <div><p class="eyebrow">Five words to bloom / no timer</p><h1>Build your chain.</h1></div>
      <div class="score-stack"><span>THREAD SCORE</span><strong>${String(state.score).padStart(3, '0')}</strong></div>
    </div>
    <div class="progress-row"><span>CHAIN <b>${state.turn} / ${ROUND_LENGTH}</b></span><div class="progress-track" role="progressbar" aria-label="Words woven" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${state.turn}"><div style="width:${progress}%"></div></div><span class="streak">${ROUND_LENGTH - state.turn} to bloom</span></div>
    <div class="game-grid">
      <section class="board-card">
        <div class="board-label"><span>YOUR WORD CHAIN</span><span class="live-pill"><i></i> LIVE</span></div>
        <div class="chain-row">${chainMarkup(state.chain, state.history)}</div>
        <div class="bridge-callout"><span class="bridge-icon">↗</span><p>${previous ? `Share a letter with <b>${escapeHtml(previous)}</b> to keep the kinship.` : 'Your first word sets the thread. Make it count.'}</p></div>
      </section>
      <aside class="bank-card">
        <div class="board-label"><span>THE LETTER LOOM</span><span>${Object.values(state.bank).reduce((a,b) => a + b, 0)} tiles</span></div>
        <div class="letter-bank">${letterTiles(state.bank, state.lastReturned)}</div>
        <p class="bank-caption">Cream = available · amber = a saved bridge.<br>Use every tile you need, including repeats.</p>
        <div class="next-draw"><span>NEXT DRAW</span>${state.bag.slice(0, 2).map((letter) => `<b>${letter}</b>`).join('')}<small>after your next word</small></div>
      </aside>
    </div>
    <section class="input-card">
      <form data-action="submit-word" autocomplete="off">
        <label for="word-input">Choose your next thread</label>
        <div class="input-row"><input id="word-input" name="word" type="text" maxlength="32" spellcheck="false" autocapitalize="characters" placeholder="type a word…" aria-describedby="message-line"><button class="submit-button" type="submit">Weave <span aria-hidden="true">↗</span></button></div>
      </form>
      <div class="feedback-line tone-${state.messageTone}" id="message-line"><span class="feedback-mark">${state.messageTone === 'good' ? '✦' : state.messageTone === 'warn' ? '!' : '·'}</span>${escapeHtml(state.message)}</div>
      <div class="suggestion-row"><span class="suggestion-label">FITS YOUR LOOM</span>${suggestions.map((word) => `<button class="suggestion" data-word="${word}" aria-label="Use ${word}, worth ${scoreWord(state, word).points} points">${word.toLowerCase()} <span>+${scoreWord(state, word).points}</span></button>`).join('')}<button class="hint-button" data-action="hint">HINT <span aria-hidden="true">⌁</span></button></div>
      ${state.hint ? `<div class="hint-banner">Suggestions are free. Click <b>${state.hint.toLowerCase()}</b> above, then press Enter to weave it.</div>` : ''}
    </section>
    <div class="game-tip"><span>The twist</span> Spend your word, save each distinct shared letter, then draw two tiles.<br><b>10</b> per letter + <b>12</b> per distinct shared letter + <b>5</b> per earlier word.</div>
    <p class="controls-note">3–9 letters · no repeated words · ${WORDS.length}-word loom &nbsp; / &nbsp; Enter to weave · ? for rules · Esc to return from help</p>
  </section>`, 'play');
}

function endView(state) {
  const bloomed = state.outcome === 'bloomed';
  const bridges = state.history.reduce((sum, move) => sum + move.shared.length, 0);
  const lengthPoints = state.history.reduce((sum, move) => sum + move.lengthPoints, 0);
  const bridgePoints = state.history.reduce((sum, move) => sum + move.bridgePoints, 0);
  const chainPoints = state.history.reduce((sum, move) => sum + move.chainPoints, 0);
  return shell(`<section class="end-wrap">
    <div class="end-hero"><p class="eyebrow">Round complete / ${bloomed ? 'chain in bloom' : 'no threads left'}</p><div class="bloom-mark" aria-hidden="true">✦</div><h1>${bloomed ? 'You kept<br><em>the kinship.</em>' : 'Every thread<br><em>teaches.</em>'}</h1><p class="lede">${bloomed ? 'Five words woven. Your shared bridges kept the loom humming.' : `No unused loom word fits your tiles and your last word. Your ${state.turn}-word chain still counts. Try saving more shared letters next time.`}</p></div>
    <div class="result-card">
      <div class="result-top"><span>FINAL THREAD SCORE</span><strong>${String(state.score).padStart(3, '0')}</strong></div>
      <div class="result-chain">${chainMarkup(state.chain, state.history)}</div>
      <div class="result-stats"><div><b>${state.chain.length} / 5</b><span>words woven</span></div><div><b>${bridges}</b><span>shared letters</span></div><div><b>${state.lastReturned.join(' · ')}</b><span>last saved</span></div></div>
      <p class="score-breakdown">${lengthPoints} letters + ${bridgePoints} shared + ${chainPoints} chain = <b>${state.score}</b></p>
      <button class="primary-button" data-action="restart">Weave another <span>→</span></button>
    </div>
    <div class="end-note"><span class="mini-bridge">↗</span><span>Same starting loom. A different chain. Can you weave a better score?</span></div>
  </section>`, 'end');
}

function howToView(state) {
  return shell(`<section class="how-page"><div class="how-heading"><p class="eyebrow">The short version</p><h1>How to play<br><em>KINSHIP.</em></h1><p class="lede">A word chain where the letters you share are also the letters you save.</p><div class="rule-box"><span class="rule-icon" aria-hidden="true">↗</span><div><b>The unusual bit</b><p>STAR → ROSE saves R and S. ROSE → SEED saves S and E. Only one tile of each shared letter returns, even if it appears twice.</p></div></div><p class="help-controls"><b>Keyboard & mouse</b><br>Type a word, then Enter or click Weave.<br>Click a suggestion to fill the word box.<br>Click ? for help; Esc returns to your round.<br>Help and hints keep your score and tiles.</p></div><div class="how-detail">${HOW_TO_PLAY.map((step) => `<article class="detail-row"><span class="step-number">${step.label}</span><div><h2>${step.title}</h2><p>${step.text}</p></div></article>`).join('')}<div class="scoring-rule"><b>Every word scores</b><p>10 × letters + 12 × distinct shared letters<br>+ 5 × earlier words in your chain.</p><p>First word: no shared-letter or chain bonus.</p></div><button class="primary-button" data-action="${state.screen === 'intro' ? 'start' : 'close-help'}">${state.screen === 'intro' ? 'Start weaving' : state.screen === 'play' ? 'Back to my chain' : 'Back to my result'} <span aria-hidden="true">→</span></button><details class="word-list"><summary>Our ${WORDS.length} loom words · no repeats</summary><p>Suggestions use this complete offline word list. Plurals and other words count only when listed here.</p><p>${WORDS.map((word) => word.toLowerCase()).join(' · ')}</p></details></div></section>`, 'how');
}

export function render(state, screenOverride = null) {
  if (screenOverride === 'how') app.innerHTML = howToView(state);
  else if (state.screen === 'intro') app.innerHTML = introView();
  else if (state.screen === 'end') app.innerHTML = endView(state);
  else app.innerHTML = playView(state);
  srStatus.textContent = screenOverride === 'how' ? 'How to play. Press Escape to return.' : state.message;
}
