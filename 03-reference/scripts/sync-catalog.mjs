// 将 02-inputs/data/catalog.json（唯一数据源）同步为前端静态导入文件。
// 用法：在 03-reference 目录执行 npm run sync:catalog；测试会校验两份文件逐字节一致。
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const source = resolve(root, '../02-inputs/data/catalog.json');
const target = resolve(root, 'src/data/catalog.json');

if (!existsSync(source)) {
  console.error('找不到数据源：' + source);
  process.exit(1);
}
const raw = readFileSync(source, 'utf8');
JSON.parse(raw);
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, raw, 'utf8');
console.log('已同步 ' + (raw.length) + ' 字节到 src/data/catalog.json');

