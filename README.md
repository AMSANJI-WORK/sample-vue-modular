# Dispatch · Order review desk

A Vue 3 operations console where an operator requests a cancellation and a supervisor reviews it. Compare two decisions about the same order without losing the second reviewer's notes.

![Dispatch order review](docs/desk.png)

## Run locally

Use Node 24 and pnpm 10.26.2.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://127.0.0.1:5174. Search for EX-1042, enter a reason and request cancellation. Change to Supervisor to approve. Run `pnpm reset` while the server is running and refresh any open tabs.

## Reproduce a conflict

Open the desk in two tabs, switch both to Supervisor and select EX-1041. Write different notes. Approve in the first tab and reject in the second. The second tab shows the newer status and keeps the unsent note. Demo settings can also simulate a conflict on the next save.

## Code tour

- [Query composable](src/modules/orders/composables/useOrders.ts) owns remote order data. Pinia holds session choices and the URL retains search state.
- [Approval policy](src/modules/approvals/state/approval.ts) defines the allowed role and status transitions.
- [Form logic](src/modules/approvals/useApprovalForm.ts) coordinates validation and mutation feedback.
- [Fixture service](server/desk.ts) checks versions and permissions on the server.

Read the [concurrent editing decision](docs/adr/001-review.md).

## Verify

```sh
pnpm check
pnpm exec playwright install --with-deps chromium webkit
pnpm test:e2e
```

Stop the development server before Playwright starts its own. The check covers formatting, import boundaries, lint, types, Vitest and the build. Browser tests cover role changes, conflicts, keyboard focus and the mobile layout.

Vite serves an in-memory API for development and preview. Reset affects every tab. Role switching is a local demonstration. No open-source license has been assigned.
