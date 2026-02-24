<template>
  <AppShell v-if="isAuthenticated">
    <RouterView />
  </AppShell>
  <RouterView v-else />
</template>

<script setup>
import { computed } from 'vue';
import { useAuthStore } from './stores/auth';
import AppShell from './layouts/AppShell.vue';

const auth = useAuthStore();
const isAuthenticated = computed(() => auth.isAuthenticated);
</script>
