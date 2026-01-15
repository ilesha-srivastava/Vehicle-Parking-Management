import Navbar from "../components/Navbar.js"
// import Swal from 'sweetalert2';
export default {
  template: `
    <div>
      <Navbar />
      
      <!-- Login form container -->
      <div class="auth-container">
        <h2>Login</h2>
      
          <input type="email" placeholder="Email" v-model="email" required />
          <input type="password" placeholder="Password" v-model="password" required />
          <button @click="login"> Sign In </button>
          <p class="reg">Don't have an account? <router-link to="/register">Register here</router-link></p>
          
          <!-- Show error/success messages -->
          <p class="auth-message" v-if="message">{{ message }}</p>
      </div>
    </div>
    `,
  components: {
    Navbar
  },

  data() {
    return { 
      email: null,
      password: null,
      role: null,
      message: ''

    };
  },

  methods: {
    // Login user with email and password
    async login() {
      try {
        // Send login request to backend
        const res = await fetch(location.origin + "/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 'email': this.email, 'password': this.password, 'role': this.role}),
        }); 

        

        if (res.ok) {
          const data = await res.json();  
          console.log("Login successful", data);

          localStorage.setItem("user", JSON.stringify(data));
          localStorage.setItem("token", data.token);
          localStorage.setItem("role", data.role);   
          localStorage.setItem("email", data.email); 

          if (data.role === "admin"){
            Swal.fire({
              icon: 'success',
              title: 'Success',
              text: 'Login successful!',
            }).then(() => {
            this.$router.push("/admin-dashboard");
            });
          }
          
          else{
            Swal.fire({
              icon: 'success',
              title: 'Success',
              text: 'Login successful!',
            }).then(() => {
              this.$router.push("/user-dashboard");
            });
          }
        } else {
          console.log("Login failed");
          this.message = "Invalid email or password.";
        
      } 
    }
    catch (err) {
        console.log(err);
      }
    },
  },
};

