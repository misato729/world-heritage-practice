<script setup lang="ts">
defineProps<{ current?: string }>()
</script>

<template>
  <nav aria-label="級別の学習ガイド">
    <span>学習ガイド</span>
    <a v-for="guide in studyGuides" :key="guide.code" :href="guide.path"
      :aria-current="guide.code === current ? 'page' : undefined">{{ guide.label }}</a>
  </nav>
</template>

<style scoped>
nav { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; font-weight: 700; font-size: 14px; }
span { margin-right: 6px; color: var(--muted); }
a { display: inline-grid; place-items: center; min-height: 44px; min-width: 44px; padding: 0 8px; color: var(--teal-dark); text-decoration: underline; text-underline-offset: 4px; }
a[aria-current], a:hover { background: var(--aqua); border-radius: 6px; text-decoration: none; }
</style>
