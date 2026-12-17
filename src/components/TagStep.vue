<script setup>
import { computed } from 'vue'
import { useWorkshopStore } from '../stores/workshop'
import { DIMENSIONS, STYLES } from '../data/templates'
import { countTags } from '../utils/generate'

const emit = defineEmits(['next', 'back'])
const store = useWorkshopStore()

const selected = computed(() => store.selectedStudents)
const count = computed(() => selected.value.length)
const single = computed(() => (count.value === 1 ? selected.value[0] : null))

const performances = ['优等生', '良好', '待进步']

function tagState(dimKey, tag) {
  if (!count.value) return 'off'
  const n = selected.value.filter((s) => s.tags[dimKey].includes(tag)).length
  if (n === 0) return 'off'
  if (n === count.value) return 'on'
  return 'some'
}

function toggleTag(dimKey, tag) {
  if (!count.value) return
  store.toggleTag(store.selectedIds, dimKey, tag)
}

function commonValue(key) {
  if (!count.value) return ''
  const v = selected.value[0][key]
  return selected.value.every((s) => s[key] === v) ? v : ''
}

const perfValue = computed(() => commonValue('performance'))
const styleValue = computed(() => commonValue('style'))

const extraValue = computed({
  get: () => single.value?.extra || '',
  set: (v) => single.value && store.setExtra(single.value.id, v)
})

const totalTags = computed(() =>
  selected.value.reduce((sum, s) => sum + countTags(s), 0)
)

function generateSel() {
  if (!count.value) return
  store.generate(store.selectedIds)
}

function generateAll() {
  store.generateAll()
}

function goNext() {
  if (store.students.some((s) => s.comment)) emit('next')
  else {
    store.generateAll()
    emit('next')
  }
}
</script>

<template>
  <div class="tagstep">
    <section class="card-surface panel left">
      <div class="head">
        <h2>选择学生</h2>
        <span class="muted">{{ count }}/{{ store.total }}</span>
      </div>
      <div class="bulk">
        <button class="btn ghost sm" @click="store.selectAll()">全选</button>
        <button class="btn ghost sm" @click="store.clearSelection()">清空选择</button>
      </div>
      <ul class="students">
        <li
          v-for="(s, i) in store.students"
          :key="s.id"
          class="student"
          :class="{ selected: store.selectedIds.includes(s.id) }"
          @click="store.toggleSelect(s.id)"
        >
          <span class="idx">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="name">{{ s.name }}</span>
          <span class="tags" :class="{ zero: !countTags(s) }">{{ countTags(s) }}项</span>
          <span v-if="s.comment" class="dot-ok" title="已生成">✓</span>
        </li>
      </ul>
    </section>

    <section class="card-surface panel right">
      <div v-if="!count" class="empty">
        先在左侧选择一名或多名学生（可按住逐个点击批量选择）
      </div>

      <template v-else>
        <div class="banner">
          <span>正在为</span>
          <b>{{ single ? single.name : `${count} 名学生` }}</b>
          <span>打标签</span>
          <span class="muted">· 已选 {{ totalTags }} 个特点</span>
        </div>

        <div v-for="dim in DIMENSIONS" :key="dim.key" class="dim">
          <div class="dim-label">{{ dim.label }}</div>
          <div class="tag-list">
            <button
              v-for="tag in dim.tags"
              :key="tag"
              class="tag-pill"
              :class="{ active: tagState(dim.key, tag) === 'on', partial: tagState(dim.key, tag) === 'some' }"
              @click="toggleTag(dim.key, tag)"
            >
              {{ tag }}
            </button>
          </div>
        </div>

        <div class="settings">
          <div class="field">
            <label>成绩表现</label>
            <div class="seg">
              <button
                v-for="p in performances"
                :key="p"
                class="tag-pill"
                :class="{ active: perfValue === p }"
                @click="store.applyPerformance(store.selectedIds, p)"
              >
                {{ p }}
              </button>
            </div>
          </div>

          <div class="field">
            <label>评语风格</label>
            <div class="seg">
              <button
                v-for="st in STYLES"
                :key="st"
                class="tag-pill"
                :class="{ active: styleValue === st }"
                @click="store.applyStyle(store.selectedIds, st)"
              >
                {{ st }}
              </button>
            </div>
          </div>

          <div class="field">
            <label>补充特点或真实表现（选填，仅单人）</label>
            <textarea
              v-model="extraValue"
              :disabled="!single"
              rows="2"
              :placeholder="single ? '如：热心、性格沉稳，或主动帮同学整理图书' : '选择单个学生时可单独补充'"
            ></textarea>
          </div>
        </div>

        <div class="actions">
          <button class="btn" @click="emit('back')">← 上一步</button>
          <button class="btn" @click="generateAll">全部生成</button>
          <button class="btn primary" :disabled="!count" @click="generateSel">
            为所选 {{ count }} 人生成评语
          </button>
          <button class="btn green" @click="goNext">下一步：评语卡片 →</button>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.tagstep {
  display: grid;
  grid-template-columns: 260px 1fr;
  gap: 18px;
  align-items: start;
}

.panel {
  padding: 20px;
}

.left {
  position: sticky;
  top: 16px;
}

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 10px;
}

.head h2 {
  margin: 0;
  font-size: 16px;
}

.bulk {
  display: flex;
  gap: 6px;
  margin-bottom: 10px;
}

.btn.sm {
  padding: 5px 10px;
  font-size: 12px;
}

.students {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 62vh;
  overflow: auto;
}

.student {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 9px;
  cursor: pointer;
  font-size: 14px;
}

.student:hover {
  background: #faf4ec;
}

.student.selected {
  background: var(--accent-soft);
}

.idx {
  font-size: 11px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.name {
  flex: 1;
}

.tags {
  font-size: 11px;
  color: var(--green);
  background: var(--green-soft);
  border-radius: 6px;
  padding: 1px 6px;
}

.tags.zero {
  color: var(--muted);
  background: #f2ede5;
}

.dot-ok {
  color: var(--green);
  font-size: 12px;
  font-weight: 700;
}

.banner {
  font-size: 14px;
  margin-bottom: 16px;
  display: flex;
  align-items: baseline;
  gap: 4px;
  flex-wrap: wrap;
}

.banner b {
  color: var(--accent);
  font-size: 16px;
}

.dim {
  display: grid;
  grid-template-columns: 78px 1fr;
  gap: 12px;
  align-items: start;
  padding: 10px 0;
  border-bottom: 1px dashed var(--line);
}

.dim-label {
  font-size: 13px;
  font-weight: 600;
  color: #7a6a55;
  padding-top: 7px;
}

.tag-list {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tag-pill.partial {
  background: #fbe8dc;
  border-color: var(--accent);
  color: var(--accent);
}

.settings {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px 22px;
  margin-top: 16px;
}

.field label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #7a6a55;
}

.field:last-child {
  grid-column: 1 / -1;
}

.field textarea {
  width: 100%;
  resize: vertical;
}

.seg {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
  margin-top: 20px;
}

@media (max-width: 860px) {
  .tagstep {
    grid-template-columns: 1fr;
  }
  .left {
    position: static;
  }
  .settings {
    grid-template-columns: 1fr;
  }
}
</style>
