export default {
  template: `
    <div class="admin-lots">
      <h2>Manage Parking Lots</h2>

      <!-- Add / Update Form -->
      <form @submit.prevent="handleSubmit" class="lot-form">
        <input type="text" v-model="form.location_name" placeholder="Lot Name" required />
        <input type="text" v-model="form.address" placeholder="Address" required />
        <input type="text" v-model="form.pincode" placeholder="Pincode" required />
        <input type="number" v-model.number="form.price" placeholder="Price" required />
        <input type="number" v-model.number="form.number_of_spots" placeholder="Total Spots" required />
        <button type="submit">{{ form.id ? 'Update Lot' : 'Add Lot' }}</button>
        <button type="button" @click="resetForm" v-if="form.id">Cancel</button>
      </form>

      <!-- Lots Table -->
      <table class="lot-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Location</th>
            <th>Address</th>
            <th>Pincode</th>
            <th>Price</th>
            <th>Total Spots</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="lot in lots" :key="lot.id">
            <td>{{ lot.id }}</td>
            <td>{{ lot.location_name }}</td>
            <td>{{ lot.address }}</td>
            <td>{{ lot.pincode }}</td>
            <td>{{ lot.price }}</td>
            <td>{{ lot.total_spots }}</td>
            <td>
              <button @click="editLot(lot)">Edit</button>
              <button @click="deleteLot(lot.id)">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `,

  data() {
    return {
      lots: [],
      form: {
        id: null,
        location_name: '',
        address: '',
        pincode: '',
        price: null,
        number_of_spots: null
      }
    };
  },

  methods: {
    fetchLots() {
      fetch('/api/admin/parking-lots')
        .then(res => res.json())
        .then(data => {
          this.lots = data;
        })
        .catch(err => console.error('Failed to fetch lots:', err));
    },

    handleSubmit() {
      const method = this.form.id ? 'PUT' : 'POST';
      const url = this.form.id
        ? `/api/admin/parking-lots/${this.form.id}`
        : '/api/admin/parking-lots';

      fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.form)
      })
        .then(res => res.json())
        .then(() => {
          this.fetchLots();
          this.resetForm();
        })
        .catch(err => console.error(`${method} request failed:`, err));
    },

    editLot(lot) {
      this.form = { ...lot };
    },

    deleteLot(lotId) {
      if (!confirm('Delete this lot? All spots must be available.')) return;

      fetch(`/api/admin/parking-lots/${lotId}`, { method: 'DELETE' })
        .then(res => res.json())
        .then(data => {
          if (data.message.includes('Cannot delete')) {
            alert(data.message);
          } else {
            this.fetchLots();
          }
        })
        .catch(err => console.error('Delete failed:', err));
    },

    resetForm() {
      this.form = {
        id: null,
        location_name: '',
        address: '',
        pincode: '',
        price: null,
        number_of_spots: null
      };
    }
  },

  mounted() {
    this.fetchLots();
  }
};
