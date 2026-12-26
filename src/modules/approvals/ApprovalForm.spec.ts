import { it, expect, vi } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createPinia } from "pinia";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import ApprovalForm from "./ApprovalForm.vue";
import { transition } from "./state/approval";
it("forbids an invalid state transition", () => {
  expect(transition("open", "operator", "approve")).toBeNull();
  expect(transition("cancelled", "operator", "request")).toBeNull();
  expect(transition("pending", "supervisor", "reject")).toBe("rejected");
});
it("keeps unsaved notes and invalidates the role scope once on a stale submission", async () => {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = mount(ApprovalForm, {
    props: {
      order: {
        id: "EX-1042",
        customer: "Customer",
        city: "City",
        days: 1,
        total: 3500,
        status: "open",
        version: 1,
        history: [],
      },
    },
    global: {
      plugins: [createPinia(), [VueQueryPlugin, { queryClient: client }]],
    },
  });
  const post = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        success: false,
        statusCode: 409,
        message: null,
        data: null,
        errors: [{ code: "STALE_VERSION", message: "changed" }],
      }),
      { status: 409 },
    ),
  );
  vi.stubGlobal("fetch", post);
  try {
    await wrapper.find("form").trigger("submit");
    expect(post).not.toHaveBeenCalled();
    await wrapper.find("textarea").setValue("keep this");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(wrapper.find("textarea").element.value).toBe("keep this");
    expect(wrapper.findAll("[role=status]")).toHaveLength(1);
    expect(wrapper.text()).toContain("Another reviewer");
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ["orders", "operator"],
    });
  } finally {
    vi.unstubAllGlobals();
    wrapper.unmount();
    client.clear();
  }
});
