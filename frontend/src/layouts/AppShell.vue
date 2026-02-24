<template>
  <div class="shell">
    <aside class="sidebar">
      <h2 class="logo">HappyPaws</h2>
      <nav>
        <template v-if="role === 'CLIENT'">
          <RouterLink to="/client/pets">My Pets</RouterLink>
          <RouterLink to="/client/appointments">Appointments</RouterLink>
          <RouterLink to="/client/medical-records">Medical Records</RouterLink>
        </template>
        <template v-else-if="role === 'ADMIN'">
          <RouterLink to="/admin/clients">Clients</RouterLink>
          <RouterLink to="/admin/pets">Pets</RouterLink>
          <RouterLink to="/admin/appointments">Appointments</RouterLink>
          <RouterLink to="/admin/medical-records">Medical Records</RouterLink>
          <RouterLink to="/admin/employees">Admins &amp; Vets</RouterLink>
        </template>
        <template v-else-if="role === 'VET'">
          <RouterLink to="/vet/appointments">My Appointments</RouterLink>
          <RouterLink to="/vet/medical-records">Medical Records</RouterLink>
        </template>
      </nav>
      <button class="logout" @click="onLogout">Logout</button>
    </aside>
    <main class="content">
      <header class="topbar">
        <div class="topbar-title">
          <h1>{{ title }}</h1>
        </div>
        <div class="topbar-user" v-if="auth.user">
          <span>{{ auth.user.name }}</span>
          <span class="role-chip">{{ auth.user.role }}</span>
        </div>
      </header>
      <section class="page-body">
        <slot />
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter, useRoute, RouterLink } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const role = computed(() => auth.user?.role);

const title = computed(() => {
  if (route.name?.toString().startsWith('client')) return 'Client Portal';
  if (route.name?.toString().startsWith('admin')) return 'Admin Dashboard';
  if (route.name?.toString().startsWith('vet')) return 'Vet Portal';
  return 'HappyPaws Clinic';
});

const onLogout = () => {
  auth.logout();
  router.push({ name: 'login' });
};
</script>

<style scoped>
.shell {
  display: grid;
  grid-template-columns: 240px 1fr;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #f3f4f6;
}
.sidebar {
  background: #0f172a;
  color: white;
  padding: 1.5rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  overflow-y: auto;
}
.logo {
  font-size: 1.4rem;
  font-weight: 700;
  margin: 0;
}
nav {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
}
nav a {
  color: #e5e7eb;
  text-decoration: none;
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  font-size: 0.95rem;
  transition: all 0.2s;
}
nav a:hover {
  background: rgba(59, 130, 246, 0.1);
  color: #bfdbfe;
}
nav a.router-link-active {
  background: rgba(59, 130, 246, 0.2);
  color: #bfdbfe;
  font-weight: 500;
}
.logout {
  margin-top: auto;
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  border: 1px solid rgba(148, 163, 184, 0.3);
  background: transparent;
  color: #e5e7eb;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.2s;
}
.logout:hover {
  background: rgba(220, 38, 38, 0.1);
  border-color: rgba(220, 38, 38, 0.3);
  color: #fca5a5;
}
.content {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.topbar {
  height: 64px;
  padding: 0 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: white;
  border-bottom: 1px solid #e5e7eb;
  flex-shrink: 0;
}
.topbar-title h1 {
  font-size: 1.25rem;
  font-weight: 600;
  color: #111827;
  margin: 0;
}
.topbar-user {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.9rem;
  color: #4b5563;
}
.role-chip {
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 0.75rem;
  font-weight: 500;
}
.page-body {
  padding: 2rem;
  overflow-y: auto;
  flex: 1;
}
</style>

