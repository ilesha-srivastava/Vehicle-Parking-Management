import AdminNavbar from "../components/AdminNav.js";

export default {
  template: `
    <div>
      <AdminNavbar />

      <div class="main-content">
        <div class="page-header">
          <h1>User Management</h1>
          <p>Manage system users and their parking records</p>
        </div>

        <!-- Stats -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="top-row">
              <span class="label">Total Users</span>
              <i class="fas fa-users icon"></i>
            </div>
            <div class="main-value">{{ stats.totalUsers }}</div>
          </div>

          <div class="stat-card">
            <div class="top-row">
              <span class="label">Administrators</span>
              <i class="fas fa-user-shield icon"></i>
            </div>
            <div class="main-value">{{ stats.admins }}</div>
          </div>

          <div class="stat-card">
            <div class="top-row">
              <span class="label">Regular Users</span>
              <i class="fas fa-user icon"></i>
            </div>
            <div class="main-value">{{ stats.users }}</div>
          </div>
        </div>

        <!-- Actions -->
        <div class="actions-bar">
          <div class="search-input-container">
            <i class="fas fa-search"></i>
            <input v-model="searchQuery" type="text" class="search-input" placeholder="Search users...">
          </div>

          
        </div>

        <!-- User Table -->
        <div class="user-table-container">
          <table class="user-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Vehicles</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredUsers.length === 0">
                <td colspan="6" class="no-data">No users found.</td>
              </tr>

              <tr v-for="user in filteredUsers" :key="user.id">
                <td class="user-name-cell">{{ user.name }}</td>
                <td>{{ user.email }}</td>
                <td>
                  <span :class="['role-tag', user.role === 'admin' ? 'admin' : 'user']">{{ user.role }}</span>
                </td>
                <td>{{ user.vehicle_count }}</td>
                <td>{{ formatDate(user.created_at) }}</td>
                <td>
                  <div class="action-buttons">
                    <button title="View Details" @click="openVehicleModal(user)"><i class="fas fa-eye"></i></button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Vehicle Modal -->
        <div v-if="showVehicleModal" class="modal" @click.self="closeVehicleModal">
          <div class="modal-content">
            <div class="modal-header">
              <h2>Vehicle Details - {{ selectedUser.name }}</h2>
              <button class="close-button" @click="closeVehicleModal">&times;</button>
            </div>

            <div id="vehicleCardContainer">
              <div v-if="selectedUser.vehicles && selectedUser.vehicles.length">
                <div v-for="v in selectedUser.vehicles" :key="v.id" class="vehicle-card-module">
                  <div class="vehicle-card-grid">

                    <div class="vehicle-detail-item">
                      <span class="vehicle-detail-label">License Plate</span>
                      <div class="vehicle-detail-value">{{ v.plate_number }}</div>
                    </div>

                    <div class="vehicle-detail-item">
                      <span class="vehicle-detail-label">Model</span>
                      <div class="vehicle-detail-value">{{ v.model }}</div>
                    </div>

                    <div class="vehicle-detail-item">
                      <span class="vehicle-detail-label">Color</span>
                      <div class="vehicle-detail-value">{{ v.color }}</div>
                    </div>

                    <div class="vehicle-detail-item">
                      <span class="vehicle-detail-label">Status</span>
                      <div class="vehicle-detail-value">
                        <span class="parking-status-tag" :class="v.status === 'Parked' ? 'status-parked' : 'status-not-parked'">
                          {{ v.status }}
                        </span>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
              <p v-else style="text-align:center;color:white">No vehicle records found.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,

  components: { AdminNavbar },

  data() {
    return {
      users: [],
      stats: { totalUsers: 0, admins: 0, users: 0 },
      searchQuery: "",
      showVehicleModal: false,
      selectedUser: {},
    };
  },

  computed: {
    filteredUsers() {
      if (!this.searchQuery) return this.users;

      const q = this.searchQuery.toLowerCase();

      return this.users.filter(u =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        u.vehicles.some(v =>
          (v.plate_number || "").toLowerCase().includes(q) ||
          (v.model || "").toLowerCase().includes(q) ||
          (v.color || "").toLowerCase().includes(q)
        )
      );
      },
    },
    
  async mounted() {
      await this.fetchUsers();
    },
  methods: {
    async fetchUsers() {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${location.origin}/api/admin/users`, {
          headers: { "Authentication-Token": token },
        });
        if (!res.ok) throw new Error("Failed to fetch users");

        const data = await res.json();
        this.users = data;
        this.stats.totalUsers = data.length;
        this.stats.admins = data.filter(u => u.role === "admin").length;
        this.stats.users = data.filter(u => u.role === "user").length;
      } catch (err) {
        console.error(err);
        Swal.fire("Error", "Failed to load user data", "error");
      }
    },

    formatDate(dateStr) {
      if (!dateStr) return "-";
      return new Date(dateStr).toLocaleDateString();
    },

    openVehicleModal(user) {
      this.selectedUser = user;
      this.showVehicleModal = true;
    },
    closeVehicleModal() {
      this.showVehicleModal = false;
      this.selectedUser = {};
    },

    editUser(user) {
      Swal.fire("Info", `Edit user: ${user.name}`, "info");
    },

    async deleteUser(id) {
      const confirm = await Swal.fire({
        icon: "warning",
        title: "Delete this user?",
        showCancelButton: true,
        confirmButtonText: "Delete",
      });
      if (!confirm.isConfirmed) return;

      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${location.origin}/api/admin/users/${id}`, {
          method: "DELETE",
          headers: { "Authentication-Token": token },
        });

        if (res.ok) {
          Swal.fire("Deleted!", "User removed.", "success");
          this.fetchUsers();
        } else {
          Swal.fire("Error", "Failed to delete user", "error");
        }
      } catch (err) {
        Swal.fire("Error", "Request failed", "error");
      }
    },
  },
};

