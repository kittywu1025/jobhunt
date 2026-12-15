<script setup>
// 「备忘」里的「通过率」：ES・笔试・面试 各过了几成，看自己卡在哪一环
// 全靠环节名和状态算（规则在 passRate.js），不用多填东西
import { computed, ref } from 'vue'
import { passGroups, passStats, rate } from './passRate'
import { go } from './router'
import { selections } from './store'

const kind = ref('本選考')
const stats = computed(() => passStats(selections.value, kind.value))
// GD 不是每家都有：出过结果才显示
const cards = computed(() =>
  passGroups
    .slice()
    .reverse() // 按选考顺序：书类 → 笔试 → GD → 面试
    .map((g) => ({ ...g, r: stats.value[g.key], p: rate(stats.value[g.key]) }))
    .filter((c) => c.key !== 'gd' || c.r.pass + c.r.fail + c.r.wait),
)
const pct = (p) => `${Math.round(p * 100)}%`
</script>

<template>
  <div class="toolbar">
    <div class="seg">
      <button type="button" :aria-pressed="false" @click="go('/m')">我的备忘</button>
      <button type="button" :aria-pressed="false" @click="go('/x')">面试经验</button>
      <button type="button" :aria-pressed="true">通过率</button>
    </div>
  </div>
  <div class="toolbar">
    <div class="seg seg--left">
      <button v-for="k in ['本選考', 'インターン']" :key="k" type="button" :aria-pressed="kind === k" @click="kind = k">{{ k }}</button>
    </div>
  </div>

  <div class="rates" :style="{ '--n': cards.length }">
    <div v-for="c in cards" :key="c.key" class="rate">
      <span class="rate__name">{{ c.label }}</span>
      <b class="rate__pct" :class="{ 'rate__pct--low': c.p !== null && c.p < 0.5, 'rate__pct--none': c.p === null }">{{ c.p === null ? '—' : pct(c.p) }}</b>
      <span class="rate__count">{{ c.r.pass + c.r.fail ? `过 ${c.r.pass} / ${c.r.pass + c.r.fail}` : '还没有结果' }}</span>
      <span v-if="c.r.wait" class="rate__wait">等结果 {{ c.r.wait }}</span>
    </div>
  </div>
  <p class="hint">出了结果的才算；辞退、错过不算。同一家同一类只算一次，面试每轮各算一次</p>
</template>

<style scoped>
.seg--left {
  margin-left: 0;
}

.rates {
  display: grid;
  grid-template-columns: repeat(var(--n), minmax(0, 1fr));
  gap: 8px;
  max-width: 560px;
  margin-bottom: 8px;
}

.rate {
  display: grid;
  justify-items: center;
  align-content: start;
  padding: 12px 6px;
  border: 1px solid var(--c-line);
  border-radius: 14px;
  background: var(--c-white);
  text-align: center;
}

.rate__name {
  font-size: 13px;
  color: var(--c-muted);
}

.rate__pct {
  font-size: 26px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.rate__pct--low {
  color: var(--c-red);
}

.rate__pct--none {
  color: var(--c-muted);
}

.rate__count,
.rate__wait {
  font-size: 12px;
  color: var(--c-muted);
}

.rate__wait {
  color: var(--c-orange);
}
</style>
