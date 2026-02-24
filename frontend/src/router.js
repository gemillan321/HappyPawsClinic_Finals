import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from './stores/auth';

const Login = () => import('./views/LoginView.vue');
const Register = () => import('./views/RegisterView.vue');
const ClientDashboard = () => import('./views/client/ClientDashboard.vue');
const ClientPets = () => import('./views/client/ClientPets.vue');
const ClientAppointments = () => import('./views/client/ClientAppointments.vue');
const ClientMedicalRecords = () => import('./views/client/ClientMedicalRecords.vue');
const AdminDashboard = () => import('./views/admin/AdminDashboard.vue');
const AdminClients = () => import('./views/admin/AdminClients.vue');
const AdminPets = () => import('./views/admin/AdminPets.vue');
const AdminAppointments = () => import('./views/admin/AdminAppointments.vue');
const AdminMedicalRecords = () => import('./views/admin/AdminMedicalRecords.vue');
const AdminEmployees = () => import('./views/admin/AdminEmployees.vue');
const VetDashboard = () => import('./views/vet/VetDashboard.vue');
const VetAppointments = () => import('./views/vet/VetAppointments.vue');
const VetMedicalRecords = () => import('./views/vet/VetMedicalRecords.vue');

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', name: 'login', component: Login, meta: { public: true } },
  { path: '/register', name: 'register', component: Register, meta: { public: true } },

  {
    path: '/client',
    component: ClientDashboard,
    meta: { requiresAuth: true, roles: ['CLIENT'] },
    redirect: '/client/pets',
    children: [
      { path: 'pets', name: 'client-pets', component: ClientPets },
      { path: 'appointments', name: 'client-appointments', component: ClientAppointments },
      { path: 'medical-records', name: 'client-medical-records', component: ClientMedicalRecords },
    ],
  },

  {
    path: '/admin',
    component: AdminDashboard,
    meta: { requiresAuth: true, roles: ['ADMIN'] },
    redirect: '/admin/clients',
    children: [
      { path: 'clients', name: 'admin-clients', component: AdminClients },
      { path: 'pets', name: 'admin-pets', component: AdminPets },
      { path: 'appointments', name: 'admin-appointments', component: AdminAppointments },
      { path: 'medical-records', name: 'admin-medical-records', component: AdminMedicalRecords },
      { path: 'employees', name: 'admin-employees', component: AdminEmployees },
    ],
  },

  {
    path: '/vet',
    component: VetDashboard,
    meta: { requiresAuth: true, roles: ['VET'] },
    redirect: '/vet/appointments',
    children: [
      { path: 'appointments', name: 'vet-appointments', component: VetAppointments },
      { path: 'medical-records', name: 'vet-medical-records', component: VetMedicalRecords },
    ],
  },

  { path: '/:pathMatch(.*)*', redirect: '/login' },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, from, next) => {
  const auth = useAuthStore();
  const isPublic = to.meta.public;
  const requiresAuth = to.meta.requiresAuth;
  const allowedRoles = to.meta.roles;

  if (isPublic) {
    if (auth.isAuthenticated && (to.name === 'login' || to.name === 'register')) {
      if (auth.user.role === 'ADMIN') {
        return next({ name: 'admin-clients' });
      } else if (auth.user.role === 'VET') {
        return next({ name: 'vet-appointments' });
      } else {
        return next({ name: 'client-pets' });
      }
    }
    return next();
  }

  if (requiresAuth && !auth.isAuthenticated) {
    return next({ name: 'login' });
  }

  if (requiresAuth && allowedRoles && !allowedRoles.includes(auth.user?.role)) {
    return next({ name: 'login' });
  }

  return next();
});

export default router;

