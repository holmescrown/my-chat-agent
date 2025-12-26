-- 创建消息存储表
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content TEXT NOT NULL,
  role TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- (可选) 创建索引以提高查询速度
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);