import Navbar from "../components/Navbar.js"
export default {
  template: `
    <div class="home-container">
        <Navbar />
    <main>
        <section class="hero">
            <div class="container">
                <h1>Smart Parking Management System</h1>
                <p>Streamline your parking operations with our comprehensive solution for parking lots, spot management and vehicle tracking</p>
                
                <!-- Get Started button -->
                <div class="buttons">
                    <a href="#" class="btn primary" @click.prevent="getStarted">Get Started</a>
                </div>
            </div>
        </section>

        <section class="features">
            <div class="container">
                <h2>Why Choose SpotSecure?</h2>
                <div class="feature-list">
                    <div class="feature-card">
                        <div class="icon-container">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-truck"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>
                        </div>
                        <h3>Efficient Vehicle Management</h3>
                        <p>Track vehicles entering and leaving your facilities in real-time with automatic license plate recognition.</p>
                    </div>
                    <div class="feature-card">
                        <div class="icon-container">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-map-pin"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                        </div>
                        <h3>Multiple Parking Lots</h3>
                        <p>Manage multiple parking facilities from a single dashboard with customizable layouts and spot configurations.</p>
                    </div>
                    <div class="feature-card">
                        <div class="icon-container">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-clipboard"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>
                        </div>
                        <h3>Detailed Reporting</h3>
                        <p>Generate comprehensive reports on occupancy rates, revenue, peak hours, and more to optimize your operations.</p>
                    </div>
                </div>
            </div>
        </section>

        <section class="cta">
            <div class="container">
                <h2>Ready to revolutionize your parking management?</h2>
                <p>Join hundreds of facilities already using SpotSecure to optimize their operations</p>
            </div>
        </section>
    </main>

    <!-- FOOTER -->
    <footer class="footer">
        <div class="container">
            <p>&copy; 2025 SpotSecure Parking Management. All rights reserved.</p>
        </div>
    </footer>
    </div>
  `,
  
  // Include Navbar component
  components: {
    Navbar
  },
  methods: {
    async getStarted() {
      this.$router.push("/login");
    },
  },
};
