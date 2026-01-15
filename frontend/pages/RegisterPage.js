import Navbar from "../components/Navbar.js"
export default {
  template: `
    <div>
      <Navbar />
      
      <!-- Registration form container -->
    <div class="auth-container">
        <h2>Register</h2>
        <input placeholder = "Enter Name" v-model = "name" />
        <input placeholder = "Enter Email" v-model = "email" />
        <input placeholder = "Enter Phone Number" v-model = "phone" />
        <input type = "password" placeholder = "Enter Password" v-model = "password" />
        <input type = "password" placeholder = "Confirm Password" v-model = "confirmPassword" />
        <button @click = "register"> Register </button>
        </div>
        </div>
        `,
      components: {
          Navbar
          // <input placeholder = "Enter Vehicle Number" v-model = "vehicleNumber" />        
  },
    data() {
      return {
        email: null,            // User's email
        name: null,             // User's full name
        phone: null,            // User's phone number
        confirmPassword: null,  // Password confirmation (must match password)
        password: null,         // User's password
        role: 'user',           // Default role is 'user' 
      };
  },
  methods: {
    async register() {
      try {
        if (this.password !== this.confirmPassword) {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'Passwords do not match!',
          });
          return;
        }
        const res = await fetch(location.origin+"/register", 
            {
              method: "POST", 
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify({
                'email': this.email, 
                'password': this.password, 
                'role': this.role, 
                'name': this.name, 
                'phone': this.phone, 
                // 'vehicleNumber': this.vehicleNumber
               })
            
            }
        );      // location.origin gives the base URL of the app
        console.log(res);
        if (res.ok) {
          console.log("Registeration successful");
          Swal.fire({
            icon: 'success',
            title: 'Success',
            text: 'Registration successful! Please log in.',
          }).then(() => {
            this.$router.push('/login');
          });
        }
      } catch (error) {
        console.error("Error during login:", error);
      }
    },
  },
};


