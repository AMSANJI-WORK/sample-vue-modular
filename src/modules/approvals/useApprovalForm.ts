import { ref, computed } from "vue";
import { useQueryClient } from "@tanstack/vue-query";
import { request, ApiError } from "../../lib/api/client";
import type { Action } from "../../lib/contracts";
import { orderSchema, type Order } from "../orders";
import { useSession } from "../session";
export function useApprovalForm(current: () => Order) {
  const session = useSession(),
    cache = useQueryClient();
  const draft = ref(""),
    busy = ref(false);
  const notice = ref<
    "noReason" | "failed" | "forbidden" | "conflict" | "done"
  >();
  const message = computed(() => (notice.value ? session.t[notice.value] : ""));
  async function submit(action: Action) {
    if (busy.value) return;
    const reason = draft.value.trim();
    if (!reason) {
      notice.value = "noReason";
      return;
    }
    busy.value = true;
    notice.value = undefined;
    const { id, version } = current();
    const { role, lag, conflict } = session;
    session.conflict = false;
    try {
      const saved = await request(
        "/orders/" + id,
        orderSchema,
        { role, lag },
        { body: { version, action, reason }, conflict },
      );
      if (session.role !== role) return;
      cache.setQueryData(["orders", role, "detail", id], saved);
      draft.value = "";
      notice.value = "done";
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "";
      notice.value =
        code === "STALE_VERSION" || code === "INVALID_STATE"
          ? "conflict"
          : code === "FORBIDDEN"
            ? "forbidden"
            : "failed";
    } finally {
      if (session.role === role)
        await cache.invalidateQueries({ queryKey: ["orders", role] });
      busy.value = false;
    }
  }
  return { draft, busy, notice, message, submit };
}
