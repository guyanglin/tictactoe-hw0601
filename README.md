# 1142961 HW06 — NEO Tic-Tac-Toe（未來科幻井字棋）

純前端 Web 版（HTML / CSS / JavaScript，無需安裝、無外部相依）。直接開啟 `index.html` 即可遊玩。

## 功能
- **玩家 vs 電腦**：玩家 X 先手，電腦 O 後手，使用 Minimax 演算法，**保證不敗**（`node test-ai.js` 會窮舉 X 所有走法驗證電腦不輸）。
- **雙人對戰**：同一裝置輪流落子。
- 動畫：棋子（X / O）從天而降並產生衝擊波與粒子；獲勝光束連線＋彩帶、失敗故障（Glitch）特效、平手震動；比分記錄。
- 未來科幻風格：霓虹發光、移動網格地平線、掃描線。
- **3D 立體棋盤**：有厚度的棋盤與立體疊層棋子，移動滑鼠（手機可滑動）即可轉動視角，光澤隨游標移動；閒置時自動緩慢擺動。
- **科幻背景音樂**：以 WebAudio 即時合成（氛圍和絃、低音脈衝、回音琶音、鼓點），無需音檔；瀏覽器規定需先點擊一次才會出聲，可用「音樂」鈕或 M 鍵開關。
- 音效（WebAudio 合成，可關閉）；鍵盤 1–9 落子、R 再來一局；支援手機。

## 發佈到 GitHub Pages
```
git remote add origin https://github.com/<你的帳號>/tictactoe-hw06.git
git push -u origin main
```
然後到 Repository → Settings → Pages，Source 選 `main` / `(root)`，即可得到線上網址。
