/*
 * The business vocabulary, with methods on its types.
 *
 * Everything this realm declares is still in realm.yml and types/; this file adds only what
 * realm.yml cannot say: that the classes in wasm/handlers.ts are its types, so their methods are
 * offered on every record that is one, whichever product's realm it came from. The metadata below
 * is realm.yml's, word for word, because a realm.ts is what the host reads it from.
 */
import { defineRealm } from "@embabel/realm-types";

export default defineRealm({
  name: "business-vocabulary",
  description:
    "The words a business uses for its customers, whatever product it keeps them in. Parent types only — a customer account, a note about it, an opportunity, a support case, an invoice — with no producers, no views and no vendor. A realm over a CRM, a helpdesk or a billing system declares its own types as children of these, so a question asked about SupportCase is answered by whichever helpdesk is installed, and keeps being answered when it is replaced.",
  version: "0.1.5",
  maturity: "experimental",
  author: "Rod Johnson",
  realmLabel: "Business",
  category: "platform",
  tags: ["vocabulary", "crm", "support", "billing"],
  host: "wasm",
});
