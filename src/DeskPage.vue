<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from "vue";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  RotateCw,
  SlidersHorizontal,
  Inbox,
  Clock3,
  CircleCheck,
  CircleX,
  X,
  Layers,
  Package,
  ShieldCheck,
  Headphones,
  ArrowRight,
} from "lucide-vue-next";
import { useOrders } from "./modules/orders";
import { useSession } from "./modules/session";
import OrderDetail from "./OrderDetail.vue";
const s = useSession();
const t = computed(() => s.t);
const { list, detail, filters, change, selected, refresh, reset } = useOrders();
const { data: result, isFetching, isError } = list;
const { data: current, isError: detailError } = detail;
const dialog = ref<HTMLDialogElement>(),
  settings = ref<HTMLDialogElement>();
const media = window.matchMedia("(max-width: 1030px)");
const compact = ref(media.matches);
const offline = ref(!navigator.onLine);
function resize() {
  compact.value = media.matches;
  if (!compact.value) dialog.value?.close();
}
function connection() {
  offline.value = !navigator.onLine;
  if (!offline.value) void refresh();
}
onMounted(() => {
  media.addEventListener("change", resize);
  window.addEventListener("online", connection);
  window.addEventListener("offline", connection);
});
onUnmounted(() => {
  media.removeEventListener("change", resize);
  window.removeEventListener("online", connection);
  window.removeEventListener("offline", connection);
});
const states = [
  ["open", Inbox],
  ["pending", Clock3],
  ["cancelled", CircleCheck],
  ["rejected", CircleX],
] as const;
const search = ref(filters.value.q);
let timer: ReturnType<typeof setTimeout>;
function applySearch() {
  clearTimeout(timer);
  timer = setTimeout(() => void change({ q: search.value.trim() }), 220);
}
watch(
  () => filters.value.q,
  (q) => (search.value = q),
);
onUnmounted(() => clearTimeout(timer));
function clear() {
  clearTimeout(timer);
  search.value = "";
  void change({ status: "all", q: "" });
}
function select(id: string) {
  selected.value = id;
  if (compact.value) dialog.value?.showModal();
}
const resetting = ref(false),
  resetError = ref(false);
