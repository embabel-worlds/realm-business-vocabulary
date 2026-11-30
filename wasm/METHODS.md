# Methods on the vocabulary's types

The vocabulary has no producers, so its methods read nothing. They work out the business's own
judgements from the fields of the object they are called on. The vocabulary's contract makes that
safe: every product's child type means the same thing by `amount`, `amountPaid`, `probability`,
`closeOn`, `priority` and the rest. So one method on the parent answers for every product's record
that inherits it, and a product realm overrides it only when its source knows more.

## Design: behaviour, not getters

Each method answers a question the business asks of the record, in the vocabulary's own words, and
applies a rule the vocabulary already states. None of them invents a threshold. Where the vocabulary
gives facts and no rule, the method returns the facts and leaves the verdict to the caller.

- `BillingInvoice.outstanding({asOf})` gives what is still owed, as money in the invoice's currency
  (amount minus amountPaid: "amount - amountPaid is what is still owed"). It also says whether the
  invoice is **overdue**, applying the vocabulary's rule word for word: "overdue is the due date
  passed with the invoice unpaid", where unpaid means paymentStatus is not 'succeeded'. It says by
  how many days.
- `Opportunity.weighted()` gives the weighted value as money: "amount x probability is the
  weighted pipeline".
- `Opportunity.isSlipping({asOf})` asks whether an open deal has gone past its own expected close
  date. closeOn is "the expected close date while the deal is open", so an open deal with a closeOn
  before asOf has slipped. A decided deal never slips. An open deal with no closeOn is reported as
  having none, not as slipping.
- `SupportCase.isEscalated()` asks whether this is an open case at urgent or high priority. The
  vocabulary's rule is "urgent-or-high is the usual escalation count", and open means waiting on us.
- `SupportCase.age({asOf})` gives days open (counted to closedOn once the case is resolved) and days
  since anything happened. It also says who the case waits on: open means "waiting on us", pending
  means "waiting on the customer". No response-time expectation is declared, so it gives no breach
  verdict.

Value objects: `Money` is `{ amount, currency }` and is never added across currencies. Days are
YYYY-MM-DD. "Today" is the UTC day unless `asOf` gives another.

CustomerAccount gets no method. What is worth judging about an account lives in the systems behind
it, and a method here cannot read them.
