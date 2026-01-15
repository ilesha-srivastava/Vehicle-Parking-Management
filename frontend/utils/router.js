import Home from "../pages/HomePage.js";
import LoginPage from "../pages/LoginPage.js";
import RegisterPage from "../pages/RegisterPage.js";
import AdminDashboard from "../pages/AdminDashboard.js";
import ParkingLots from "../pages/LotManagement.js";
import CrudLot from "../pages/CrudLot.js";
import UserDashboard from "../pages/UserDashboard.js";
import AdminViewLot from "../pages/AdminViewLot.js";
import UserManagement from "../pages/UserManagement.js";
import FindParking from "../pages/FindParking.js";
import MyVehicles from "../pages/UserVehicles.js";
import UserHistory from "../pages/UserHistory.js";


const routes = [
    {path : '/', component : Home},
    {path : '/login', component : LoginPage},
    {path : '/register', component : RegisterPage},
    // admin routes 
    {path : '/admin-dashboard', component : AdminDashboard},
    {path : '/parking-lot', component : ParkingLots},
    {path : '/admin/view-lot/:lotId', component : AdminViewLot, meta:{auth:true, admin:true}},
    {path : '/add-lot', component : CrudLot},
    {path : '/edit-lot/:lotId', component : CrudLot},
    { path: "/admin/users", component: UserManagement },
    
    // user routes 
    {path : '/user-dashboard', component : UserDashboard},
    {path : '/find-parking', component : FindParking},
    {path : '/my-vehicles', component : MyVehicles},
    {path : '/user-history', component : UserHistory},

    // {path : '*', redirect: '/'}  // Redirect any unknown routes to home page
  ]
  
const router = new VueRouter({
    routes
});

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  // Protect admin routes
  if (to.path.startsWith("/admin")) {
    if (!token || role !== "admin") {
      Swal.fire({
        icon: "warning",
        title: "Unauthorized Access",
        text: "Please login as admin to continue.",
      }).then(() => next("/login"));
      return;
    }
  }

  // Protect user dashboard
  if (to.path.startsWith("/user")) {
    if (!token || role !== "user") {
      Swal.fire({
        icon: "warning",
        title: "Unauthorized Access",
        text: "Please login as a user to continue.",
      }).then(() => next("/login"));
      return;
    }
  }

  next(); // Allow navigation
});
export default router;