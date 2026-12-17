import { DIMENSIONS, TAG_SENTENCES, CLOSINGS, PERFORMANCE_PREFIX, OPENINGS } from '../data/templates'

function hashString(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// 可复现的伪随机数发生器：同一 seed + 姓名得到同一结果
function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled(arr, rnd) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function pick(arr, rnd) {
  return arr[Math.floor(rnd() * arr.length)]
}

/**
 * 生成评语：随机挑选句式、随机句序、随机断句，保证每次"换个写法"都不一样。
 * seed 变化即可得到不同版本；姓名参与哈希，让同标签的不同学生也有差异。
 */
export function generateComment(student, seed = 0) {
  const name = (student.name || '').trim() || '同学'
  const tags = student.tags || {}
  const rnd = mulberry32(((seed + 1) * 2654435761) ^ hashString(name))

  // 按维度收集候选句子，维度内随机排序
  let clauses = []
  for (const dim of DIMENSIONS) {
    const selected = tags[dim.key] || []
    const picked = []
    for (const tag of selected) {
      const variants = TAG_SENTENCES[tag]
      if (!variants || !variants.length) continue
      picked.push(pick(variants, rnd))
    }
    clauses = clauses.concat(shuffled(picked, rnd))
  }
  clauses = [...new Set(clauses)]

  const perfList = PERFORMANCE_PREFIX[student.performance]
  const perf = perfList && perfList.length ? pick(perfList, rnd) : ''

  if (!clauses.length) {
    clauses = ['你是一位踏实又可爱的同学，身上有许多值得被看见的闪光点']
  }

  // 随机把句子分成 1~2 句一组，组内用分号、组间用句号，避免整段一个样子
  const groups = []
  let i = 0
  while (i < clauses.length) {
    const size = 1 + Math.floor(rnd() * 2)
    groups.push(clauses.slice(i, i + size))
    i += size
  }
  const body = groups.map((g) => g.join('；')).join('。')

  const extra = (student.extra || '').trim()
  const stylePool = CLOSINGS[student.style] || CLOSINGS['亲切自然']
  const closing = pick(stylePool, rnd)
  const opening = pick(OPENINGS, rnd).replace('{name}', name)

  return `${opening}${perf}${body}。${extra ? extra + '。' : ''}${closing}`
}

export function countTags(student) {
  if (!student?.tags) return 0
  return DIMENSIONS.reduce((sum, d) => sum + (student.tags[d.key] || []).length, 0)
}
