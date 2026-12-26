import { defineStore } from "pinia";
import { computed, ref, watchEffect } from "vue";
import { roleSchema } from "../../lib/contracts";
import { messages } from "./messages";

export const useSession = defineStore("session", () => {
  const role = ref(
    roleSchema.catch("operator").parse(sessionStorage.getItem("role")),
  );
  const fa = ref(localStorage.getItem("lang") === "fa");
  const dark = ref(localStorage.getItem("theme") === "dark");
  const lag = ref(false);
  const conflict = ref(false);
  const t = computed(() => (fa.value ? messages.fa : messages.en));
  const fmt = computed(
    () => new Intl.NumberFormat(fa.value ? "fa-IR" : "en-US"),
  );
  watchEffect(() => {
    const html = document.documentElement;
    html.lang = fa.value ? "fa" : "en";
    html.dir = fa.value ? "rtl" : "ltr";
    html.dataset.theme = dark.value ? "dark" : "light";
    sessionStorage.setItem("role", role.value);
    localStorage.setItem("lang", html.lang);
    localStorage.setItem("theme", html.dataset.theme);
  });
  return {
    role,
    fa,
    dark,
    lag,
    conflict,
    t,
    n: (v: number) => fmt.value.format(v),
  };
});
