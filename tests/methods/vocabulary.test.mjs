import { test } from "node:test";
import assert from "node:assert/strict";
import { BillingInvoice, Opportunity, SupportCase } from "../../wasm/handlers.ts";

/* An instance as the host's shim makes one: fields of `self` defined on a fresh object of the class. */
const of = (Cls, self) => Object.assign(new Cls(), self);

test("outstanding is amount less amountPaid; overdue once due and unpaid", async () => {
  const r = await of(BillingInvoice, { number: "A-1", amount: 120.1, amountPaid: 20, currency: "GBP", paymentStatus: "failed", dueOn: "2026-06-01" }).outstanding({ asOf: "2026-06-27" });
  assert.deepEqual(r, { number: "A-1", outstanding: { amount: 100.1, currency: "GBP" }, unpaid: true, overdue: true, daysOverdue: 26, dueOn: "2026-06-01", asOf: "2026-06-27" });
  const paid = await of(BillingInvoice, { amount: 50, amountPaid: 50, paymentStatus: "succeeded", dueOn: "2026-01-01" }).outstanding({ asOf: "2026-06-27" });
  assert.deepEqual([paid.outstanding.amount, paid.overdue, paid.daysOverdue], [0, false, 0]);
  const due = await of(BillingInvoice, { amount: 10, amountPaid: 0, paymentStatus: "pending", dueOn: "2026-06-27T23:59:59Z" }).outstanding({ asOf: "2026-06-27" });
  assert.deepEqual([due.dueOn, due.overdue], ["2026-06-27", false]);
  await assert.rejects(() => of(BillingInvoice, {}).outstanding({ asOf: "last tuesday" }), /asOf must be a day/);
});

test("weighted is amount times probability, as money in the deal's currency", async () => {
  const r = await of(Opportunity, { amount: 33333.33, probability: 0.3, currency: "USD" }).weighted();
  assert.deepEqual(r.weighted, { amount: 10000, currency: "USD" });
  assert.equal((await of(Opportunity, { amount: 100 }).weighted()).weighted, null);
});

test("an open deal past its expected close date is slipping; a decided one never", async () => {
  const late = await of(Opportunity, { status: "open", closeOn: "2026-06-20" }).isSlipping({ asOf: "2026-06-27" });
  assert.deepEqual([late.slipping, late.daysPastExpectedClose], [true, 7]);
  assert.equal((await of(Opportunity, { status: "open", closeOn: "2026-06-27" }).isSlipping({ asOf: "2026-06-27" })).slipping, false);
  assert.equal((await of(Opportunity, { status: "won", closeOn: "2026-01-01" }).isSlipping({ asOf: "2026-06-27" })).slipping, false);
  const none = await of(Opportunity, { status: "open" }).isSlipping({ asOf: "2026-06-27" });
  assert.deepEqual([none.slipping, none.reasons[0]], [false, "the deal is open with no expected close date"]);
});

test("escalated is open at urgent or high priority", async () => {
  assert.equal((await of(SupportCase, { status: "open", priority: "urgent" }).isEscalated()).escalated, true);
  assert.equal((await of(SupportCase, { status: "open", priority: "medium" }).isEscalated()).escalated, false);
  assert.equal((await of(SupportCase, { status: "pending", priority: "high" }).isEscalated()).escalated, false);
});

test("age counts to closedOn once resolved and says who the case waits on", async () => {
  const open = await of(SupportCase, { status: "open", openedOn: "2026-06-01", updatedOn: "2026-06-20" }).age({ asOf: "2026-06-27" });
  assert.deepEqual([open.daysOpen, open.daysSinceUpdate, open.waitingOn], [26, 7, "us"]);
  const done = await of(SupportCase, { status: "resolved", openedOn: "2026-06-01", closedOn: "2026-06-04" }).age({ asOf: "2026-06-27" });
  assert.deepEqual([done.daysOpen, done.waitingOn], [3, "nobody"]);
});