async function restore() {
  resetting.value = true;
  try {
    await reset();
    settings.value?.close();
    resetError.value = false;
  } catch {
    resetError.value = true;
  } finally {
    resetting.value = false;
  }
}
</script>
<template>
  <header>
    <div class="wrap row">
      <div class="brand" dir="ltr">
        <span><Layers /></span>Dispatch
      </div>
      <div class="tools">
        <div class="roles" role="group" :aria-label="t.role">
          <button
            v-for="role in ['operator', 'supervisor'] as const"
            :key="role"
            :aria-pressed="s.role === role"
            @click="s.role = role"
          >
            <Headphones v-if="role === 'operator'" /><ShieldCheck v-else />{{
              t[role]
            }}
          </button>
        </div>
        <button class="lang" @click="s.fa = !s.fa">{{ t.language }}</button
        ><button class="icon" :aria-label="t.theme" @click="s.dark = !s.dark">
          <Sun v-if="s.dark" /><Moon v-else />
        </button>
      </div>
    </div>
  </header>
  <main class="wrap">
    <p v-if="offline" role="alert" class="warning">{{ t.offline }}</p>
    <div class="row top">
      <div>
        <h1>{{ t.title }}</h1>
        <p>{{ t.intro }}</p>
      </div>
      <div class="tools">
        <button class="icon btn" :aria-label="t.refresh" @click="refresh()">
          <RotateCw :class="{ spin: isFetching }" />
        </button>
        <button class="btn" @click="settings?.showModal()">
          <SlidersHorizontal />{{ t.settings }}
        </button>
      </div>
    </div>
    <div class="stats">
      <button
        v-for="[status, icon] in states"
        :key="status"
        :class="['card', status]"
        :aria-pressed="filters.status === status"
        @click="change({ status: filters.status === status ? 'all' : status })"
      >
        <span class="stat-icon"><component :is="icon" /></span
        ><span class="stat-label"
          >{{ t[status]
          }}<b>{{ result ? s.n(result.counts[status]) : "–" }}</b></span
        ><ArrowRight class="arrow" />
      </button>
    </div>
    <div class="grid">
      <section class="panel list">
        <div class="row toolbar">
          <h2>
            {{ t.queue }}
            <span class="count">{{ s.n(result?.count ?? 0) }}</span>
          </h2>
          <label class="search"
            ><Search /><input
              v-model="search"
              type="search"
              maxlength="64"
              :aria-label="t.search"
              :placeholder="t.search"
              @input="applySearch"
          /></label>
        </div>
        <div v-if="filters.status !== 'all' || filters.q" class="filter">
          <button @click="clear">{{ t.clear }} <X /></button>
        </div>
        <div v-if="isError" class="empty" role="alert">
          {{ t.error
          }}<button class="btn" @click="refresh()">{{ t.retry }}</button>
        </div>
        <div v-else-if="!result" class="empty" role="status">
          {{ t.loading }}
        </div>
        <div v-else-if="!result.count" class="empty">
          <Package />{{ t.empty
          }}<button class="btn" @click="clear">{{ t.clear }}</button>
        </div>
        <template v-else>
          <div class="table-head cells">
            <span>{{ t.id }}</span
            ><span>{{ t.customer }}</span
            ><span>{{ t.amount }}</span
            ><span>{{ t.delay }}</span
            ><span>{{ t.status }}</span>
          </div>
          <button
            v-for="o in result.items"
            :key="o.id"
            class="order cells"
            :aria-pressed="!compact && selected === o.id"
            @click="select(o.id)"
          >
            <bdi class="id">#{{ o.id }}</bdi
            ><span class="person"
              ><strong dir="ltr">{{ o.customer }}</strong
              ><small dir="ltr">{{ o.city }}</small></span
            ><bdi dir="ltr" class="money">${{ s.n(o.total / 100) }}</bdi>
            <span :class="['delay', { urgent: o.days >= 5 }]"
              >{{ s.n(o.days) }}{{ t.days }}</span
            >
            <span :class="['chip', o.status]">{{ t[o.status] }}</span
            ><ChevronRight class="chevron" />
          </button>
          <div class="row footer">
            <span
              >{{ s.n((filters.page - 1) * 8 + 1) }}–{{
                s.n(Math.min(result.count, filters.page * 8))
              }}
              {{ t.of }} {{ s.n(result.count) }}</span
            >
            <div class="pages">
              <button
                class="icon"
                :disabled="filters.page <= 1"
                :aria-label="t.prev"
                @click="change({ page: filters.page - 1 })"
              >
                <ChevronLeft />
              </button>
              <button
                v-for="p in result.pages"
                :key="p"
                :aria-current="p === filters.page ? 'page' : undefined"
                @click="change({ page: p })"
              >
                {{ s.n(p) }}
              </button>
              <button
                class="icon"
                :disabled="filters.page >= result.pages"
                :aria-label="t.next"
                @click="change({ page: filters.page + 1 })"
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </template>
      </section>
      <aside v-if="!compact" class="panel">
        <OrderDetail v-if="current" :order="current" />
        <div v-else class="empty">
          <Package />{{ detailError ? t.error : selected ? t.loading : t.empty
          }}<button v-if="detailError" class="btn" @click="refresh()">
            {{ t.retry }}
          </button>
        </div>
      </aside>
    </div>
    <dialog ref="dialog" :aria-label="t.details">
      <OrderDetail
        v-if="current && compact"
        :order="current"
        @close="dialog?.close()"
      />
      <div v-else class="empty">
        {{ detailError ? t.error : t.loading
        }}<button class="btn" @click="dialog?.close()">{{ t.close }}</button>
      </div>
    </dialog>
    <dialog ref="settings" :aria-label="t.settings">
      <div class="options">
        <div class="row">
          <h2>{{ t.settings }}</h2>
          <button class="icon" :aria-label="t.close" @click="settings?.close()">
            <X />
          </button>
        </div>
        <label><input v-model="s.lag" type="checkbox" />{{ t.lag }}</label>
        <label
          ><input v-model="s.conflict" type="checkbox" />{{ t.race }}</label
        >
        <p v-if="resetError" role="alert">{{ t.error }}</p>
        <button class="btn" :disabled="resetting" @click="restore">
          {{ t.reset }}
        </button>
      </div>
    </dialog>
  </main>
</template>
