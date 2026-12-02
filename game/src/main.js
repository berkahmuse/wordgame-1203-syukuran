// main.js — Emberchain game flow: seeded rack, ember chain rule, streak scoring, timer.
import { DICTIONARY, FORGE_WORDS, isWord, findHint } from './dictionary.js';

const $ = id => document.getElementById(id);
const POINTS = [0, 0, 0, 30, 60, 110, 180, 280, 420];
const TILE_VALUE = { a:1,b:3,c:3,d:2,e:1,f:4,g:2,h:4,i:1,j:8,k:5,l:1,m:3,n:1,o:1,p:3,q:10,r:1,s:1,t:1,u:1,v:4,w:4,x:8,y:4,z:10 };
const BAG = 'eeeeeeeeeeeeaaaaaaaaaiiiiiiiiioooooooonnnnnnrrrrrrttttttllllssssuuuuddddgggbbccmmppffhhvvwwyykjxqz';
const params = new URLSearchParams(location.search);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function dailySeed() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }

let rng, seed, rack, typed, chainLetter, score, streak, timeLeft, timer, playing, found, soundOn = true, audio;
function newGame(newSeed) {
  seed = newSeed; rng = mulberry32(seed);
  const forgeWord = FORGE_WORDS[Math.floor(rng() * FORGE_WORDS.length)];
  rack = [...forgeWord, BAG[Math.floor(rng() * BAG.length)]].sort(() => rng() - 0.5)
    .map(letter => ({ letter, used: false }));
  typed = []; chainLetter = null; score = 0; streak = 0; timeLeft = 90;
  found = []; playing = false; clearInterval(timer);
  $('seedLabel').textContent = seed === dailySeed() ? `Daily forge #${seed} — same rack for everyone today.` : `Forge seed #${seed}`;
  render();
}
function drawLetter() { return BAG[Math.floor(rng() * BAG.length)]; }
function refillRack() {
  for (const tile of rack) if (tile.used) { tile.letter = drawLetter(); tile.used = false; }
  const vowels = rack.filter(t => 'aeiou'.includes(t.letter)).length;
  if (vowels < 2) rack[0].letter = 'aeiou'[Math.floor(rng() * 5)];
  if (chainLetter && !rack.some(t => t.letter === chainLetter)) rack[1].letter = chainLetter;
}
function currentWord() { return typed.map(i => rack[i].letter).join(''); }
function multiplier() { return Math.min(3, 1 + streak * 0.25); }

