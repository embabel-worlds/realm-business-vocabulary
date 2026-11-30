# Methods on the vocabulary's types

The vocabulary has no producers, so its methods read nothing: they compute from the fields of the
object they are called on. That is exactly what the vocabulary's contract makes safe — every
product's child type means the same thing by `amount`, `amountPaid`, `probability`, `openedOn` and
the rest — so one method on the parent answers on every product's record that inherits it, and a
product realm overrides it only when its source knows better.

## Why these methods

Each is a figure the type descriptions tell a reader to work out, and that is easy to get wrong in
a query:

- `BillingInvoice.owed()` — amount minus amountPaid, whether it is unpaid, and how many days past
  due it is. "What is still owed" is the question; the subtraction and the date arithmetic are the
  trap.
- `Opportunity.weighted()` — amount times probability, the weighted figure the description says is
  never stored, in the deal's currency.
- `SupportCase.age()` — days open (to closedOn when resolved), days since anything happened, and who
  the case is waiting on (open: us; pending: the customer).

Dates are business days (YYYY-MM-DD); "today" is the UTC day unless `asOf` gives another.
CustomerAccount has no method: what an account is worth knowing lives in the systems behind it,
and a method here cannot read them.
