<template>
  <div>
    <div class="header-row">
      <h2>Clients</h2>
      <button @click="refresh">Refresh</button>
    </div>
    <table v-if="owners.length" class="table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Contact</th>
          <th>Address</th>
          <th>Email</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="o in owners" :key="o.Owner_ID">
          <td>{{ o.Owner_FName }} {{ o.Owner_LName }}</td>
          <td>{{ o.Phone_Num }}</td>
          <td>{{ o.Address }}</td>
          <td>{{ o.Email }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else>No clients found.</p>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import api from '../../utils/api';

const owners = ref([]);

const refresh = async () => {
  const { data } = await api.get('/owners');
  owners.value = data;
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
</style>

