import { defineStore } from 'pinia'
import { generateComment } from '../utils/generate'
import { DIMENSIONS } from '../data/templates'

const STORAGE_KEY = 'pingyu-assistant-v1'

function emptyTags() {
  const tags = {}
  for (const d of DIMENSIONS) tags[d.key] = []
  return tags
}

function freshState() {
  return {
    grade: '小学',
    students: [],
    selectedIds: [],
    themeId: 'qingmei'
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || !Array.isArray(data.students)) return null
    // 兼容旧数据：补齐后续新增维度的标签数组
    for (const s of data.students) {
      s.tags = s.tags || {}
      for (const d of DIMENSIONS) {
        if (!Array.isArray(s.tags[d.key])) s.tags[d.key] = []
      }
    }
    return { ...freshState(), ...data, selectedIds: [] }
  } catch {
    return null
  }
}

let uid = 0
function nextId() {
  uid += 1
  return `s_${Date.now()}_${uid}`
}

export const useWorkshopStore = defineStore('workshop', {
  state: () => loadState() || freshState(),

  getters: {
    selectedStudents(state) {
      const set = new Set(state.selectedIds)
      return state.students.filter((s) => set.has(s.id))
    },
    total: (state) => state.students.length
  },

  actions: {
    persist() {
      const { grade, students, themeId } = this
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ grade, students, themeId }))
    },

    createStudent(name) {
      return {
        id: nextId(),
        name: name.trim(),
        tags: emptyTags(),
        performance: '良好',
        style: '亲切自然',
        extra: '',
        comment: '',
        finalized: false,
        seed: 0
      }
    },

    addStudent(name) {
      const n = (name || '').trim()
      if (!n) return
      this.students.push(this.createStudent(n))
      this.persist()
    },

    addStudents(names) {
      const list = (names || []).map((n) => String(n).trim()).filter(Boolean)
      for (const n of list) this.students.push(this.createStudent(n))
      this.persist()
    },

    removeStudent(id) {
      this.students = this.students.filter((s) => s.id !== id)
      this.selectedIds = this.selectedIds.filter((x) => x !== id)
      this.persist()
    },

    clearAll() {
      this.students = []
      this.selectedIds = []
      this.persist()
    },

    toggleSelect(id) {
      const i = this.selectedIds.indexOf(id)
      if (i >= 0) this.selectedIds.splice(i, 1)
      else this.selectedIds.push(id)
    },

    selectAll() {
      this.selectedIds = this.students.map((s) => s.id)
    },

    clearSelection() {
      this.selectedIds = []
    },

    getById(id) {
      return this.students.find((s) => s.id === id)
    },

    /** 批量切换某维度下的某个标签 */
    toggleTag(ids, dimKey, tag) {
      const targets = this.students.filter((s) => ids.includes(s.id))
      if (!targets.length) return
      const allHave = targets.every((s) => s.tags[dimKey].includes(tag))
      for (const s of targets) {
        const arr = s.tags[dimKey]
        if (allHave) {
          s.tags[dimKey] = arr.filter((t) => t !== tag)
        } else if (!arr.includes(tag)) {
          arr.push(tag)
        }
      }
      this.persist()
    },

    applyPerformance(ids, value) {
      for (const s of this.students) if (ids.includes(s.id)) s.performance = value
      this.persist()
    },

    applyStyle(ids, value) {
      for (const s of this.students) if (ids.includes(s.id)) s.style = value
      this.persist()
    },

    setExtra(id, text) {
      const s = this.getById(id)
      if (s) {
        s.extra = text
        this.persist()
      }
    },

    generate(ids) {
      for (const s of this.students) {
        if (ids.includes(s.id)) s.comment = generateComment(s, s.seed)
      }
      this.persist()
    },

    generateAll() {
      for (const s of this.students) s.comment = generateComment(s, s.seed)
      this.persist()
    },

    shuffle(id) {
      const s = this.getById(id)
      if (!s) return
      const prev = s.comment
      let seed = s.seed
      // 最多尝试 8 次，确保“换个写法”一定生成不同的文本
      for (let k = 0; k < 8; k++) {
        seed += 1
        const next = generateComment(s, seed)
        if (next !== prev) {
          s.seed = seed
          s.comment = next
          this.persist()
          return
        }
      }
      s.seed = seed
      s.comment = generateComment(s, seed)
      this.persist()
    },

    setComment(id, text) {
      const s = this.getById(id)
      if (s) {
        s.comment = text
        this.persist()
      }
    },

    toggleFinalized(id) {
      const s = this.getById(id)
      if (s) {
        s.finalized = !s.finalized
        this.persist()
      }
    },

    setTheme(id) {
      this.themeId = id
      this.persist()
    }
  }
})
