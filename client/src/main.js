// Vue application entry point
import { createApp } from "vue";
import { createRouter, createWebHistory } from "vue-router";
import "./style.css";
import App from "./App.vue";
import Home from "./views/Home.vue";
import AdminDashboard from "./views/AdminDashboard.vue";
import MyFilesView from "./views/MyFilesView.vue";

// Define application routes
const routes = [
  { path: "/", component: Home },
  { path: "/admin", component: AdminDashboard },
  { path: "/my-files", component: MyFilesView },
  { path: "/files", redirect: "/my-files" },
];

// Create router instance with history mode
const router = createRouter({
  history: createWebHistory("/"),
  routes,
});

// Initialize and mount Vue application
const app = createApp(App);
app.use(router);
app.mount("#app");
