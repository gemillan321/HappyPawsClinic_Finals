<template>
  <div>
    <div class="header-row">
      <h2>All Pets</h2>
      <button @click="refresh">Refresh</button>
    </div>
    <table v-if="pets.length" class="table">
      <thead>
        <tr>
          <th>Pet</th>
          <th>Owner</th>
          <th>Breed</th>
          <th>Species</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="pet in pets" :key="pet.Pet_ID">
          <td>{{ pet.Pet_Name }}</td>
          <td>{{ pet.Owner_FName }} {{ pet.Owner_LName }}</td>
          <td>{{ pet.Breed_Name }}</td>
          <td>{{ pet.Species }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else>No pets found.</p>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import api from '../../utils/api';

const pets = ref([]);

const refresh = async () => {
  const { data } = await api.get('/pets');
  pets.value = data;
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

