<template>
  <th scope="col" role="columnheader" class="sort-header" :class="{ numeric }" :aria-sort="direction">
    <button type="button" @click="$emit('sort')">
      {{ label }}<span v-if="direction" aria-hidden="true">{{ direction === 'ascending' ? '↑' : '↓' }}</span>
    </button>
  </th>
</template>

<script setup lang="ts">
defineProps<{ label: string; direction?: 'ascending' | 'descending'; numeric?: boolean }>();
defineEmits<{ sort: [] }>();
</script>
