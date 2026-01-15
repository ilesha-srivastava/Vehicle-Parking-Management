import UserNavbar from "../components/UserNav.js";

export default {
  template: `
  <div>
    <UserNavbar />
    <div class="main-content">
      <div class="dashboard-container">
        <!-- HEADER SECTION -->
        <div class="header">
          <h1>User Dashboard</h1>
          <p>Welcome back, {{ userName }}</p>
        </div>

        <!-- STATISTICS CARDS SECTION -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="top-row">
              <span class="label">Active Parkings</span>
              <i class="fas fa-parking icon"></i>
            </div>
            <div class="main-value">{{ stats.active_parking }}</div>
          </div>

          <div class="stat-card">
            <div class="top-row">
              <span class="label">Total Vehicles</span>
              <i class="fas fa-car icon"></i>
            </div>
            <div class="main-value">{{ vehicles.length }}</div>
          </div>

          <div class="stat-card">
            <div class="top-row">
              <span class="label">Total Spent</span>
              <i class="fas fa-wallet icon"></i>
            </div>
            <div class="main-value">₹{{ stats.total_spent }}</div>
          </div>
        </div>

        <!-- CURRENT PARKING SECTION -->
        <div class="parking-lots-grid">

            <div v-for="p in currentParking" :key="p.transaction_id" class="parking-lot-card" style="color:white">

              <div class="title-row">
                <h3>{{ p.lot_name }}</h3>
                <span class="status-tag active">Active</span>
              </div>

              <p><strong>Vehicle:</strong> {{ p.vehicle_number }}</p>
              <p><strong>Spot:</strong> {{ p.spot_number }}</p>
              <p><strong>Check-In:</strong> {{ formatDate(p.park_time) }}</p>
              <p><strong>Rate:</strong> ₹{{ p.hourly_rate }}/hr</p>
              <p><strong>Current Cost:</strong> ₹{{ p.current_cost }}</p>

              <button class="btn danger" @click="endParking(p.transaction_id)">
                End Parking
              </button>
            </div>                    

       
            </div>
            
             <div v-if="currentParking.length === 0" class="no-data">
              No active parkings.

          </div>
        </div>

        <!-- AVAILABLE PARKING LOTS SECTION -->
        <div class="parking-lots-section">
          <div class="section-header">
            <h2>Available Parking Lots</h2>
            <button class="btn-view-more" @click="$router.push('/find-parking')">View All →</button>
          </div>

          <!-- Show first 3 parking lots using stats-grid class for consistent width -->
          <div class="stats-grid">
            <div v-for="lot in parkingLots.slice(0, 3)" :key="lot.id" class="parking-lot-card">
            <div class="title-row">
              <h3>{{ lot.lot_name }}</h3>
              <span class="status-tag">{{ occupancy(lot) }}% Full</span>
            </div>
            <div class="location">{{ lot.address }}</div>
            <div class="capacity">
              Capacity: {{ lot.total_spots - lot.available_spots }} / {{ lot.total_spots }} spots
            </div>
            <div class="progress-bar-container">
              <div class="progress-bar" :style="{ width: occupancy(lot) + '%', background: progressColor(lot) }"></div>
            </div>
            <div class="hourly-rate">Hourly Rate: ₹{{ lot.hourly_rate }}</div>
          </div>
        </div>
      </div>

      <!-- ADD VEHICLE MODAL (Popup) -->
      <div v-if="showAddVehicleModal" class="modal" @click.self="closeAddVehicleModal">
        <div class="modal-card">
          <h3>Add Vehicle</h3>
          <input v-model="newVehicle.plate_number" placeholder="License Plate Number" />
          <input v-model="newVehicle.model" placeholder="Model (optional)" />
          <input v-model="newVehicle.color" placeholder="Color (optional)" />
          <div class="modal-actions">
            <button class="btn primary" @click="addVehicle">Add Vehicle</button>
            <button class="btn" @click="closeAddVehicleModal">Cancel</button>
          </div>
        </div>
      </div>
      </div>
    </div>
  </div>
  `,

  components: { UserNavbar },

  data() {
    return {
      userName: "",
      stats: {
        active_parking: 0,
        total_spent: 0,
      },
      vehicles: [],
      parkingLots: [],
      showAddVehicleModal: false,
      currentParking: [],   // <-- ADD THIS
      newVehicle: {
        plate_number: "",
        model: "",
        color: "",
      },
    };
  },

  // When page loads, fetch all dashboard data
  async mounted() {
    const token = localStorage.getItem("token");
    try {
      // ✅ Fetch dashboard data (parking lots + stats)
      const email =  localStorage.getItem("email");
      const res = await fetch(`${location.origin}/api/user/${email}/dashboard`, {
        headers: { "Authentication-Token": token },
      });

      const data = await res.json();
      this.parkingLots = data.parking_lots || [];
      this.userName = data.userName || "User";
      this.stats.total_spent = Math.round((data.total_spent || 0) * 100) / 100;
      this.stats.active_parking = data.active_parking.length || 0;

      // ✅ Fetch vehicles
      const vRes = await fetch(`${location.origin}/api/user/${email}/vehicles`, {
        headers: { "Authentication-Token": token },
      });
      this.vehicles = await vRes.json();
      await this.fetchCurrentParking();  // <-- ADD THIS
      // Placeholder stats (until backend implemented)

    } catch (err) {
      console.error("Error fetching dashboard:", err);
    }
  },

  methods: {
    occupancy(lot) {
      const total = Number(lot.total_spots) || 0;
      const available = Number(lot.available_spots) || 0;
      if (total <= 0) return 0;
      const occupied = total - available;
      return Math.round((occupied / total) * 100);
    },

    progressColor(lot) {
      const rate = this.occupancy(lot);
      if (rate < 50) return "linear-gradient(90deg, #2ecc71, #58d68d)";
      if (rate < 80) return "linear-gradient(90deg, #f1c40f, #f39c12)";
      return "linear-gradient(90deg, #e74c3c, #c0392b)";
    },

    formatDate(date) {
      return new Date(date).toLocaleString();
    },

    openAddVehicleModal() {
      this.showAddVehicleModal = true;
    },
    closeAddVehicleModal() {
      this.showAddVehicleModal = false;
      this.newVehicle = { plate_number: "", model: "", color: "" };
    },

    async addVehicle() {
      const token = localStorage.getItem("token");
      try {
        const res = await fetch(`${location.origin}/api/user/add-vehicle`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authentication-Token": token,
          },
          body: JSON.stringify(this.newVehicle),
        });
        const data = await res.json();
        alert(data.message);
        this.closeAddVehicleModal();
        this.mounted(); // Refresh
      } catch (error) {
        console.error("Error adding vehicle:", error);
      }
    },

    // Fetch user's currently active parking sessions
    async fetchCurrentParking() {
      const token = localStorage.getItem("token");

      const res = await fetch(`${location.origin}/api/user/current-parking`, {
        headers: { "Authentication-Token": token }
      });

      this.currentParking = await res.json();
    },

    // End a parking session and calculate final cost
    async endParking(transaction_id) {
      const token = localStorage.getItem("token");

        const res = await fetch(`${location.origin}/api/user/end-parking`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authentication-Token": token
          },
          body: JSON.stringify({ transaction_id })
        });

        const data = await res.json();

        if (res.ok) {
          alert(`Parking ended. Amount due: ₹${data.total_cost}`);
          this.fetchCurrentParking();
        } else {
          alert(data.message);
        }
      },
  },
};
