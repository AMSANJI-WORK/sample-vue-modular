import type { PreviewServer, ViteDevServer } from "vite";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { filterSchema } from "../src/modules/orders/_common/schemas";
import { commandSchema } from "../src/lib/contracts";
import { createDesk } from "./desk";

export function installApi(server: ViteDevServer | PreviewServer) {
  let desk = createDesk();
  server.middlewares.use("/api", async (req, res) => {
    res.setHeader("content-type", "application/json");
    res.setHeader("cache-control", "no-store");
    res.setHeader("x-correlation-id", randomUUID());
    const send = (statusCode: number, data: unknown = null, code?: string) => {
      res.statusCode = statusCode;
      res.end(
        JSON.stringify({
          statusCode,
          success: !code,
          data,
          message: code ?? null,
          errors: code ? [{ code, message: code }] : null,
        }),
      );
    };
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "POST" && url.pathname === "/reset") {
        desk = createDesk();
        return send(200, true);
      }
      const role =
        req.headers.authorization === "Bearer demo-review"
          ? "supervisor"
          : req.headers.authorization === "Bearer demo-desk"
            ? "operator"
            : null;
      if (!role) return send(401, null, "UNAUTHENTICATED");
      if (req.headers["x-demo-lag"] === "1") await wait(850);
      if (req.method === "GET" && url.pathname === "/orders")
        return send(
          200,
          desk.list(filterSchema.parse(Object.fromEntries(url.searchParams))),
        );
      const id = url.pathname.match(/^\/orders\/(EX-\d{4})$/)?.[1];
      if (!id || !desk.find(id)) return send(404, null, "NOT_FOUND");
      if (req.method === "GET") return send(200, desk.find(id));
      if (req.method !== "POST") return send(405, null, "METHOD");
      let raw = "";
      for await (const part of req) {
        raw += part;
        if (raw.length > 4096) return send(413, null, "TOO_LARGE");
      }
      const cmd = commandSchema.safeParse(JSON.parse(raw));
      if (!cmd.success) return send(400, null, "INVALID_REQUEST");
      const result = desk.decide(
        role,
        id,
        cmd.data,
        req.headers["x-demo-conflict"] === "1",
      );
      send(result.status, result.data, result.code);
    } catch {
      send(400, null, "INVALID_REQUEST");
    }
  });
}
