import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { request } from "../../../lib/api/client";
import { useSession } from "../../session";
import {
  filterSchema,
  orderSchema,
  resultSchema,
  type Filters,
} from "../_common/schemas";
import { z } from "zod";
export function useOrders() {
  const session = useSession();
  const route = useRoute(),
    router = useRouter();
  const cache = useQueryClient();
  const selected = ref("");
  const filters = computed(() => filterSchema.parse(route.query));
  function change(update: Partial<Filters>) {
    const next = { ...filters.value, page: 1, ...update };
    return router.replace({
      query: {
        q: next.q || undefined,
        status: next.status === "all" ? undefined : next.status,
        page: next.page === 1 ? undefined : next.page,
      },
    });
  }
  const list = useQuery({
    queryKey: computed(
      () => ["orders", session.role, "list", filters.value] as const,
    ),
    queryFn: ({ signal, queryKey: [, role, , f] }) =>
      request(
        "/orders?" + new URLSearchParams({ ...f, page: String(f.page) }),
        resultSchema,
        { role, lag: session.lag },
        { signal },
      ),
  });
  // A decision may remove the current item from a filtered list. Keep the
  // inspector pinned until deliberate navigation so a conflict retains its note.
  watch(
    [filters, () => session.role],
    () => {
      selected.value = "";
    },
    { flush: "sync" },
  );
  watch(
    list.data,
    (v) => {
      if (!v) return;
      if (filters.value.page > v.pages) void change({ page: v.pages });
      if (!selected.value) selected.value = v.items[0]?.id ?? "";
    },
    { immediate: true },
  );
  const detail = useQuery({
    queryKey: computed(
      () => ["orders", session.role, "detail", selected.value] as const,
    ),
    enabled: computed(() => !!selected.value),
    queryFn: ({ signal, queryKey: [, role, , id] }) =>
      request(
        "/orders/" + id,
        orderSchema,
        { role, lag: session.lag },
        { signal },
      ),
  });
  watch(
    () => session.role,
    (_, prior) => {
      cache.removeQueries({ queryKey: ["orders", prior] });
    },
  );
  const refresh = () =>
    cache.invalidateQueries({ queryKey: ["orders", session.role] });
  async function reset() {
    await request("/reset", z.literal(true), session, { body: {} });
    session.conflict = false;
    session.lag = false;
    selected.value = "";
    await change({ status: "all", q: "" });
    await cache.resetQueries({ queryKey: ["orders"] });
    selected.value = list.data.value?.items[0]?.id ?? "";
  }
  return { list, detail, filters, change, selected, refresh, reset };
}
