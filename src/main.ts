import { createApp } from "vue";
import { createPinia } from "pinia";
import { createRouter, createWebHistory, RouterView } from "vue-router";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/vazirmatn/index.css";
import "./style.css";
import DeskPage from "./DeskPage.vue";
const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: "/", component: DeskPage }],
});
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 15000, refetchOnWindowFocus: false },
  },
});
createApp(RouterView)
  .use(createPinia())
  .use(router)
  .use(VueQueryPlugin, { queryClient })
  .mount("#app");
