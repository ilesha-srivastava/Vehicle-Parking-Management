export default {
  template: `
        <nav class="navbar">
        <!-- App logo -->
        <div class="logo">
            ParkingApp
        </div>
        
        <!-- Admin menu links -->
        <div class="nav-links">
            <a href="#" @click.prevent="goProfile">
                <i class="fa-solid fa-house-user"></i>
                Admin Dashboard
            </a>
            <a href="#" @click.prevent="goParkingLots">
                <i class="fa-solid fa-location-dot"></i>
                Parking Lots
            </a>
            <a href="#" @click.prevent="goUsers">
                <i class="fa-regular fa-user"></i>
                Manage Users
            </a>
        </div>
        
        <!-- Right side of navbar (Logout) -->
        <div class="right-nav">
            <a href="#" @click.prevent="logout">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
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
        goProfile(){
            this.$router.push('/admin-dashboard');
        }   ,       
        goParkingLots(){    
            this.$router.push('/parking-lot');
        },
        goUsers(){    
            this.$router.push('/admin/users');
        },
        goSettings(){    
            this.$router.push('/settings');
        },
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