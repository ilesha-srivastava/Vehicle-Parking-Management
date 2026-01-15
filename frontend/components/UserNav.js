export default {
  template: `
        <nav class="navbar">
        <div class="logo">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-shield"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
            ParkingApp
        </div>
        <div class="nav-links">            
            <!-- User Dashboard link -->
            <a href="#" @click.prevent="goProfile">
                <i class="fa-solid fa-house-user"></i>
                User Dashboard
            </a>
            
            <!-- Find Parking link -->
            <a href="#" @click.prevent="goFindParking">
                <i class="fa-solid fa-location-dot"></i>
                Find Parking 
            </a>
            
            <!-- My Vehicles link -->
            <a href="#" @click.prevent="goVehicles">
                <i class="fa-solid fa-car"></i>
                My vehicles
            </a>
            
            <!-- Parking History link -->
            <a href="#" @click.prevent="goHistory">
                <i class="fa-solid fa-clock-rotate-left"></i>
                History
            </a>
        </div>

        <!-- Right side of navbar (Logout) -->
        <div class="right-nav">
            <!-- Logout button -->
            <a href="#" @click.prevent="logout">            
                <i class="fa-solid fa-right-from-bracket"></i>
                Logout
            </a>
        </div>
    </nav>
  `,
    data(){
        return {
            
        }
    },
    

  methods:{        
        // Navigate to user dashboard
        goProfile(){
            this.$router.push('/user-dashboard');
        },
        
        // Navigate to find parking page
        goFindParking(){    
            this.$router.push('/find-parking');
        },
        
        // Navigate to my vehicles page
        goVehicles(){    
            this.$router.push('/my-vehicles');
        },
        
        // Navigate to parking history page
        goHistory(){
            this.$router.push('/user-history');
        },
        
        // Logout user and clear stored data
        logout(){
            console.log(localStorage.getItem('user'));
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('role');
            localStorage.removeItem('email');
            this.$router.replace("/");
            localStorage.clear();
        }
    }
};



// cdn -> .js files 
// cli -> .vue files