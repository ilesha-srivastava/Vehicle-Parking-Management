import AdminNavbar from "../components/AdminNav.js";

export default {
  template: `
    <div>
      <AdminNavbar />
      <div class="dashboard-container">
        <div class="page-header">
          <h1>Parking Lots Management</h1>
          <p>Manage parking lots and their configurations</p>
        </div>
      <div class="stats-grid">

        <div class="stat-card">
          <div class="top-row">
            <span class="label">Total Lots</span>
            <i class="icon fa-solid fa-car-side"></i>
          </div>
          <div class="main-value">{{ stats.totalLots }}</div>
        </div>

        <div class="stat-card">
          <div class="top-row">
            <span class="label">Total Spots</span>
            <i class="icon fa-solid fa-location-dot"></i>
          </div>
          <div class="main-value">{{ stats.totalSpots }}</div>
        </div>

        <div class="stat-card">
          <div class="top-row">
            <span class="label">Available Spots</span>
            <i class="icon fa-solid fa-square-parking"></i>
          </div>
          <div class="main-value">{{ stats.availableSpots }}</div>
        </div>

        <div class="stat-card">
          <div class="top-row">
            <span class="label">Avg Rate</span>
            <i class="icon fa-solid fa-indian-rupee-sign"></i>
          </div>
          <div class="main-value">₹{{ stats.avgRate.toFixed(2) }}</div>
        </div>
      </div>

      <div class="actions-bar">

        <input v-model="searchQuery" type="text" class="search-input" placeholder="Search parking lots...">
        <button class="btn primary" @click="openAddModal">
          <i class="fa-solid fa-plus"></i>
          Add Parking Lot
        </button>
      </div>

      <div class="parking-lots-table-container">
        <table class="parking-lots-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Location</th>
              <th>Total Spots</th>
              <th>Rate (₹)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredLots.length === 0">
                <td colspan="5" class="no-data">No parking lots found.</td>
            </tr>

            <tr v-else v-for="lot in filteredLots" :key="lot.id">
              <td>{{ lot.lot_name }}</td>
              <td>{{ lot.lot_location }}</td>
              <td>{{ lot.total_spots }}</td>
              <td>{{ lot.hourly_rate }}</td>

                <div class="action-buttons">
                  <button title="View Details" @click="viewLot(lot.id)">
                    <i class="icon fa-regular fa-eye"></i>
                  </button>
                  <button title="Edit" @click="openEditModal(lot)">
                    <i class="icon fa-regular fa-pen-to-square"></i>
                  </button>
                  <button title="Delete" @click="deleteLot(lot.id)">
                    <i class="icon fa-regular fa-trash-can"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Add Lot Modal -->
      <div v-if="showAddModal" class="modal" @click.self="closeAddModal">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Add New Parking Lot</h2>
            <button class="close-button" @click="closeAddModal">&times;</button>
          </div>
          <form @submit.prevent="addLot">
            <div class="form-group">
              <label>Lot Name</label>
              <input v-model="newLot.lot_name" required />
            </div>
            <div class="form-group">
              <label>Address</label>
              <input v-model="newLot.lot_location" required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Pincode</label>
                <input v-model="newLot.pincode" required />
              </div>
              <div class="form-group">
                <label>Hourly Rate (₹)</label>
                <input type="number" v-model.number="newLot.hourly_rate" required />
              </div>
            </div>
            <div class="form-group">
              <label>Total Spots</label>
              <input type="number" v-model.number="newLot.total_spots" required />
            </div>
            <div class="modal-actions">
              <button class="btn primary" type="submit">Create Lot</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Edit Lot Modal -->
      <div v-if="showEditModal" class="modal" @click.self="closeEditModal">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Edit Parking Lot</h2>
            <button class="close-button" @click="closeEditModal">&times;</button>
          </div>
          <form @submit.prevent="updateLot">
            <div class="form-group">
              <label>Lot Name</label>
              <input v-model="editLot.lot_name" required />
            </div>
            <div class="form-group">
              <label>Address</label>
              <input v-model="editLot.lot_location" required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Pincode</label>
                <input v-model="editLot.pincode" required />
              </div>
              <div class="form-group">
                <label>Hourly Rate (₹)</label>
                <input type="number" v-model.number="editLot.hourly_rate" required />
              </div>
            </div>
            <div class="form-group">
              <label>Total Spots</label>
              <input type="number" v-model.number="editLot.total_spots" required />
            </div>
            <div class="modal-actions">
              <button class="btn primary" type="submit">Update Lot</button>
            </div>
          </form>
        </div>
        </div>
      </div>
    </div>
  `,  components: { AdminNavbar },

  data() {
    return {
      lots: [],
      searchQuery: "",
      showAddModal: false,
      showEditModal: false,
      newLot: {
        lot_name: "",
        lot_location: "",
        pincode: "",
        hourly_rate: 0,
        total_spots: 0,
      },
      editLot: {},
      stats: { totalLots: 0, totalSpots: 0, availableSpots: 0, avgRate: 0 },
    };
  },

  computed: {
    filteredLots() {
      return this.lots.filter((l) =>
        l.lot_name.toLowerCase().includes(this.searchQuery.toLowerCase())
      );
    },
  },

  async mounted() {
    await this.fetchLots();
  },

  methods: {
    async fetchLots() {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${location.origin}/api/admin/parking-lots`, {
          headers: { "Authentication-Token": token },
        });

        // Handle unauthorised access
          if (res.status === 401 || res.status === 403) {
          Swal.fire({
            icon: "warning",
            title: "Please login first",
            text: "You must be logged in to access the admin dashboard.",
          }).then(() => {
            this.$router.push("/login");
          });
          return;
        }

        if (!res.ok) throw new Error("Failed to fetch lots");

        const data = await res.json();
        this.lots = data;
        this.totalLots = data.length;
        
        // Update stats
        this.stats.totalLots = data.length;
        this.stats.availableSpots = data.reduce(
          (sum, l) => sum + (l.available_spots || 0),
          0
        );
        this.stats.totalSpots = data.reduce((sum, l) => sum + l.total_spots, 0);
        this.stats.avgRate = data.length
          ? data.reduce((sum, l) => sum + l.hourly_rate, 0) / data.length
          : 0;
      } catch (error) {
        console.error(error);
        Swal.fire("Error", "Unable to fetch parking lots.", "error");
      }
    },

    viewLot(id) {
      this.$router.push(`/admin/view-lot/${id}`);
    },

    openAddModal() {
      this.showAddModal = true;
      console.log("Add Modal triggered:", this.showAddModal);
    },
    closeAddModal() {
      this.showAddModal = false;
      this.newLot = {
        location_name: "",
        address: "",
        pincode: "",
        price: 0,
        number_of_spots: 0,
      };
    },

    async addLot() {
      try {
        const token = localStorage.getItem("token");
        if (this.newLot.total_spots <= 0){
            Swal.fire("Warning", "Total spots should be greater than zero.", "warning");
            return;
        }
        const res = await fetch(`${location.origin}/api/admin/parking-lots`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authentication-Token": token,
          },
          body: JSON.stringify({
            location_name: this.newLot.lot_name,
            address: this.newLot.lot_location,
            pincode: this.newLot.pincode,
            price: this.newLot.hourly_rate,
            number_of_spots: this.newLot.total_spots,
          }),
        });

        // Handle unauthorised access
        if (res.status === 401 || res.status === 403) {
          Swal.fire({
            icon: "warning",
            title: "Please login first",
            text: "You must be logged in to access the admin dashboard.",
          }).then(() => {
            this.$router.push("/login");
          });
          return;
        }

        if (res.ok) {
          Swal.fire("Success", "Parking lot created successfully!", "success");
          this.closeAddModal();
          this.fetchLots();
        } else {
          const err = await res.json();
          Swal.fire("Error", err.message || "Failed to create lot", "error");
        }
      } catch (error) {
        Swal.fire("Error", "Something went wrong while creating lot.", "error");
      }
    },

    openEditModal(lot) {
      this.editLot = { ...lot };
      this.showEditModal = true;
      console.log("editlot", this.editLot);
    },
    closeEditModal() {
      this.showEditModal = false;
    },

    async updateLot() {
      try {
        const token = localStorage.getItem("token");
        if (this.editLot.total_spots <= 0){
            Swal.fire("Warning", "Total spots should be greater than zero.", "warning");
            return;
        }


        const res = await fetch(
          `${location.origin}/api/admin/parking-lots/${this.editLot.id}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "Authentication-Token": token,
            },
            body: JSON.stringify({
              location_name: this.editLot.lot_name,
              address: this.editLot.lot_location,
              pincode: this.editLot.pincode,
              price: this.editLot.hourly_rate,
              number_of_spots: this.editLot.total_spots,
            }), 
          }
        );

        // Handle unauthorised access
        if (res.status === 401 || res.status === 403) {
          Swal.fire({
            icon: "warning",
            title: "Please login first",
            text: "You must be logged in to access the admin dashboard.",
          }).then(() => {
            this.$router.push("/login");
          });
          return;
        }

        if (res.ok) {
          Swal.fire("Updated!", "Parking lot updated successfully.", "success");
          this.closeEditModal();
          this.fetchLots();
          

        } else {
          Swal.fire("Error", "Failed to update lot.", "error");
        }
      } catch (error) {
        Swal.fire("Error", "Something went wrong while updating lot.", "error");
      }
    },

    async deleteLot(id) {
      const confirm = await Swal.fire({
        icon: "warning",
        title: "Delete Parking Lot?",
        text: "This will remove the lot and all its spots.",
        showCancelButton: true,
        confirmButtonText: "Yes, delete it!",
      });
      if (!confirm.isConfirmed) return;

      try {
        const token = localStorage.getItem("token");
        const res = await fetch(
          `${location.origin}/api/admin/parking-lots/delete/${id}`,
          {
            method: "DELETE",
            headers: { "Authentication-Token": token },
          }
        );

        if (res.ok) {
          Swal.fire("Deleted!", "Parking lot removed.", "success");
          this.fetchLots();
        } else {
          // Get error message from backend response
          const errData = await res.json();
          Swal.fire("Error", errData.message || "Failed to delete parking lot.", "error");
        }
      } catch (error) {
        console.error("Error deleting parking lot:", error);
        Swal.fire("Error", "Something went wrong.", "error");
      }
    },
  },
};
