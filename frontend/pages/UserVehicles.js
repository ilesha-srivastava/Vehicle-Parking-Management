import UserNavbar from "../components/UserNav.js";

export default {
    template: `
    <div>
        <UserNavbar />
        <div class="dashboard-container">
            <div class="parking-lots-section">
                <div class="section-header">
                    <h2>My Vehicles</h2>
                    <button class="btn primary" @click="openAddVehicleModal">
                        <i class="fas fa-plus"></i> Add Vehicle
                    </button>
                </div>

                <!-- VEHICLES TABLE (if user has vehicles) -->
                <div v-if="vehicles.length">
                    <table class="user-table">
                        <thead>
                        <tr>
                            <th>Plate Number</th>
                            <th>Model</th>
                            <th>Color</th>
                            <th>Added On</th>
                            <th>Actions</th>
                        </tr>
                        </thead>
                        <tbody>
                        <tr v-for="v in vehicles" :key="v.id">
                            <td>{{ v.plate_number }}</td>
                            <td>{{ v.model || '-' }}</td>
                            <td>{{ v.color || '-' }}</td>
                            <td>{{ formatDate(v.created_at) }}</td>
                            <td>
                                <div class="action-buttons">
                                    <button title="Edit" @click="openEditModal(v)">
                                      <i class="fas fa-edit"></i>
                                    </button>
                                    <button title="Delete" @click="deleteVehicle(v.id)">
                                      <i class="fas fa-trash-alt"></i>
                                    </button>
                                </div>
                        </tr>
                        </tbody>
                    </table>
                </div>
                
                <!-- Message if no vehicles -->
                <p v-else class="no-data">No vehicles added yet.</p>
            </div>

            <!-- ADD VEHICLE MODAL (Popup) -->
            <div v-if="showAddVehicleModal" class="modal" @click.self="closeAddVehicleModal">
                <div class="modal-card">
                    <h3>Add Vehicle</h3>

                    <form @submit.prevent="addVehicle">
                        <div class="form-group">
                            <label>Plate Number</label>
                            <input v-model="newVehicle.plate_number" placeholder="License Plate Number" />
                        </div>

                        <div class="form-group">
                            <label>Model</label>
                            <input v-model="newVehicle.model" placeholder="Model (optional)" />
                        </div>

                        <div class="form-group">
                            <label>Color</label>
                            <input v-model="newVehicle.color" placeholder="Color (optional)" />
                        </div>                      
    
                        
                        <div class="modal-actions">
                            <button class="btn primary">Add Vehicle</button>
                            <button class="btn" style="color:white" @click="closeAddVehicleModal">Cancel</button>
                        </div>
                    </form>
                </div>
            </div>

            <!-- EDIT VEHICLE MODAL (Popup) -->
            <div v-if="showEditModal" class="modal" @click.self="closeEditModal">
                <div class="modal-content">

                    <div class="modal-header">
                        <h2>Edit Vehicle</h2>
                        <button class="close-button" @click="closeEditModal">&times;</button>
                    </div>

                    <form @submit.prevent="updateVehicle">
                        <div class="form-group">
                            <label>Plate Number</label>
                            <input v-model="editVehicle.plate_number" required />
                        </div>

                        <div class="form-group">
                            <label>Model</label>
                            <input v-model="editVehicle.model" />
                        </div>

                        <div class="form-group">
                            <label>Color</label>
                            <input v-model="editVehicle.color" />
                        </div>

                        <div class="modal-actions">
                            <button type="submit" class="btn primary">Save Changes</button>
                            <button type="button" class="btn" @click="closeEditModal">Cancel</button>
                            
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
      userName: "",
      vehicles: [],
      showAddVehicleModal: false,
      showEditModal: false,
      currentParking: [],   
      newVehicle: {
        plate_number: "",
        model: "",
        color: "",
      },
      editVehicle: {
        plate_number: "",
        model: "",
        color: "",
      },
    };
  },

    // When page loads, fetch all vehicles
    async mounted() {
        try {
            await this.getVehicles();  // Load vehicles from backend
            this.userName = localStorage.getItem("user_name") || "User";
        } catch (err) {
            console.error("Error fetching details:", err);
        }
    },

  methods: {
    
    async getVehicles(){
        const token = localStorage.getItem("token");
        const email =  localStorage.getItem("email");
        const vRes = await fetch(`${location.origin}/api/user/${email}/vehicles`, {
        headers: { "Authentication-Token": token },
      });
      this.vehicles = await vRes.json();
      return this.vehicles;
    },

    formatDate(date) {
      return new Date(date).toLocaleString();
    },

    openAddVehicleModal() {
      this.showAddVehicleModal = true;
    },

    closeAddVehicleModal() {
      this.showAddVehicleModal = false;
      // clear fields 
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
        Swal.fire({
          icon: "success",
          title: "Success",
          text: data.message,
        });
        this.closeAddVehicleModal();
        this.getVehicles(); // Refresh
      } catch (error) {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: "Failed to add vehicle. Please try again.",
        });
        console.error("Error adding vehicle:", error);
      }
    },

    openEditModal(vehicle) {
      this.editVehicle = { ...vehicle }; // Shallow copy to avoid direct binding
      this.showEditModal = true;
    },

    closeEditModal() {
      this.showEditModal = false;
      this.editVehicle = { plate_number: "", model: "", color: "" };
    },

    async updateVehicle() {
      const token = localStorage.getItem("token");
      try {
        const res = await fetch(`${location.origin}/api/user/update-vehicle/${this.editVehicle.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "Authentication-Token": token,
          },
          body: JSON.stringify(this.editVehicle),
        });
        const data = await res.json();
        Swal.fire({
          icon: "success",
          title: "Success",
          text: data.message,
        });
        this.closeEditModal();
        this.getVehicles(); // Refresh
      } catch (error) {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: "Failed to update vehicle. Please try again.",
        });
        console.error("Error updating vehicle:", error);
      }
    },

    async deleteVehicle(vehicleId) {
      const token = localStorage.getItem("token");
      if (!confirm("Are you sure you want to delete this vehicle?")) {
        return;
      }
      try {
        const res = await fetch(`${location.origin}/api/user/vehicles/delete/${vehicleId}`, {
          method: "DELETE",
          headers: {
            "Authentication-Token": token,
          },
        });
        const data = await res.json();
        Swal.fire({
          icon: "success",
          title: "Success",
          text: data.message,
        });
        this.getVehicles(); // Refresh
      } catch (error) {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: "Failed to delete vehicle. Please try again.",
        });
        console.error("Error deleting vehicle:", error);
      }

    }

}
}