export const quotas = sqliteTable("quotas",{
  bucket:text("bucket").primaryKey(),
  hits:integer("hits").notNull(),
  until:integer("until").notNull(),
},t=>[index("quota_expiry").on(t.until)]);
export const acknowledgements = sqliteTable("acknowledgements", {
  id:text("id").primaryKey(),
  owner:text("owner").notNull(),
  version:text("version").notNull(),
  channel:text("channel").notNull(),
  accepted:integer("accepted").notNull(),
});
export const emailLogin = sqliteTable("email_login", {
  owner: text("owner").primaryKey(),
  email: text("email").notNull().unique(),
  salt: text("salt").notNull(),
  verifier: text("verifier").notNull(),
  session: text("session"),
  expires: integer("expires"),
  attempts: integer("attempts").notNull().default(0),
  deadline: integer("deadline").notNull().default(0),
});
import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const forms = sqliteTable("forms",{
  owner:text("owner").primaryKey(),
  code:text("code").notNull().unique(),
});
export const workspaces = sqliteTable("workspaces", {
  owner: text("owner").primaryKey(),
  rev: integer("rev").notNull(),
  records: text("records").notNull(),
});
export const radar = sqliteTable("radar", {
  owner: text("owner").primaryKey(),
  rev: integer("rev").notNull(),
  state: text("state").notNull(),
});
export const requests = sqliteTable(
  "requests",
  {
    id: text("id").primaryKey(),
    owner: text("owner").notNull(),
    created: integer("created").notNull(),
    name: text("name").notNull(),
    contact: text("contact").notNull(),
    topic: text("topic").notNull(),
    message: text("message").notNull(),
    source: text("source").notNull(),
    consentVersion: text("consent_version"),
    state: text("state").notNull().default("new"),
  },
  (t) => [
    index("requests_by_owner_state").on(t.owner, t.state, t.created, t.id),
  ],
);
