# 拍字做工（互動版）全站排行榜 — 部署步驟

Cloudflare Worker ＋ D1，免費額度就夠用。全程用 dash.cloudflare.com 網頁操作，免裝工具。

## 一、開 D1 資料庫

1. 登入 https://dash.cloudflare.com → 左邊選單 **Storage & Databases → D1 SQL Database**
2. **Create Database** → 名稱填 `phahji-rank` → Create
3. 進資料庫 → **Console** 分頁 → 把 `schema.sql` 整份貼上 → **Execute**（跑一次就好）

## 二、開 Worker

1. 左邊選單 **Workers & Pages** → **Create** → **Create Worker**
2. 名稱填 `phahji-rank` → **Deploy**（先部署預設程式沒關係）
3. **Edit code** → 把 `worker.js` 整份貼上蓋掉 → **Deploy**

## 三、綁定 D1

1. Worker 頁面 → **Settings → Bindings** → **Add** → **D1 database**
2. Variable name 填 `RANK_DB`（一定要一模一樣）→ Database 選 `phahji-rank` → Save
3. 綁定後再 **Deploy** 一次（有的介面會自動重部署）

## 四、接上遊戲

1. Worker 首頁有網址，長相：`https://phahji-rank.<你的帳號>.workers.dev`
2. 把這個網址（後面加 `/rank`）告訴 Claude，或自己改 `htmls/game_typing2.html` 裡的：
   ```js
   const RANK_API = '';   // 改成 'https://phahji-rank.<你的帳號>.workers.dev/rank'
   ```
3. 瀏覽器直接開 `https://…workers.dev/rank` 看到 `{"coins":[],"houses":[]}` 就是通了

## 管理

- **刪除灌水／不雅名稱**：D1 → Console → `DELETE FROM rank WHERE nm = '某名稱';`
- **清空全榜**：`DELETE FROM rank;`
- 伺服器端已有防呆：名稱上限 10 字、造型只收遊戲內的 10 款、數值上限、同角色 10 秒內不能重複登記
- 公開寫入的榜擋不住有心人造假成績，發現就用上面的 DELETE 清掉

## 規格

- `GET /rank` → `{coins:[前20], houses:[前20]}`；金幣榜照 🪙（同分比收詞），起厝榜照 🏠 棟數（同棟比進度、再比金幣），蓋 0 棟又無進度的不入起厝榜
- `POST /rank` body：`{id, nm, f, c, w, h, st}`；`id` 是角色的亂數識別碼，同角色再登記會蓋掉舊成績
- CORS 只允許 cho-kang-a-lang.github.io 與本機預覽（localhost:8901／8000）
