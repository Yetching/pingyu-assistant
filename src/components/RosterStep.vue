<script setup>
import { ref, computed } from 'vue'
import * as XLSX from 'xlsx'
import { useWorkshopStore } from '../stores/workshop'

const emit = defineEmits(['next'])
const store = useWorkshopStore()

const newName = ref('')
const fileName = ref('')
const importMsg = ref('')
const fileInput = ref(null)

const grades = ['幼儿园', '小学', '初中', '高中']

function addOne() {
  store.addStudent(newName.value)
  newName.value = ''
}

function onPick() {
  fileInput.value?.click()
}

const NAME_HEADERS = ['姓名', '学生姓名', '名字', '学生', 'name']
const OTHER_HEADERS = ['序号', '性别', '学号', '班级', '座号', '备注', '年级']

function isHeaderLike(text) {
  const t = String(text).trim().toLowerCase()
  if (NAME_HEADERS.includes(t) || OTHER_HEADERS.includes(t)) return true
  if (/^\d+(\.\d+)?$/.test(t)) return true // 纯数字，多为序号/学号
  return false
}

/**
 * 兼容多种表格结构：
 * 1) 有“姓名”表头（如 序号/姓名/性别）→ 用该列
 * 2) 无表头 → 取每行第一个非空单元格，跳过标题行与纯数字
 */
function extractNames(rows) {
  let headerRow = -1
  let nameCol = -1
  for (let r = 0; r < rows.length && headerRow < 0; r++) {
    const row = rows[r] || []
    for (let c = 0; c < row.length; c++) {
      if (NAME_HEADERS.includes(String(row[c] ?? '').trim().toLowerCase())) {
        headerRow = r
        nameCol = c
        break
      }
    }
  }

  const names = []
  if (headerRow >= 0) {
    for (let r = headerRow + 1; r < rows.length; r++) {
      const v = String((rows[r] || [])[nameCol] ?? '').trim()
      if (v) names.push(v)
    }
  } else {
    for (const row of rows) {
      if (!Array.isArray(row)) continue
      const cell = row.find((c) => String(c ?? '').trim() !== '')
      if (!cell) continue
      const text = String(cell).trim()
      if (isHeaderLike(text)) continue
      names.push(text)
    }
  }
  return names
}

async function onFile(e) {
  const file = e.target.files?.[0]
  if (!file) return
  fileName.value = file.name
  importMsg.value = ''
  try {
    const buf = await file.arrayBuffer()
    const wb = XLSX.read(buf, { type: 'array' })
    const sheet = wb.Sheets[wb.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, blankrows: false })
    const names = extractNames(rows)
    if (!names.length) {
      importMsg.value = '没有读取到姓名，请确认表格中有“姓名”列。'
      return
    }
    store.addStudents(names)
    importMsg.value = `成功导入 ${names.length} 名学生`
  } catch (err) {
    importMsg.value = '文件解析失败，请使用 CSV 或 Excel 文件。'
  } finally {
    e.target.value = ''
  }
}

function downloadTemplate() {
  const csv = '姓名\n张小明\n李小红\n王小刚\n'
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = '学生名单模板.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function removeStudent(id) {
  store.removeStudent(id)
}

const allSelected = computed(
  () => store.total > 0 && store.selectedIds.length === store.total
)

function toggleAll() {
  if (allSelected.value) store.clearSelection()
  else store.selectAll()
}
</script>

<template>
  <div class="roster">
    <section class="card-surface panel">
      <h2>添加学生名单</h2>
      <p class="muted sub">先选择年段，再导入表格或手动添加。</p>

      <div class="field">
        <label>选择年段</label>
        <div class="grade-row">
          <button
            v-for="g in grades"
            :key="g"
            class="tag-pill"
            :class="{ active: store.grade === g }"
            @click="store.grade = g; store.persist()"
          >
            {{ g }}
          </button>
        </div>
      </div>

      <div class="field">
        <label>导入名单</label>
        <div class="import-row">
          <button class="btn primary" @click="onPick">选择 CSV / Excel 文件</button>
          <button class="btn ghost" @click="downloadTemplate">下载模板</button>
          <input ref="fileInput" type="file" accept=".csv,.xlsx,.xls" hidden @change="onFile" />
        </div>
        <p v-if="fileName" class="muted file">{{ fileName }} · {{ importMsg }}</p>
      </div>

      <div class="field">
        <label>手动添加</label>
        <div class="add-row">
          <input
            v-model="newName"
            placeholder="输入学生姓名，回车添加"
            style="flex: 1"
            @keyup.enter="addOne"
          />
          <button class="btn green" @click="addOne">＋ 添加</button>
        </div>
      </div>
    </section>

    <section class="card-surface panel list-panel">
      <div class="list-head">
        <label class="check">
          <input type="checkbox" :checked="allSelected" @change="toggleAll" />
          全选
        </label>
        <span class="muted">共 {{ store.total }} 人 · 已选 {{ store.selectedIds.length }} 人</span>
        <button
          v-if="store.total"
          class="btn ghost danger"
          @click="store.clearAll()"
        >
          清空全部
        </button>
      </div>

      <div v-if="!store.total" class="empty">还没有学生，导入表格或手动添加吧。</div>

      <ul v-else class="students">
        <li
          v-for="(s, i) in store.students"
          :key="s.id"
          class="student"
          :class="{ selected: store.selectedIds.includes(s.id) }"
          @click="store.toggleSelect(s.id)"
        >
          <span class="idx">{{ String(i + 1).padStart(2, '0') }}</span>
          <input
            type="checkbox"
            :checked="store.selectedIds.includes(s.id)"
            @click.stop
            @change="store.toggleSelect(s.id)"
          />
          <span class="name">{{ s.name }}</span>
          <span class="del" @click.stop="removeStudent(s.id)">✕</span>
        </li>
      </ul>

      <div class="next-row">
        <button class="btn primary" :disabled="!store.total" @click="emit('next')">
          下一步：打标签 →
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.roster {
  display: grid;
  grid-template-columns: 420px 1fr;
  gap: 18px;
  align-items: start;
}

.panel {
  padding: 22px;
}

h2 {
  margin: 0 0 4px;
  font-size: 18px;
}

.sub {
  margin: 0 0 18px;
  font-size: 13px;
}

.field {
  margin-bottom: 18px;
}

.field > label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 9px;
}

.grade-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.import-row,
.add-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.add-row {
  flex-wrap: nowrap;
}

.file {
  font-size: 12px;
  margin: 8px 0 0;
}

.list-head {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 14px;
  font-size: 13px;
}

.list-head span {
  margin-right: auto;
}

.check {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  cursor: pointer;
}

.students {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 8px;
  max-height: 460px;
  overflow: auto;
}

.student {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border: 1px solid var(--line);
  border-radius: 10px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.15s;
}

.student:hover {
  border-color: var(--accent);
}

.student.selected {
  background: var(--accent-soft);
  border-color: var(--accent);
}

.idx {
  font-size: 11px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.del {
  color: #c9bfb2;
  font-size: 12px;
  padding: 2px 4px;
}

.del:hover {
  color: #d96a6a;
}

.next-row {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
}

.danger:hover {
  border-color: #e08a8a;
  color: #d96a6a;
}

@media (max-width: 860px) {
  .roster {
    grid-template-columns: 1fr;
  }
}
</style>
