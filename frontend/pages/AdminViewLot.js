import Navbar from "../components/AdminNav.js";

export default {
  template: `
    <div>
      <Navbar />
      <div class="main-content">
        <!-- Header -->
        <div class="page-header">
          <div>
            <h1>{{ lotDetails.parkingLotName }} (Admin)</h1>
            <p>
              Location: {{ lotDetails.parkingLotAddress }} |
              Rate: ₹{{ lotDetails.parkingRate }}/hour
            </p>
          </div>
        </div>

        <!-- Stats Cards -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="top-row">
              <span class="label">Total Spots</span>
              <i class="icon fa-solid fa-location-dot"></i>
            </div>
            <div class="main-value">{{ lotDetails.totalCapacity }}</div>
          </div>

          <div class="stat-card">
            <div class="top-row">
              <span class="label">Available Spots</span>
              <i class="icon fa-solid fa-square-parking"></i>
            </div>
            <div class="main-value">{{ lotDetails.availablespots }}</div>
          </div>

          <div class="stat-card">
            <div class="top-row">
              <span class="label">Occupancy Rate</span>
              <i class="icon fa-solid fa-chart-line"></i>
            </div>
            <div class="main-value">{{ occupancyRate }}%</div>
          </div>

          <div class="stat-card">
            <div class="top-row">
              <span class="label">DRevenue (Est.)</span>
              <i class="icon fa-solid fa-indian-rupee-sign"></i>
            </div>
            <div class="main-value">₹{{ estimatedRevenue }}</div>
          </div>
        </div>

        <!-- Parking Spot Grid -->
        <div class="section-header">
          Parking Spot Status Map
          <span style="font-size: 0.8em; font-weight: 400; margin-left: 15px;">
            <span style="color: var(--accent-red);">🔴 Occupied</span>, 
            <span style="color: var(--accent-green);">🟢 Available</span>, 
          </span>
        </div>

        <div class="parking-grid-container">
          <div class="parking-spot-grid">
            <div
              v-for="spot in allSpots"
              :key="spot.id"
              :class="['spot-card', spotClass(spot.status)]"
              @click="spot.status === 'O' ? openSpotDetails(spot) : null"
            >
              <div>{{ spot.name }}</div>
              <div class="spot-status">
                {{ spot.status === 'O' ? spot.vehicle_number || 'OCCUPIED' : 'AVAILABLE'}}
              </div>
            </div>
          </div>
        </div>

        <!-- Vehicle Details Modal -->
        <div v-if="selectedSpot" class="modal" @click.self="closeModal">
          <div class="modal-content">
            <div class="modal-header">
              <h2>Spot {{ selectedSpot.name }} Details</h2>
              <button class="close-button" @click="closeModal">&times;</button>
            </div>

            <div id="vehicleDetailContent">
              <div class="detail-row">
                <span class="detail-label">Vehicle:</span>
                <span class="detail-value highlight">{{ selectedSpot.vehicle_number }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Driver:</span>
                <span class="detail-value">{{ selectedSpot.driver }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Contact:</span>
                <span class="detail-value">{{ selectedSpot.contact }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Check-In:</span>
                <span class="detail-value">{{ selectedSpot.check_in }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Charge:</span>
                <span class="detail-value highlight">₹{{ selectedSpot.charge }}</span>
              </div>
            </div>
            
          </div>
        </div>
      </div>
    </div>
  `,

  components: { Navbar },

  data() {
    return {
      lotDetails: {},
      allSpots: [],
      selectedSpot: null,
    };
  },

  computed: {
    occupancyRate() {
      if (!this.lotDetails.totalCapacity) return 0;
      const occupied = this.allSpots.filter(s => s.status === 'O').length;
      return ((occupied / this.lotDetails.totalCapacity) * 100).toFixed(1);
    },
    estimatedRevenue() {
      const occupied = this.allSpots.filter(s => s.status === 'O').length;
      return (occupied * (this.lotDetails.parkingRate || 0)).toFixed(2);
    },
  },

  async mounted() {
    try{
      await this.fetchLotData();
    }
    catch(err){
      console.error("Error in mounted:", err);
    }
  },

  methods: {
    async fetchLotData() {
      try {
        const lotId = this.$route.params.lotId;  // e.g., /admin/lot/1
        const token = localStorage.getItem("token");

        const res = await fetch(`${location.origin}/api/admin/parking-lots/${lotId}`, {
          "method": "GET",
          headers: {
            "Authentication-Token": token,
            "Content-Type": "application/json",
          },
        });

        if (!res.ok) throw new Error("Failed to fetch lot data");

        const data = await res.json();
        this.lotDetails = data;
        this.allSpots = data.parkingSpots || [];
        console.log("Lot details:", data);
        console.log("Parking spots:", data.parkingSpots);
      } catch (error) {
        console.error("Error loading lot data:", error);
        Swal.fire("Error", "Failed to load parking lot details.", "error");
      }
    },

    spotClass(status) {
      if (status === "A") return "spot-available";
      if (status === "O") return "spot-occupied";
      return "";
    },

    openSpotDetails(spot) {
      this.selectedSpot = spot;
    },

    closeModal() {
      this.selectedSpot = null;
    },

  },
};
