-- 拍字做工（互動版）全站排行榜
-- D1 Console 內底貼這段執行一擺就好
CREATE TABLE IF NOT EXISTS rank (
  id TEXT PRIMARY KEY,   -- 角色ê亂數識別碼（upsert 用，仝角色閣登記就蓋過）
  nm TEXT NOT NULL,      -- 玩家家己填ê姓名（上濟 10 字）
  f  TEXT NOT NULL,      -- 角色造型 emoji
  c  INTEGER NOT NULL DEFAULT 0,   -- 金幣
  w  INTEGER NOT NULL DEFAULT 0,   -- 收詞數
  h  INTEGER NOT NULL DEFAULT 0,   -- 起好ê厝
  st INTEGER NOT NULL DEFAULT 0,   -- 這棟ê進度（0〜5）
  t  INTEGER NOT NULL              -- 上尾登記時間（ms）
);
CREATE INDEX IF NOT EXISTS idx_rank_c ON rank (c DESC);
CREATE INDEX IF NOT EXISTS idx_rank_h ON rank (h DESC, st DESC, c DESC);
