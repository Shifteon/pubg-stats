import { sql } from "drizzle-orm";
import { pgPolicy } from "drizzle-orm/pg-core";

export const authenticatedPolicy = [
  pgPolicy("Authenticated can delete", { for: "delete", to: ["authenticated"], using: sql`true` }),

  pgPolicy("Enable insert for authenticated users only", { for: "insert", to: ["authenticated"], withCheck: sql`true` }),

  pgPolicy("Enable read access for all users", { for: "select", to: ["authenticated"], using: sql`true` }),

  pgPolicy("update", { for: "update", to: ["authenticated"], using: sql`true`, withCheck: sql`true` }),
];
