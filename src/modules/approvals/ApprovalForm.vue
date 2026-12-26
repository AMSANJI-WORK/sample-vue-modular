<script setup lang="ts">
import { computed } from "vue";
import { Check, Send, X } from "lucide-vue-next";
import { useSession } from "../session";
import type { Order } from "../orders";
import { useApprovalForm } from "./useApprovalForm";
const props = defineProps<{ order: Order }>();
const s = useSession();
const { draft, busy, notice, message, submit } = useApprovalForm(
  () => props.order,
);
const requesting = computed(
  () => props.order.status === "open" && s.role === "operator",
);
const reviewing = computed(
  () => props.order.status === "pending" && s.role === "supervisor",
);
</script>
<template>
  <form @submit.prevent="submit(requesting ? 'request' : 'approve')">
    <template v-if="requesting || reviewing || draft">
      <label for="reason">{{ requesting ? s.t.reason : s.t.note }}</label>
      <textarea
        id="reason"
        v-model="draft"
        rows="3"
        maxlength="240"
        :disabled="busy"
        :placeholder="requesting ? s.t.hint : s.t.reviewHint"
        @input="notice = undefined"
      ></textarea>
    </template>
    <p
      v-if="message"
      role="status"
      :class="notice === 'done' ? 'good' : 'warning'"
    >
      {{ message }}
    </p>
    <div v-if="requesting || reviewing" class="actions">
      <button
        v-if="reviewing"
        type="button"
        class="btn"
        :disabled="busy"
        @click="submit('reject')"
      >
        <X />{{ s.t.reject }}
      </button>
      <button class="btn primary" :disabled="busy" type="submit">
        <Send v-if="requesting" /><Check v-else />{{
          requesting ? s.t.request : s.t.approve
        }}
      </button>
    </div>
    <p v-else class="hint">
      {{
        order.status === "open"
          ? s.t.readOnly
          : order.status === "pending"
            ? s.t.waiting
            : s.t.closed
      }}
    </p>
  </form>
</template>
