
import UserNavbar from "../components/UserNav.js";

export default {
  template: `
    <div>
      <UserNavbar />
      <div class="dashboard-container">
        <div class="parking-section">
          <!-- HEADER WITH EXPORT BUTTON -->
          <div class="section-header">
            <h2>Parking History</h2>
            <button class="btn btn-primary" @click="exportCSV">
              Export Parking History
            </button>
          </div>

          <!-- PARKING HISTORY TABLE (if user has history) -->
          <div v-if="history.length">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Lot</th>
                  <th>Spot</th>
                  <th>Vehicle</th>
                  <th>Parked On</th>
                  <th>Left On</th>
                  <th>Duration (hrs)</th>
                  <th>Cost (₹)</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                <!-- Loop through each parking history entry -->
                <tr v-for="h in history" :key="h.id">
                  <td>{{ h.lot }}</td>
                  <td>{{ h.spot }}</td>
                  <td>{{ h.vehicle }}</td>
                  <td>{{ formatDate(h.park_time) }}</td>
                  <td>{{ formatDate(h.leave_time) }}</td>
                  <td>{{ h.duration }}</td>
                  <td>{{ h.cost }}</td>
                  <td>
                    <button class="action-btn action-btn-view" @click="openReceipt(h)">View Receipt</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Message if no history exists -->
          <div v-else class="empty-state">
            <h3>No Parking History</h3>
            <p>You haven't parked yet. Start exploring parking lots!</p>
          </div>
        </div>
      </div>

      <!-- RECEIPT MODAL (Popup showing receipt details) -->
      <div v-if="showReceipt" class="modal" @click.self="closeReceipt">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Parking Receipt</h2>
            <button class="modal-close-btn" @click="closeReceipt">&times;</button>
          </div>

          <div class="modal-body">
            <p><strong>Lot:</strong> {{ receipt.lot }}</p>
            <p><strong>Spot:</strong> {{ receipt.spot }}</p>
            <p><strong>Vehicle:</strong> {{ receipt.vehicle }}</p>
            <p><strong>Park In:</strong> {{ formatDate(receipt.park_time) }}</p>
            <p><strong>Park Out:</strong> {{ formatDate(receipt.leave_time) }}</p>
            <p><strong>Duration:</strong> {{ receipt.duration }} hrs</p>
            <p><strong>Total Amount:</strong> ₹ {{ receipt.cost }}</p>
          </div>

          <div class="modal-actions">
            <button class="btn btn-secondary" @click="closeReceipt">Close</button>
          </div>
        </div>
      </div>
    </div>
  `,
  components: { UserNavbar },

  data() {
    return {
      history: [],        // List of all completed parking sessions
      showReceipt: false,  // Show/hide receipt modal
      receipt: {},        // Currently displayed receipt
      task_id: null,      // ID of CSV export task
    };
  },

  // When page loads, fetch parking history
  async mounted() {
    await this.getHistory();
  },

  methods: {
    // Fetch all completed parking sessions from backend
    async getHistory() {
      const token = localStorage.getItem("token");
      const res = await fetch(`${location.origin}/api/user/parking-history`, {
        headers: { "Authentication-Token": token }
      });
      this.history = await res.json();
    },

    openReceipt(h) {
      // Make a copy of the history entry
      this.receipt = { ...h };
      this.showReceipt = true;
    },

    closeReceipt() {
      this.showReceipt = false;
    },

    formatDate(date) {
      return new Date(date).toLocaleString();
    },

    async exportCSV() {
      const token = localStorage.getItem("token");

      const res = await fetch(`${location.origin}/create-csv`, {
        headers: { "Authentication-Token": token }
      });
      const data = await res.json();
      this.task_id = data.task_id;

      Swal.fire({
        icon: 'info',
        title: 'Exporting',
        text: 'CSV export started. It will download automatically when ready.',
      });

      // Check every 2 seconds if CSV is ready
      const interval = setInterval(async () => {
        const statusRes = await fetch(`${location.origin}/get-csv/${this.task_id}`, {
          headers: { "Authentication-Token": token }
        });

        // If CSV is ready, download it and stop checking
        if (statusRes.status === 200) {
          clearInterval(interval);  // Stop checking
          window.location.href = `${location.origin}/get-csv/${this.task_id}`;  // Download file
        }
      }, 2000);  // Check every 2 seconds
    }
  },
};


// 1000 - 1s
// 100 - 1ms