import Navbar from "./components/Navbar.js"

// Import the router (handles page navigation)
import router from "./utils/router.js"

const app = new Vue({
    // el: '#app' - Mount the app to the HTML element with id="app"
    el : '#app',
    template : `
        <div>
            <Navbar />
            
            <!-- This is where pages get displayed when user navigates -->
            <!-- Different pages load here based on the URL -->
            <router-view>
            
            
            </router-view>
        </div>

     `,

    router,
})