import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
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
    state: text("state").notNull().default("new"),
  },
  (t) => [
    index("requests_by_owner_state").on(t.owner, t.state, t.created, t.id),
  ],
);
