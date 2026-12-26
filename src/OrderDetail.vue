<script setup lang="ts">
import { MapPin, PackageOpen, Clock3, X } from "lucide-vue-next";
import type { Order } from "./modules/orders";
import { ApprovalForm } from "./modules/approvals";
import { useSession } from "./modules/session";
defineProps<{ order: Order }>();
defineEmits<{ close: [] }>();
const s = useSession();
const timestamp = (at: string) =>
  new Intl.DateTimeFormat(s.fa ? "fa-IR" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(at));
</script>
<template>
  <div class="detail">
    <div class="row heading">
      <h2><PackageOpen />{{ s.t.details }}</h2>
      <button
        class="icon close"
        :aria-label="s.t.close"
        @click="$emit('close')"
      >
        <X />
      </button>
    </div>
    <section class="summary">
      <div class="row">
        <strong class="number" dir="ltr">#{{ order.id }}</strong
        ><span :class="['chip', order.status]">{{ s.t[order.status] }}</span>
      </div>
      <div class="identity">
        <div class="avatar" dir="ltr">
          {{
            order.customer
              .split(" ")
              .map((c) => c[0])
              .join("")
          }}
        </div>
        <div>
          <strong dir="ltr">{{ order.customer }}</strong
          ><small
            ><MapPin /><bdi>{{ order.city }}</bdi></small
          >
        </div>
      </div>
      <div class="facts">
        <div>
          <small>{{ s.t.amount }}</small
          ><strong dir="ltr">${{ s.n(order.total / 100) }}</strong>
        </div>
        <div>
          <small>{{ s.t.delay }}</small
          ><strong class="late"
            ><Clock3 />{{ s.n(order.days) }}{{ s.t.days }}</strong
          >
        </div>
      </div>
    </section>
    <ApprovalForm :key="order.id + s.role" :order="order" />
    <section class="timeline">
      <h3>{{ s.t.history }}</h3>
      <div v-for="e in [...order.history].reverse()" :key="e.at" class="event">
        <strong>{{ s.t[e.status] }} · {{ s.t[e.role] }}</strong>
        <small>{{ timestamp(e.at) }} UTC</small>
        <p dir="auto">{{ e.reason }}</p>
      </div>
      <div class="event">
        <strong>{{ s.t.placed }}</strong
        ><small>{{ s.n(order.days) }}{{ s.t.days }}</small>
      </div>
    </section>
  </div>
</template>
