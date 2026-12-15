import { test } from 'node:test'
import assert from 'node:assert/strict'
import { passStats, stageGroup } from '../src/admin/passRate.js'

const sel = (kind, ...stages) => ({ kind, stages: stages.map(([name, status = 'todo', extra]) => ({ name, status, ...extra })) })

test('环节名按关键词归类，合在一起的按 面试 > GD > 笔试 > 书类 算', () => {
  const cases = {
    ES: 'doc', 書類選考: 'doc', 'エントリーシート提出': 'doc', '履歴書提出': 'doc',
    SPI: 'test', 'WEBテスト（SPI）': 'test', 適性検査: 'test', 'コーディングテスト': 'test', '書類選考＋適性検査': 'test',
    '一次選考（GD）': 'gd', '1次選考（グループワーク）': 'gd',
    一次面接: 'interview', '一次面接＋SPI': 'interview', 人事面談: 'interview', 最終面接: 'interview',
    カジュアル面談: '', リクルーター面談: '', 説明会: '', エントリー: '', 内々定: '', 'ES PDF再送': '', '参加可否の返信＋履歴書提出': '',
  }
  for (const [name, group] of Object.entries(cases)) assert.equal(stageGroup(name), group, name)
})

test('做完且后面已开始算过，最后一步做完算等结果，out 算挂，辞退错过不算', () => {
  const list = [
    sel('本選考', ['ES', 'done'], ['SPI', 'done'], ['一次面接', 'todo', { date: '2026-12-20' }]), // ES、SPI 过；面试未开始
    sel('本選考', ['ES', 'done'], ['適性検査', 'todo']), // ES 等结果
    sel('本選考', ['ES', 'fail'], ['一次面接']),
    sel('本選考', ['ES', 'done', { passed: true }], ['SPI', 'missed']), // 点过「过了」；SPI 错过不算
    sel('本選考', ['ES', 'done'], ['一次面接', 'decline']), // 后面辞退 = ES 过了
    sel('インターン', ['ES', 'fail']), // 别的种类不混进来
    sel('イベント', ['ES', 'fail']),
  ]
  const s = passStats(list, '本選考')
  assert.deepEqual(s.doc, { pass: 3, fail: 1, wait: 1 })
  assert.deepEqual(s.test, { pass: 1, fail: 0, wait: 0 })
  assert.deepEqual(s.interview, { pass: 0, fail: 0, wait: 0 })
  assert.deepEqual(passStats(list, 'インターン').doc, { pass: 0, fail: 1, wait: 0 })
})

test('结果通知上的 out 算在前一个环节；同一类只算一次；面试每轮各算一次', () => {
  const list = [
    sel('インターン', ['エントリーシート①', 'done'], ['エントリーシート②', 'done'], ['WEBテスト（SPI）', 'done'], ['結果通知', 'fail'], ['インターン参加']),
    sel('本選考', ['書類選考', 'done'], ['ES 提出', 'fail']),
    sel('本選考', ['人事面接', 'done'], ['二次面接', 'done'], ['最終面接', 'fail']),
  ]
  const i = passStats(list, 'インターン')
  assert.deepEqual(i.doc, { pass: 1, fail: 0, wait: 0 })
  assert.deepEqual(i.test, { pass: 0, fail: 1, wait: 0 })
  const h = passStats(list, '本選考')
  assert.deepEqual(h.doc, { pass: 0, fail: 1, wait: 0 })
  assert.deepEqual(h.interview, { pass: 2, fail: 1, wait: 0 })
})
