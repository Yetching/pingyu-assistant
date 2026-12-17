<script setup>
import { ref, computed, nextTick } from 'vue'
import html2canvas from 'html2canvas'
import { useWorkshopStore } from '../stores/workshop'
import { CARD_THEMES, DIMENSIONS } from '../data/templates'
import CommentCard from './CommentCard.vue'

const emit = defineEmits(['back'])
const store = useWorkshopStore()

const currentId = ref(store.students[0]?.id || null)
const cardRef = ref(null)
const exporting = ref(false)

const current = computed(() => store.students.find((s) => s.id === currentId.value) || store.students[0])
const theme = computed(
  () => CARD_THEMES.find((t) => t.id === store.themeId) || CARD_THEMES[0]
)

const finalizedCount = computed(() => store.students.filter((s) => s.finalized).length)

function select(id) {
  currentId.value = id
}

function tagList(student) {
  const out = []
  for (const d of DIMENSIONS) {
    for (const t of student.tags[d.key] || []) out.push(t)
  }
  return out
}

async function renderCanvas(el) {
  return html2canvas(el, {
    scale: 2,
    backgroundColor: null,
    useCORS: true,
    logging: false
  })
}

async function exportCurrent() {
  if (!cardRef.value || !current.value) return
  exporting.value = true
  try {
    const canvas = await renderCanvas(cardRef.value)
    const url = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = `${current.value.name}-期末评语.png`
    a.click()
  } finally {
    exporting.value = false
  }
}

async function exportAll() {
  const list = store.students.filter((s) => s.finalized)
  if (!list.length || exporting.value) return
  exporting.value = true
  const prev = currentId.value
  try {
    for (const s of list) {
      currentId.value = s.id
      await nextTick()
      await new Promise((r) => setTimeout(r, 60))
      const canvas = await renderCanvas(cardRef.value)
      const url = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = url
      a.download = `${s.name}-期末评语.png`
      a.click()
      await new Promise((r) => setTimeout(r, 120))
    }
  } finally {
    currentId.value = prev
    exporting.value = false
  }
}
</script>

<template>
  <div class="review" v-if="store.students.length">
    <div class="toolbar card-surface">
      <div class="themes">
        <span class="lbl">卡片样式</span>
        <button
          v-for="t in CARD_THEMES"
          :key="t.id"
          class="theme-chip"
          :class="{ active: store.themeId === t.id }"
          :style="{ background: t.bg }"
          @click="store.setTheme(t.id)"
        >
          <span>{{ t.deco }}</span>
          {{ t.name }}
        </button>
      </div>
      <div class="tools">
        <button class="btn ghost" @click="emit('back')">← 返回打标签</button>
        <button class="btn" :disabled="exporting || !finalizedCount" @click="exportAll">
          {{ exporting ? '导出中…' : `导出全部（已定稿 ${finalizedCount}）` }}
        </button>
      </div>
    </div>

    <div class="layout">
      <section class="list">
        <div class="list-title">
          <h2>评语草稿</h2>
          <span class="muted">已定稿 {{ finalizedCount }} / {{ store.total }}</span>
        </div>

        <article
          v-for="s in store.students"
          :key="s.id"
          class="item card-surface"
          :class="{ active: currentId === s.id, done: s.finalized }"
          @click="select(s.id)"
        >
          <div class="item-head">
            <b>{{ s.name }}</b>
            <span class="chips">
              <span v-for="t in tagList(s)" :key="t" class="chip">{{ t }}</span>
            </span>
            <span v-if="s.finalized" class="final-flag">已定稿</span>
          </div>

          <textarea
            :value="s.comment"
            rows="3"
            placeholder="还没有评语，点击右侧“换个写法”或返回上一步生成"
            @click.stop
            @input="store.setComment(s.id, $event.target.value)"
          ></textarea>

          <div class="item-actions">
            <button class="btn sm" @click.stop="store.shuffle(s.id)">换个写法</button>
            <button
              class="btn sm"
              :class="{ green: s.finalized }"
              @click.stop="store.toggleFinalized(s.id)"
            >
              {{ s.finalized ? '取消定稿' : '定稿' }}
            </button>
            <span class="len muted">{{ (s.comment || '').length }} 字</span>
          </div>
        </article>
      </section>

      <aside class="preview">
        <div class="preview-sticky">
          <div class="preview-head">
            <span>卡片预览</span>
            <button class="btn primary sm" :disabled="exporting" @click="exportCurrent">
              导出此卡片 PNG
            </button>
          </div>
          <div class="card-wrap" ref="cardRef">
            <CommentCard v-if="current" :student="current" :theme="theme" />
          </div>
          <p class="hint muted">提示：导出为 2 倍清晰度 PNG，可直接发群或打印。</p>
        </div>
      </aside>
    </div>
  </div>

  <div v-else class="empty">还没有学生，请先返回添加名单。</div>
</template>

<style scoped>
.toolbar {
  padding: 14px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.themes {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.lbl {
  font-size: 13px;
  font-weight: 600;
  color: #7a6a55;
  margin-right: 4px;
}

.theme-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 11px;
  border-radius: 999px;
  font-size: 12px;
  border: 2px solid transparent;
  color: #555;
}

.theme-chip.active {
  border-color: var(--accent);
  box-shadow: 0 2px 8px rgba(224, 138, 91, 0.25);
}

.tools {
  display: flex;
  gap: 8px;
}

.layout {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 18px;
  align-items: start;
}

.list-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 10px;
}

.list-title h2 {
  margin: 0;
  font-size: 16px;
}

.item {
  padding: 16px 18px;
  margin-bottom: 12px;
  border: 2px solid transparent;
  cursor: pointer;
  transition: border-color 0.15s;
}

.item.active {
  border-color: var(--accent);
}

.item.done {
  background: #fcfdfb;
}

.item-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 9px;
  flex-wrap: wrap;
}

.item-head b {
  font-size: 15px;
}

.chips {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

.chip {
  font-size: 11px;
  color: var(--green);
  background: var(--green-soft);
  padding: 1px 7px;
  border-radius: 6px;
}

.final-flag {
  margin-left: auto;
  font-size: 11px;
  color: #fff;
  background: var(--green);
  padding: 2px 8px;
  border-radius: 999px;
}

.item textarea {
  width: 100%;
  resize: vertical;
  line-height: 1.7;
  font-size: 13.5px;
}

.item-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 9px;
}

.btn.sm {
  padding: 5px 12px;
  font-size: 12px;
}

.len {
  font-size: 12px;
  margin-left: auto;
}

.preview-sticky {
  position: sticky;
  top: 16px;
}

.preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 600;
}

.card-wrap {
  display: flex;
  justify-content: center;
}

.hint {
  font-size: 12px;
  text-align: center;
  margin-top: 14px;
  line-height: 1.6;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
  }
  .preview-sticky {
    position: static;
  }
}
</style>
