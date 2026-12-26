import type { Order, Filters } from "../src/modules/orders/_common/schemas";
import type { Command, Role, Status } from "../src/lib/contracts";
import { transition } from "../src/modules/approvals/state/approval";
const first = [
  "Maya",
  "Noah",
  "Olivia",
  "Liam",
  "Sofia",
  "James",
  "Ava",
  "Amir",
  "Ethan",
  "Leila",
];
const last = ["Brooks", "Kim", "Patel", "Morgan", "Chen", "Rivera", "Miller"];
const cities = [
  "Portland, OR",
  "Austin, TX",
  "Denver, CO",
  "Seattle, WA",
  "Boston, MA",
  "New York, NY",
  "Chicago, IL",
  "Miami, FL",
];
const states: Status[] = [
  "open",
  "pending",
  "open",
  "cancelled",
  "open",
  "pending",
  "rejected",
  "open",
  "pending",
  "open",
];
const pick = <T>(values: T[], i: number) => values[i % values.length]!;
function seed(i: number): Order {
  const status = pick(states, i);
  const history: Order["history"] = [];
  if (status !== "open")
    history.push({
      role: "operator",
      status: "pending",
      reason: "Customer requested a cancellation.",
      at: "2026-03-08T10:00:00Z",
    });
  if (status === "cancelled" || status === "rejected")
    history.push({
      role: "supervisor",
      status,
      reason:
        status === "cancelled"
          ? "Refund confirmed."
          : "Parcel already dispatched.",
      at: "2026-03-08T11:00:00Z",
    });
  return {
    id: "EX-" + (1042 - i),
    customer: pick(first, i) + " " + pick(last, i),
    city: pick(cities, i),
    total: (((i * 71 + 184) % 520) + 10) * 100,
    days: ((i * 5 + 3) % 7) + 1,
    status,
    history,
    version: history.length + 1,
  };
}
export function createDesk() {
  const rows = Array.from({ length: 50 }, (_, i) => seed(i));
  const find = (id: string) => rows.find((o) => o.id === id);
  function list({ page, q, status }: Filters) {
    const counts = { open: 0, pending: 0, cancelled: 0, rejected: 0 };
    const matches = rows.filter((o) => {
      counts[o.status]++;
      return (
        (status === "all" || o.status === status) &&
        [o.id, o.customer, o.city]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase())
      );
    });
    const pages = Math.max(1, Math.ceil(matches.length / 8));
    const offset = (Math.min(page, pages) - 1) * 8;
    return {
      items: matches.slice(offset, offset + 8),
      count: matches.length,
      pages,
      counts,
    };
  }
  function decide(role: Role, id: string, cmd: Command, conflict = false) {
    const order = find(id);
    if (!order) return { status: 404, code: "NOT_FOUND" };
    if ((role === "operator") !== (cmd.action === "request"))
      return { status: 403, code: "FORBIDDEN" };
    if (conflict && order.version === cmd.version) {
      order.version++;
      order.days++;
    }
    if (order.version !== cmd.version)
      return { status: 409, code: "STALE_VERSION" };
    const next = transition(order.status, role, cmd.action);
    if (!next) return { status: 409, code: "INVALID_STATE" };
    order.status = next;
    order.version++;
    order.history.push({
      status: next,
      role,
      at: new Date().toISOString(),
      reason: cmd.reason,
    });
    return { status: 200, data: order };
  }
  return { find, list, decide };
}
