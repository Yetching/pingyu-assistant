<script setup>
defineProps({
  student: { type: Object, required: true },
  theme: { type: Object, required: true }
})
</script>

<template>
  <div
    class="comment-card"
    :style="{
      background: theme.bg,
      color: theme.ink
    }"
  >
    <span class="deco top">{{ theme.deco }}</span>
    <span class="deco bottom">{{ theme.deco }}</span>

    <div class="card-top">
      <span class="label">期末评语</span>
      <span class="badge" :style="{ background: theme.accent }">{{ student.performance }}</span>
    </div>

    <h3 class="name">{{ student.name }}<small> 同学</small></h3>

    <p class="body">{{ student.comment || '还没有生成评语～' }}</p>

    <div class="card-foot">
      <span class="line" :style="{ background: theme.accent }"></span>
      <span class="sign">班主任</span>
    </div>
  </div>
</template>

<style scoped>
.comment-card {
  position: relative;
  width: 320px;
  min-height: 300px;
  border-radius: 20px;
  padding: 22px 22px 18px;
  overflow: hidden;
  box-shadow: 0 12px 28px rgba(120, 100, 80, 0.16);
  display: flex;
  flex-direction: column;
}

.deco {
  position: absolute;
  font-size: 46px;
  opacity: 0.35;
  pointer-events: none;
}

.deco.top {
  top: -6px;
  right: 6px;
  transform: rotate(14deg);
}

.deco.bottom {
  bottom: -10px;
  left: 4px;
  font-size: 34px;
  transform: rotate(-12deg);
  opacity: 0.25;
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
  z-index: 1;
}

.label {
  font-size: 12px;
  letter-spacing: 3px;
  opacity: 0.7;
}

.badge {
  font-size: 11px;
  color: #fff;
  padding: 2px 9px;
  border-radius: 999px;
}

.name {
  margin: 10px 0 10px;
  font-size: 24px;
  letter-spacing: 1px;
  position: relative;
  z-index: 1;
}

.name small {
  font-size: 13px;
  opacity: 0.7;
}

.body {
  flex: 1;
  margin: 0;
  font-size: 14px;
  line-height: 1.85;
  text-align: justify;
  position: relative;
  z-index: 1;
  white-space: pre-wrap;
}

.card-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
  position: relative;
  z-index: 1;
}

.line {
  width: 26px;
  height: 2px;
  border-radius: 2px;
  opacity: 0.6;
}

.sign {
  font-size: 12px;
  opacity: 0.7;
}
</style>
