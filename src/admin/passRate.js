// 「通过率」：按环节名把选考环节归成几类，算各类的通过 / out / 等结果
// 本選考和インターン分开看（イベント不是选考）；辞退、错过不算进分母
// 不用多填字段：全靠环节名和状态推断

// 归类规则，从上往下第一个对上的算数（「一次面接＋SPI」算面试，「書類選考＋適性検査」算テスト）
// 想调整直接改这张表
export const passGroups = [
  { key: 'interview', label: '面试', test: /面接|面談|面试|面谈/, skip: /カジュアル|キャリア|リクルーター|ヒアリング|相談/ },
  { key: 'gd', label: 'GD', test: /GD|グループディスカッション|グループワーク|グルディス/i },
  { key: 'test', label: '笔试・适性', test: /SPI|テスト|検査|玉手箱|TG-WEB|GAB|CAB|コーディング|技術試験|技術選考|筆記|笔试|网测|スキル確認|試験/i },
  { key: 'doc', label: 'ES・书类', test: /ES|エントリーシート|書類|履歴書|书类|简历|審査/, skip: /再送|再提出|PDF|返信|連絡|回答/ },
]

// 面试按轮次各算一次（一次过了、二次挂了 = 1 过 1 挂）：名字里看轮次
const FINAL = /最終|最终|役員|社長|副社長/
const SECOND = /[二三四2-4]次|面接[②③④]|面試[②③]/
const FIRST = /[一1]次|面接①/

// 出结果的环节（結果通知、選考結果…）：它上面的 out 算在前一个归了类的环节头上
const RESULT = /結果|结果|通知|合否|発表|可否/
const OFFER = /内々定|内定/

export function stageGroup(name) {
  if (OFFER.test(name) && !/面接|面談/.test(name)) return ''
  for (const g of passGroups) if (g.test.test(name) && !g.skip?.test(name)) return g.key
  return ''
}

const started = (st) => (st.status && st.status !== 'todo') || !!st.date

// 一条选考里每个归了类的环节的结果：pass / fail / wait；没做、辞退、错过的不返回
export function selectionOutcomes(sel) {
  const stages = sel.stages ?? []
  const out = []
  let interviews = 0 // 前面已经开始过的面试数：名字里没写第几次的，按这个算轮次
  stages.forEach((st, i) => {
    const group = stageGroup(st.name)
    if (!group) {
      // 结果通知上记的 out：算前一个归了类的环节被刷
      if (st.status === 'fail' && RESULT.test(st.name)) {
        const prev = [...out].reverse().find((x) => x.index < i)
        if (prev && prev.result !== 'fail') prev.result = 'fail'
      }
      return
    }
    let round = ''
    if (group === 'interview') {
      round = FINAL.test(st.name) ? 'final' : SECOND.test(st.name) ? 'middle' : FIRST.test(st.name) ? 'first' : interviews ? 'middle' : 'first'
      if (started(st)) interviews++
    }
    let result = ''
    if (st.status === 'fail') result = 'fail'
    else if (st.status === 'done') {
      // 后面有环节已经开始 / 有日期 / 有结果，或者点过「过了」，就是通过了
      const later = stages.slice(i + 1).filter((x) => !RESULT.test(x.name))
      result = st.passed || later.some(started) ? 'pass' : 'wait'
    }
    if (result) out.push({ index: i, st, group, round, result })
  })
  return out
}

const order = { pass: 0, wait: 1, fail: 2 }
export const rate = (r) => (r.pass + r.fail ? r.pass / (r.pass + r.fail) : null)

// kind：'本選考' / 'インターン'；返回 { doc: { pass, fail, wait }, test: …, gd: …, interview: … }
export function passStats(selections, kind) {
  const groups = Object.fromEntries(passGroups.map((g) => [g.key, { pass: 0, fail: 0, wait: 0 }]))
  for (const sel of selections) {
    if (sel.kind !== kind) continue
    // 同一条选考里同一类有好几个环节（ES①②、書類選考 + ES 提出）只算一次：有 out 算 out，有在等的算等结果
    const merged = new Map()
    for (const x of selectionOutcomes(sel)) {
      const key = x.round || x.group
      const prev = merged.get(key)
      if (!prev || order[x.result] > order[prev.result]) merged.set(key, x)
    }
    for (const x of merged.values()) groups[x.group][x.result]++
  }
  return groups
}
