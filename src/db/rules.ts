import { borrowingRules, db } from "@/db";
import { DEFAULT_BORROWING_RULES } from "@/lib/borrowing-rules";

/**
 * Ensures all supported member_type rows exist in borrowing_rules so FK constraints
 * on members.member_type succeed even on already-seeded databases.
 */
export async function ensureDefaultBorrowingRules() {
  for (const rule of DEFAULT_BORROWING_RULES) {
    await db.insert(borrowingRules).values(rule).onConflictDoNothing();
  }
}
