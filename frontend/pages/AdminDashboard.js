import AdminNavbar from "../components/AdminNav.js";
// import Chart from '/chart.js/auto';

export default {
  template: `
  <div>  
    <AdminNavbar />  
    <div class="dashboard-container">
        <div class="header">
            <h1>Admin Dashboard</h1>
            <p>Welcome back, Admin User</p>
        </div>

        <div class="stats-grid">

            <!-- Parking Lot Stat Card -->
            <div class="stat-card">
                <div class="top-row">
                    <span class="label">Total Parking Lots</span>
                    <svg class="icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                </div>
                <div class="main-value">
                  {{parkingLots.length}}
                </div>
            </div>

            <!-- Parking Spot Stat Card -->
            <div class="stat-card">
                <div class="top-row">
                    <span class="label">Total Parking Spots</span>
                    <svg class="icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                </div>
                <div class="main-value">
                  {{total_spots}}
                </div>
            </div>

            <div class="stat-card">
                <div class="top-row">
                    <span class="label">Available Spots</span>
                    <svg class="icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2z"></path><line x1="16" y1="12" x2="8" y2="12"></line><line x1="12" y1="16" x2="12" y2="8"></line></svg>
                </div>
                <div class="main-value">
                  {{ available_spots }}
                </div>
            </div>


            <div class="stat-card">
                <div class="top-row">
                    <span class="label">Revenue Earned</span>
                    <svg class="icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
                </div>
                <div class="main-value">
                  ₹ {{ revenue }}
                </div>
            </div>

        </div>


        <div class="parking-lots-section">          
          <div class="section-header">
            <h2>Parking Lots Overview</h2>
            <button class="btn primary" @click="$router.push('/parking-lot')">
              View More →
            </button>
          </div>

          <div class="parking-lots-grid">
            <div v-for="lot in parkingLots.slice(0, 3)" :key="lot.id" class="parking-lot-card">
              
              <div class="title-row">
                <h3>{{ lot.location_name }}</h3>
                <span class="status-tag">
                  {{ occupancy(lot) }}% Full
                </span>
              </div>

              <div class="location">{{ lot.address }}</div>
              
              <div class="capacity">
                Capacity: {{ lot.number_of_spots - lot.available_spots }} / {{ lot.number_of_spots }} spots
              </div>
              
              <div class="progress-bar-container">
                <div class="progress-bar" :style="{ width: occupancy(lot) + '%', background: progressColor(lot)}"></div>
              </div>
              
              <div class="hourly-rate">Hourly Rate: ₹{{ lot.price }}</div>
              
              <router-link :to="'/admin/view-lot/' + lot.id" class="btn primary">Manage Parking Lot</router-link>
            </div>

            <!-- Show message if no lots available -->
            <p v-if="!parkingLots.length" class="no-lots">No parking lots found.</p>
          </div>
        </div>

        
        <div class="data-panels">
                       
            <div class="panel-card">
                <h3>Occupancy by Time</h3>
                <div class="chart-card" style="height: 300px;">
                  <canvas id="adminLotChart"></canvas>
                </div>
            </div>
        </div>
        </div>
    </div>

    
  </div>
    
    
  `,
  components: {
    AdminNavbar,
  },
  data() {
    return {
      parkingLots: [], 
      revenue: 0,
      total_spots: 0,
      available_spots: 0,
      occupied_spots: 0,
    };
  },

  async mounted() {
    await this.fetchDashboardData();    
  },
  

  methods: {
    async fetchDashboardData() {
    const token = localStorage.getItem("token");
      try {
        const res = await fetch(`${location.origin}/api/admin`, {
          headers: {
            "Authentication-Token": token,
          },
        });
        const data = await res.json();
        this.revenue = data.revenue || 0;
        this.total_spots = data.total_spots || 0;
        this.available_spots = data.available_spots || 0;
        this.occupied_spots = data.occupied_spots || 0;
        this.parkingLots = data.parking_lots || [];
        await this.fetchAdminLotChart();
      } catch (error) {
        console.error("Error loading parking lots:", error);
      }
    },

    occupancy(lot) {
      const total = lot.number_of_spots || 0;
      const available = lot.available_spots ?? 0;
      if (total === 0) return 0;
      const occupied = total - available;
      const percentage = (occupied / total) * 100;
      return Math.round(percentage);
    },

    progressColor(lot) {
      const rate = this.occupancy(lot);
      if (rate < 50) return "linear-gradient(90deg, #2ecc71, #58d68d)"; // green
      if (rate < 80) return "linear-gradient(90deg, #f1c40f, #f39c12)"; // yellow
      return "linear-gradient(90deg, #e74c3c, #c0392b)"; // red
    },

    async fetchAdminLotChart() {
      const token = localStorage.getItem("token");
      try {
        const res = await fetch(`${location.origin}/api/admin/chart/lots`, {
          headers: { "Authentication-Token": token },
        });
        const data = await res.json();

        const labels = data.map(d => d.lot_name);
        const counts = data.map(d => d.total_sessions);

        const ctx = document
          .getElementById("adminLotChart")
          .getContext("2d");

        // destroy old chart if exists (to avoid duplicates on re-mount)
        if (this.adminLotChart) {
          this.adminLotChart.destroy();
        }

        this.adminLotChart = new Chart(ctx, {
          type: "bar",
          data: {
            labels,
            datasets: [
              {
                label: "Total Parkings",
                data: counts,
                backgroundColor: "rgba(11, 147, 189, 1)",
                color: "white",
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
            },
            scales: {
               x: {
                  ticks: {
                    color: "#ffffff",   // ← X-axis text color
                },  
              y: {
                beginAtZero: true,
                ticks: { 
                  precision: 0,
                  color: "#ffffff"

                },
              },
            },
          },
        }
      });
      } catch (err) {
        console.error("Error loading admin lot chart:", err);
      }
    },
  },
};
