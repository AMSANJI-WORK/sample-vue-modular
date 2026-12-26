import type { Action, Role, Status } from "../../../lib/contracts";
export function transition(
  status: Status,
  role: Role,
  action: Action,
): Status | null {
  if (status === "open" && role === "operator" && action === "request")
    return "pending";
  if (status === "pending" && role === "supervisor") {
    if (action === "approve") return "cancelled";
    if (action === "reject") return "rejected";
  }
  return null;
}
