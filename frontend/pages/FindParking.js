import UserNavbar from "../components/UserNav.js";

export default {
  template: `
    <div>
      <UserNavbar />

      <div class="dashboard-container">
      <div class="page-header">
        <h1>Find Parking</h1>
        <p>Find parking in your locality</p>
      </div>

      <div class="parking-lots-table-container">
        <table class="parking-lots-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Location</th>
              <th>Total Spots</th>
              <th>Available</th>
              <th>Rate (₹)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>

            <tr v-if="filteredLots.length === 0">
              <td colspan="6" class="no-data">No parking lots found.</td>
            </tr>

            <tr v-for="lot in filteredLots" :key="lot.id">
              <td>{{ lot.lot_name }}</td>
              <td>{{ lot.address || lot.lot_location }}</td>
              <td>{{ lot.total_spots }}</td>
              <td>{{ lot.available_spots ?? '-' }}</td>
              <td>{{ lot.hourly_rate }}</td>
              <td>
                <div v-if="userVehicles.length === 0">
                  <em>Add a vehicle in your dashboard to park.</em>
                </div>
                <div v-else class="action-buttons">
                  <button title="Park" @click="openParkModal(lot.id)">Park</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Park Modal -->
      <div v-if="showParkModal" class="modal" @click.self="closeParkModal">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Park in Lot</h2>
            <button class="close-button" @click="closeParkModal">×</button>
          </div>

          <form @submit.prevent="confirmPark">
            <div class="form-group">
              <label for="vehicleSelect">Choose Vehicle</label>
              <select id="vehicleSelect" v-model="selectedVehicleId" required>
                <option value="" disabled>Select your vehicle</option>
                <option v-for="v in getAvailableVehicles()" :key="v.id" :value="v.id">
                  {{ v.plate_number }} {{ v.model ? ' - ' + v.model : '' }}
                </option>
                <option disabled v-if="getAvailableVehicles().length === 0">
                  No available vehicles — all are currently parked
                </option>
              </select>
            </div>

            <div class="modal-actions">
              <button type="submit" class="confirm-button">Confirm Park</button>
              <button type="button" class="cancel-button" @click="closeParkModal">Cancel</button>
            </div>
          </form>
        </div>
      </div>
      </div>
    </div>
  `,

  components: { UserNavbar },

  data() {
    return {
      lots: [],
      currentParking: [],
      searchQuery: "",
      showParkModal: false,
      selectedLotId: null,
      selectedVehicleId: "",
      reservationFrom: "",
      reservationTo: "",
      userVehicles: [],
      stats: { totalLots: 0, totalSpots: 0, availableSpots: 0, avgRate: 0 },
    };
  },

  computed: {
    filteredLots() {
      const q = this.searchQuery.trim().toLowerCase();
      if (!q) return this.lots;
      return this.lots.filter((l) => (l.lot_name || "").toLowerCase().includes(q));
    },
  },

  async mounted() {
    await this.fetchLots();
    await this.fetchCurrentParking();
    await this.fetchUserVehicles();
    await this.getAvailableVehicles();
  },

  methods: {
    async fetchLots() {
      const token = localStorage.getItem("token");
      const email = localStorage.getItem("email");

      if (!email) {
        Swal.fire("Login required", "Please login to view parking lots.", "warning");
        this.$router.push("/login");
        return;
      }

      try {
        // Use user dashboard endpoint which returns parking_lots
        const res = await fetch(`${location.origin}/api/user/${email}/dashboard`, {
          headers: { "Authentication-Token": token },
        });

        if (res.status === 401 || res.status === 403) {
          Swal.fire("Please login", "You must be logged in to continue.", "warning");
          this.$router.push("/login");
          return;
        }

        if (!res.ok) throw new Error("Failed to fetch lots");

        const data = await res.json();
        // data.parking_lots should be an array of lots
        this.lots = data.parking_lots || [];

        // compute stats
        this.stats.totalLots = this.lots.length;
        this.stats.totalSpots = this.lots.reduce((s, l) => s + (Number(l.total_spots) || 0), 0);
        this.stats.availableSpots = this.lots.reduce((s, l) => s + (Number(l.available_spots) || 0), 0);
        this.stats.avgRate = this.lots.length ? this.lots.reduce((s, l) => s + (Number(l.hourly_rate) || 0), 0) / this.lots.length : 0;
      } catch (err) {
        console.error("fetchLots error:", err);
        Swal.fire("Error", "Unable to fetch parking lots.", "error");
      }
    },

    async fetchUserVehicles() {
      const token = localStorage.getItem("token");
      const email = localStorage.getItem("email");
      if (!email) return;

      try {
        const res = await fetch(`${location.origin}/api/user/${email}/vehicles`, {
          headers: { "Authentication-Token": token },
        });
        if (!res.ok) {
          console.warn("No vehicles endpoint or no vehicles found");
          this.userVehicles = [];
          return;
        }
        this.userVehicles = await res.json();
      } catch (err) {
        console.error("fetchUserVehicles error:", err);
        this.userVehicles = [];
      }
    },

    openParkModal(lotId) {
      this.selectedLotId = lotId;
      // ensure user's vehicles are loaded
      this.fetchUserVehicles();
      this.selectedVehicleId = "";
      this.showParkModal = true;
    },
    closeParkModal() {
      this.showParkModal = false;
      this.selectedVehicleId = "";
      this.selectedLotId = null;
    },

    async confirmPark() {
      if (!this.selectedVehicleId) {
        Swal.fire("Choose vehicle", "Please select a vehicle to park.", "warning");
        return;
      }

      const token = localStorage.getItem("token");
      try {
        const body = { lot_id: this.selectedLotId, vehicle_id: this.selectedVehicleId };
        const res = await fetch(`${location.origin}/api/user/parking/allocate`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authentication-Token": token },
          body: JSON.stringify(body),
        });

        const result = await res.json().catch(() => ({}));

        if (res.ok) {
          Swal.fire("Parked!", result.message || "Spot allocated.", "success");
          this.closeParkModal();
          await this.fetchLots();
        } else {
          Swal.fire("Error", result.message || "Failed to allocate spot.", "error");
        }
      } catch (err) {
        console.error("confirmPark error:", err);
        Swal.fire("Error", "Unable to park now.", "error");
      }
    },

    

    

    async fetchCurrentParking() {
      const token = localStorage.getItem("token");

      const res = await fetch(`${location.origin}/api/user/current-parking`, {
        headers: { "Authentication-Token": token }
      });

      this.currentParking = await res.json();
    },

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

    getAvailableVehicles() {
      let available = [];

      for (let v of this.userVehicles) {
        let isParked = false;

        for (let p of this.currentParking) {
          if (p.vehicle_number === v.plate_number) {
            isParked = true;
            break;
          }
        }

        if (!isParked) {
          available.push(v);
        }
      }

      return available;
    },

  },
};
