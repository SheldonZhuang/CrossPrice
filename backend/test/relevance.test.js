import { test } from 'node:test';
import assert from 'node:assert';
import { isRelevant } from '../src/services/relevance.js';

test('isRelevant 标题命中全部核心 token', () => {
  assert.equal(isRelevant('Boiron, Camilia®, Teething Relief, 30 Doses', ['camilia', 'boiron']), true);
  assert.equal(isRelevant('布瓦宏, Camilia®，出牙缓解，30 剂', ['camilia']), true);
  assert.equal(isRelevant('布瓦宏 Camilia 出牙缓解', ['布瓦宏', 'camilia']), true);
});

test('isRelevant 缺失任一 token 判不相关', () => {
  assert.equal(isRelevant('TheraBreath, Fresh Breath, Oral Rinse', ['camilia', 'boiron']), false);
  assert.equal(isRelevant('Life-flo, Pure Magnesium Oil Spray', ['camilia', 'boiron']), false);
});

test('isRelevant 空 token 集视为通过（不误伤）', () => {
  assert.equal(isRelevant('任意标题', []), true);
});
