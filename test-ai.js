// 驗證：電腦（O，後手）面對 X 所有可能走法都不會輸。  執行：node test-ai.js
const { winner, aiMove } = require('./game.js');
let games = 0, xWins = 0, oWins = 0, draws = 0;
function play(b, turn) {
  const w = winner(b);
  if (w) { games++; w.p === 'X' ? xWins++ : oWins++; return; }
  if (b.every(Boolean)) { games++; draws++; return; }
  if (turn === 'X') {
    for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = 'X'; play(b, 'O'); b[i] = null; }
  } else {
    const m = aiMove(b.slice(), 'O'); b[m] = 'O'; play(b, 'X'); b[m] = null;
  }
}
play(Array(9).fill(null), 'X');
console.log({ games, xWins, oWins, draws });
if (xWins) { console.error('FAIL: 電腦輸了'); process.exit(1); }
console.log('PASS: 電腦不敗');
