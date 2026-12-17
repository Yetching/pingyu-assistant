<script setup>
import { ref, computed } from 'vue'
import { useWorkshopStore } from './stores/workshop'
import RosterStep from './components/RosterStep.vue'
import TagStep from './components/TagStep.vue'
import ReviewStep from './components/ReviewStep.vue'

const store = useWorkshopStore()
const step = ref(1)

const steps = [
  { id: 1, label: '学生名单', hint: '导入或添加' },
  { id: 2, label: '打标签', hint: '勾选特点' },
  { id: 3, label: '评语卡片', hint: '生成导出' }
]

const canGo = (id) => id === 1 || store.students.length > 0

const commentCount = computed(
  () => store.students.filter((s) => (s.comment || '').trim()).length
)
</script>

<template>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <span class="logo">🍀</span>
        <div>
          <h1>期末评语助手</h1>
          <p>勾选特点，一键生成有温度的评语卡片</p>
        </div>
      </div>
      <div class="stat">
        <span><b>{{ store.total }}</b> 名学生</span>
        <span><b>{{ commentCount }}</b> 条评语</span>
      </div>
    </header>

    <nav class="steps card-surface">
      <button
        v-for="s in steps"
        :key="s.id"
        class="step"
        :class="{ active: step === s.id, done: step > s.id }"
        :disabled="!canGo(s.id)"
        @click="step = s.id"
      >
        <span class="dot">{{ s.id }}</span>
        <span class="meta">
          <b>{{ s.label }}</b>
          <em>{{ s.hint }}</em>
        </span>
      </button>
    </nav>

    <main class="content">
      <RosterStep v-if="step === 1" @next="step = 2" />
      <TagStep v-else-if="step === 2" @next="step = 3" @back="step = 1" />
      <ReviewStep v-else @back="step = 2" />
    </main>

    <footer class="foot">纯前端 · 数据仅保存在你的浏览器本地 · 不上传服务器</footer>
  </div>
</template>

<style scoped>
.shell {
  max-width: 1180px;
  margin: 0 auto;
  padding: 26px 22px 40px;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo {
  font-size: 34px;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.08));
}

.brand h1 {
  margin: 0;
  font-size: 21px;
  letter-spacing: 0.5px;
}

.brand p {
  margin: 2px 0 0;
  font-size: 13px;
  color: var(--muted);
}

.stat {
  display: flex;
  gap: 18px;
  font-size: 13px;
  color: var(--muted);
}

.stat b {
  color: var(--accent);
  font-size: 17px;
  margin-right: 2px;
}

.steps {
  display: flex;
  padding: 8px;
  gap: 6px;
  margin-bottom: 20px;
}

.step {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 12px;
  text-align: left;
  transition: background 0.15s;
}

.step:hover:not(:disabled) {
  background: #faf4ec;
}

.step:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.step.active {
  background: var(--accent-soft);
}

.dot {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #f0e7db;
  color: var(--muted);
  font-weight: 700;
  flex-shrink: 0;
}

.step.active .dot {
  background: var(--accent);
  color: #fff;
}

.step.done .dot {
  background: var(--green);
  color: #fff;
}

.meta {
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}

.meta b {
  font-size: 14px;
}

.meta em {
  font-style: normal;
  font-size: 12px;
  color: var(--muted);
}

.content {
  animation: fade 0.25s ease;
}

.foot {
  text-align: center;
  color: var(--muted);
  font-size: 12px;
  margin-top: 32px;
}

@keyframes fade {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@media (max-width: 640px) {
  .meta em {
    display: none;
  }
  .step {
    padding: 10px;
  }
}
</style>
