<template>
  <div>
    <div class="header-row">
      <h2>My Appointments</h2>
      <button @click="refresh">Refresh</button>
    </div>
    <table v-if="appointments.length" class="table">
      <thead>
        <tr>
          <th>Pet</th>
          <th>Owner</th>
          <th>Service</th>
          <th>Start</th>
          <th>End</th>
          <th>Status</th>
          <th>Change status</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="app in appointments" :key="app.App_ID">
          <td>{{ app.Pet_Name }}</td>
          <td>{{ app.Owner_FName }} {{ app.Owner_LName }}</td>
          <td>{{ app.Service_Name }}</td>
          <td>{{ formatDate(app.Start_Time) }}</td>
          <td>{{ formatDate(app.End_Time) }}</td>
          <td><span :class="['status-badge', 'status-' + (app.Status || '').toLowerCase()]">{{ app.Status || '—' }}</span></td>
          <td>
            <select
              :value="app.Status"
              class="status-select"
              @change="onStatusChange(app, $event)"
            >
              <option value="Ongoing">Ongoing</option>
              <option value="Complete">Complete</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else>No appointments scheduled.</p>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import api from '../../utils/api';

const appointments = ref([]);

const refresh = async () => {
  try {
    const { data } = await api.get('/appointments/vet/my');
    appointments.value = data;
  } catch (e) {
    console.error('Failed to load appointments', e);
    appointments.value = [];
  }
};

const formatDate = (d) => new Date(d).toLocaleString();

const onStatusChange = async (app, event) => {
  const newStatus = event.target.value;
  if (newStatus === app.Status) return;
  try {
    await api.patch(`/appointments/${app.App_ID}/status`, { status: newStatus });
    app.Status = newStatus;
  } catch (e) {
    const msg = e.response?.data?.message || 'Failed to update status.';
    alert(msg);
    event.target.value = app.Status;
  }
};

onMounted(refresh);
</script>

<style scoped>
.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}
.table {
  width: 100%;
  border-collapse: collapse;
  background: white;
  border-radius: 0.75rem;
  overflow: hidden;
}
th,
td {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #e5e7eb;
}
th {
  background: #f9fafb;
  text-align: left;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: #6b7280;
}
button {
  padding: 0.4rem 0.8rem;
  border-radius: 999px;
  border: none;
  background: #0ea5e9;
  color: white;
  font-size: 0.85rem;
  cursor: pointer;
}
.status-badge {
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 500;
}
.status-ongoing {
  background: #dbeafe;
  color: #1d4ed8;
}
.status-complete {
  background: #d1fae5;
  color: #047857;
}
.status-cancelled {
  background: #fee2e2;
  color: #b91c1c;
}
.status-select {
  padding: 0.35rem 0.5rem;
  border-radius: 0.5rem;
  border: 1px solid #d1d5db;
  font-size: 0.85rem;
  background: white;
  cursor: pointer;
}
</style>
