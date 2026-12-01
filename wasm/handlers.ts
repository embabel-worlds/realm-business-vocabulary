/*
 * The vocabulary's types, with the judgements the business makes about them.
 *
 * These methods read nothing. The vocabulary has no producers, and it does not need them: every
 * product's child type means the same thing by these fields (that is the contract in
 * types/vocabulary.yml), so a judgement worked out from the fields is the same judgement whichever
 * product the record came from. Each method applies a rule the vocabulary states, quoted in its
 * doc comment; where the vocabulary states none, it returns the facts and no verdict. A child type
 * that inherits a method can shadow it with one that knows its source better.
 */
import { Entity } from "@embabel/realm-types";
import { amountOf, asOfDay, cents, dayOf, daysBetween } from "./days.ts";

/** An amount of one currency, major units. Two Money values of different currencies never add. */
interface Money {
  amount: number;
  currency: string | null;
}

const text = (v: unknown): string | null => (v === null || v === undefined || String(v).trim() === "" ? null : String(v).trim());
const money = (amount: number | null, currency: unknown): Money | null => (amount === null ? null : { amount: cents(amount), currency: text(currency) });

/** A bill sent to a billing customer, in whichever billing product holds it. */
export class BillingInvoice extends Entity {
  declare number: string;
  declare amount: number;
  declare amountPaid: number;
  declare currency: string;
  declare paymentStatus: string;
  declare dueOn: string;

  /**
   * What is still owed on this invoice and whether it is overdue, by the vocabulary's rules:
   * "amount - amountPaid is what is still owed", unpaid is paymentStatus other than succeeded, and
   * "overdue is the due date passed with the invoice unpaid". outstanding is money in the
   * invoice's currency; daysOverdue counts from dueOn to asOf (YYYY-MM-DD, today's UTC day when
   * left out), 0 when not overdue.
   */
  async outstanding(args?: { asOf?: string }) {
    const asOf = asOfDay(args?.asOf);
    const amount = amountOf(this.amount);
    const unpaid = text(this.paymentStatus)?.toLowerCase() !== "succeeded";
    const dueOn = dayOf(this.dueOn);
    const late = unpaid && dueOn !== null ? daysBetween(dueOn, asOf) : 0;
    return {
      number: text(this.number),
      outstanding: money(amount === null ? null : amount - (amountOf(this.amountPaid) ?? 0), this.currency),
      unpaid,
      overdue: late > 0,
      daysOverdue: Math.max(0, late),
      dueOn,
      asOf,
    };
  }
}

/** A deal with a company, in whichever CRM holds it. */
export class Opportunity extends Entity {
  declare title: string;
  declare status: string;
  declare amount: number;
  declare currency: string;
  declare probability: number;
  declare closeOn: string;

  /**
   * This deal's weighted value, by the vocabulary's rule "amount x probability is the weighted
   * pipeline" (probability a 0 to 1 fraction), as money in the deal's currency, beside its
   * unweighted value. weighted is null when the CRM holds no amount or no probability.
   */
  async weighted() {
    const amount = amountOf(this.amount);
    const probability = amountOf(this.probability);
    return {
      title: text(this.title),
      status: text(this.status),
      value: money(amount, this.currency),
      probability,
      weighted: money(amount === null || probability === null ? null : amount * probability, this.currency),
    };
  }

  /**
   * Whether this deal has slipped past its own expected close date. closeOn is "the expected
   * close date while the deal is open", so an open deal whose closeOn is before asOf (YYYY-MM-DD,
   * today's UTC day when left out) is slipping, by daysPastExpectedClose. A won or lost deal never
   * slips; an open deal with no closeOn is not called slipping and says so in reasons.
   */
  async isSlipping(args?: { asOf?: string }) {
    const asOf = asOfDay(args?.asOf);
    const status = text(this.status)?.toLowerCase() ?? null;
    const closeOn = dayOf(this.closeOn);
    const past = status === "open" && closeOn !== null ? daysBetween(closeOn, asOf) : 0;
    const reasons: string[] = [];
    if (status !== "open") reasons.push(`the deal is ${status ?? "of unknown status"}, not open, so it cannot slip`);
    else if (closeOn === null) reasons.push("the deal is open with no expected close date");
    else if (past > 0) reasons.push(`the deal is still open ${past} day${past === 1 ? "" : "s"} after its expected close date, ${closeOn}`);
    else reasons.push(`the deal is open and expected to close on ${closeOn}`);
    return { title: text(this.title), slipping: past > 0, expectedCloseOn: closeOn, daysPastExpectedClose: Math.max(0, past), reasons, asOf };
  }
}

/** A case a customer brought to support, in whichever helpdesk holds it. */
export class SupportCase extends Entity {
  declare subject: string;
  declare status: string;
  declare priority: string;
  declare openedOn: string;
  declare updatedOn: string;
  declare closedOn: string;

  /**
   * Whether this case is escalated, by the vocabulary's rule: "urgent-or-high is the usual
   * escalation count", on a case that is open (waiting on us). A pending case waits on the
   * customer and a resolved one on nobody, so neither is escalated whatever its priority.
   */
  async isEscalated() {
    const status = text(this.status)?.toLowerCase() ?? null;
    const priority = text(this.priority)?.toLowerCase() ?? null;
    const urgentOrHigh = priority === "urgent" || priority === "high";
    return {
      subject: text(this.subject),
      escalated: status === "open" && urgentOrHigh,
      status,
      priority,
      reason: status !== "open" ? `the case is ${status ?? "of unknown status"}, not open`
        : urgentOrHigh ? `an open case at ${priority} priority` : `an open case at ${priority ?? "no"} priority`,
    };
  }

  /**
   * How long this case has run: daysOpen from openedOn to closedOn once resolved, else to asOf;
   * daysSinceUpdate from updatedOn to asOf; and waitingOn, by the vocabulary's words: us for an
   * open case, the customer for a pending one, nobody once resolved. asOf (YYYY-MM-DD) is today's
   * UTC day when left out. No response-time expectation is declared, so no breach is judged.
   */
  async age(args?: { asOf?: string }) {
    const asOf = asOfDay(args?.asOf);
    const status = text(this.status)?.toLowerCase() ?? null;
    const openedOn = dayOf(this.openedOn);
    const closedOn = dayOf(this.closedOn);
    const updatedOn = dayOf(this.updatedOn);
    const end = status === "resolved" && closedOn ? closedOn : asOf;
    return {
      subject: text(this.subject),
      status,
      waitingOn: status === "open" ? "us" : status === "pending" ? "customer" : status === "resolved" ? "nobody" : null,
      openedOn,
      closedOn,
      daysOpen: openedOn ? daysBetween(openedOn, end) : null,
      daysSinceUpdate: updatedOn ? daysBetween(updatedOn, asOf) : null,
      asOf,
    };
  }
}
