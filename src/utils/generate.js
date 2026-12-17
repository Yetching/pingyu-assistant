import { DIMENSIONS, TAG_SENTENCES, CLOSINGS, PERFORMANCE_PREFIX } from '../data/templates'

/**
 * 根据学生标签与评分风格生成一条评语。
 * seed 用于“换个写法”时轮换句式。
 */
export function generateComment(student, seed = 0) {
  const name = (student.name || '').trim() || '同学'
  const tags = student.tags || {}
  const clauses = []

  const perfList = PERFORMANCE_PREFIX[student.performance]
  const perf = perfList && perfList.length ? perfList[seed % perfList.length] : ''

  for (const dim of DIMENSIONS) {
    const selected = tags[dim.key] || []
    for (const tag of selected) {
      const variants = TAG_SENTENCES[tag]
      if (!variants) continue
      clauses.push(variants[(seed + clauses.length) % variants.length])
    }
  }

  const body = clauses.length
    ? clauses.join('；')
    : '你是一位踏实又可爱的同学，身上有许多值得被看见的闪光点'

  const extra = (student.extra || '').trim()
  const stylePool = CLOSINGS[student.style] || CLOSINGS['亲切自然']
  const closing = stylePool[seed % stylePool.length]

  return `${name}同学，${perf}${body}。${extra ? extra + '。' : ''}${closing}`
}

export function countTags(student) {
  if (!student?.tags) return 0
  return DIMENSIONS.reduce((sum, d) => sum + (student.tags[d.key] || []).length, 0)
}
