import fs from 'fs';
import path from 'path';

// 搜索历史持久化：Railway Volume 挂载 /data 时设 DATA_DIR=/data；本地默认不持久化
const DATA_DIR = process.env.DATA_DIR || null;
const FILE = DATA_DIR ? path.join(DATA_DIR, 'search-history.json') : null;
const MAX_ENTRIES = 200;

export function loadHistory() {
  if (!FILE) return [];
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch {
    return []; // 文件不存在或损坏都从空开始
  }
}

export function saveHistory(history) {
  if (!FILE) return;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(history.slice(-MAX_ENTRIES)));
  } catch (e) {
    console.warn(`⚠️ 历史持久化失败: ${e.message}`); // 持久化失败不影响比价
  }
}