function render(message, kind) {
  $('score').textContent = score;
  $('streak').textContent = '×' + multiplier().toFixed(2).replace(/\.?0+$/, '');
  $('wordCount').textContent = found.length;
  $('clock').textContent = Math.max(0, Math.ceil(timeLeft));
  $('clock').parentElement.classList.toggle('low', playing && timeLeft <= 10);
  $('timefill').style.width = Math.min(100, timeLeft / 90 * 100) + '%';
  const word = currentWord();
  $('typed').innerHTML = word ? [...word].map((ch, i) =>
    `<span class="${i === 0 && chainLetter ? 'emberFirst' : ''}">${ch}</span>`).join('') : '';
  const last = found.slice(-4);
  $('chainRow').innerHTML = last.length
    ? last.map(w => `<span class="chainWord">${w.word.slice(0, -1)}<b>${w.word.slice(-1)}</b></span>`).join('<span class="chainArrow">→</span>')
      + (chainLetter ? `<span class="chainArrow">→ starts with <b>${chainLetter.toUpperCase()}</b></span>` : '')
    : '<span style="color:var(--muted)">Your chain will appear here — each word hands its last letter to the next.</span>';
  if (message) { $('message').textContent = message; $('message').className = kind || ''; }
  $('rack').innerHTML = rack.map((t, i) =>
    `<button class="tile ${t.used ? 'used' : ''} ${chainLetter && t.letter === chainLetter && !t.used ? 'emberTile' : ''}" data-i="${i}" aria-label="letter ${t.letter}">${t.letter.toUpperCase()}<small>${TILE_VALUE[t.letter]}</small></button>`).join('');
  for (const el of $('rack').children) el.onclick = () => pick(+el.dataset.i);
  $('found').innerHTML = found.map(w => `<span>${w.word.toUpperCase()} <b>+${w.points}</b></span>`).join('');
}
function beep(freq, dur = 0.09) {
  if (!soundOn) return;
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = freq; o.type = 'triangle';
  g.gain.setValueAtTime(0.12, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
}
function pick(i) {
  if (!playing || rack[i].used || typed.length >= 8) return;
  rack[i].used = true; typed.push(i); beep(520 + typed.length * 40, 0.05); render();
}
function unpick() { const i = typed.pop(); if (i !== undefined) rack[i].used = false; render(); }
function clearTyped() { for (const i of typed) rack[i].used = false; typed = []; render(); }

function forge() {
  if (!playing) return;
  const word = currentWord();
  const reject = msg => { streak = 0; beep(160, 0.16); $('wordSlot').classList.remove('shake'); void $('wordSlot').offsetWidth; $('wordSlot').classList.add('shake'); render(msg, 'bad'); };
  if (word.length < 3) return reject('Forge at least 3 letters.');
  if (chainLetter && word[0] !== chainLetter) return reject(`The ember demands a word starting with ${chainLetter.toUpperCase()} — "${word.toUpperCase()}" breaks the chain.`);
  if (found.some(w => w.word === word)) return reject(`"${word.toUpperCase()}" is already in your chain.`);
  if (!isWord(word)) return reject(`"${word.toUpperCase()}" is not in the forge dictionary. Streak lost.`);
  const points = Math.round(POINTS[word.length] * multiplier());
  score += points; streak++;
  const bonus = word.length >= 7 ? 5 : word.length >= 6 ? 3 : 0;
  timeLeft = Math.min(99, timeLeft + bonus);
  found.push({ word, points });
  chainLetter = word[word.length - 1];
  typed = []; refillRack(); beep(660 + word.length * 60, 0.14);
  render(`⚒ ${word.toUpperCase()} forged +${points}${bonus ? ` · +${bonus}s` : ''} — next word starts with ${chainLetter.toUpperCase()}.`, 'good');
}
function hint() {
  if (!playing) return;
  const free = rack.filter(t => !t.used).map(t => t.letter);
  const word = findHint(free, chainLetter, new Set(found.map(w => w.word)));
  if (!word) return render('No hint in this rack — shuffle, or forge a short chain-breaker… there is none: shuffle!', 'bad');
  score = Math.max(0, score - 40); streak = 0; clearTyped();
  for (const ch of word) { const i = rack.findIndex(t => !t.used && t.letter === ch); rack[i].used = true; typed.push(i); }
  render(`Hint forged for you: ${word.toUpperCase()} (−40, streak reset). Press FORGE to bank it.`, 'good');
}
function start() {
  $('overlay').classList.add('hidden'); playing = true;
  clearInterval(timer);
  timer = setInterval(() => { timeLeft -= 0.1; if (timeLeft <= 0) endGame(); else render(); }, 100);
  render(chainLetter ? `Next word starts with ${chainLetter.toUpperCase()}.` : 'Forge any word of 3+ letters from the rack.');
}
function grade() {
  return score >= 2600 ? 'MASTER SMITH 🏆' : score >= 1800 ? 'FORGE MASTER' : score >= 1100 ? 'EMBER KEEPER' : score >= 550 ? 'APPRENTICE' : 'SPARK';
}
function endGame() {
  playing = false; clearInterval(timer); timeLeft = 0; beep(330, 0.3);
  const best = found.reduce((a, w) => !a || w.word.length > a.word.length ? w : a, null);
  $('overlayTitle').textContent = grade();
  $('overlayText').textContent = best
    ? `The forge cools. Best word: ${best.word.toUpperCase()} · chain of ${found.length} words. Beat it on a new seed, or replay today's daily rack.`
    : 'The forge cools with no words forged. Start again — any 3-letter word lights the first ember.';
  $('overlayStats').innerHTML =
    `<div><label>SCORE</label><strong>${score}</strong></div><div><label>WORDS</label><strong>${found.length}</strong></div>` +
    `<div><label>BEST WORD</label><strong>${best ? best.word.toUpperCase() : '—'}</strong></div><div><label>SEED</label><strong>#${seed}</strong></div>`;
  $('startBtn').textContent = '⚒ FORGE AGAIN';
  $('overlay').classList.remove('hidden'); render('Time! The chain is complete.', 'good');
}

$('forgeBtn').onclick = forge;
$('clearBtn').onclick = () => playing && clearTyped();
$('shuffleBtn').onclick = () => { if (!playing) return; clearTyped(); rack.sort(() => rng() - 0.5); render('Rack shuffled.'); };
$('hintBtn').onclick = hint;
$('soundBtn').onclick = e => { soundOn = !soundOn; e.target.textContent = soundOn ? '🔊' : '🔇'; };
$('startBtn').onclick = () => { if (!playing && timeLeft <= 0) newGame(seed); start(); };
$('dailyBtn').onclick = () => { newGame(dailySeed()); $('overlay').classList.remove('hidden'); };
$('newBtn').onclick = () => { newGame(Math.floor(Math.random() * 900000) + 100000); $('overlay').classList.remove('hidden'); };
addEventListener('keydown', e => {
  if (!playing) { if (e.key === 'Enter') $('startBtn').click(); return; }
  if (e.key === 'Enter') forge();
  else if (e.key === 'Backspace') { e.preventDefault(); unpick(); }
  else if (e.key === 'Escape') clearTyped();
  else if (e.key === ' ') { e.preventDefault(); $('shuffleBtn').click(); }
  else if (/^[a-zA-Z]$/.test(e.key)) {
    const i = rack.findIndex(t => !t.used && t.letter === e.key.toLowerCase());
    if (i >= 0) pick(i); else render(`No ${e.key.toUpperCase()} tile left in the rack.`, 'bad');
  }
});

// Deterministic screenshot states (?shot=start|play|chain|end&seed=N): real game state, posed.
function poseShot(kind) {
  newGame(Number(params.get('seed')) || 20261203);
  if (kind === 'start') return;
  playing = true; $('overlay').classList.add('hidden');
  const demo = [['flame', 110], ['ember', 138], ['rust', 75], ['torch', 165]];
  for (const [w, p] of demo.slice(0, kind === 'play' ? 2 : 4)) found.push({ word: w, points: p });
  score = found.reduce((s, w) => s + w.points, 0); streak = found.length;
  chainLetter = found[found.length - 1].word.slice(-1);
  timeLeft = kind === 'play' ? 64 : 31;
  rack = [...(kind === 'play' ? 'rustleaf' : 'hotanvil')].map(letter => ({ letter, used: false }));
  const typedWord = kind === 'play' ? 'rust' : 'hot';
  for (const ch of typedWord) { const i = rack.findIndex(t => !t.used && t.letter === ch); rack[i].used = true; typed.push(i); }
  if (kind === 'end') { typed = []; rack.forEach(t => t.used = false); score = 1488; endGame(); return; }
  render(`⚒ ${found[found.length - 1].word.toUpperCase()} forged — next word starts with ${chainLetter.toUpperCase()}.`, 'good');
}
if (params.get('shot')) poseShot(params.get('shot'));
else newGame(Number(params.get('seed')) || dailySeed());
console.log('Emberchain dictionary words:', DICTIONARY.size);
