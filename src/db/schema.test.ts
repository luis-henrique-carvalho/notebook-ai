import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { posts, users } from "@/db/schema";
import { createTestDb } from "@/test-utils/postgres-db";

describe("database schema (Postgres test)", () => {
  let ctx: ReturnType<typeof createTestDb> | undefined;
  const createdUserIds: number[] = [];

  beforeAll(() => {
    ctx = createTestDb();
  });

  afterAll(async () => {
    if (!ctx) return;
    for (const userId of createdUserIds) {
      await ctx.db.delete(posts).where(eq(posts.authorId, userId));
      await ctx.db.delete(users).where(eq(users.id, userId));
    }
    await ctx.cleanup();
  });

  it("persists a user and a related post", async () => {
    if (!ctx) throw new Error("Test DB not initialized");
    const email = `ada-${randomUUID()}@example.com`;
    const [user] = await ctx.db
      .insert(users)
      .values({ name: "Ada", email })
      .returning();
    createdUserIds.push(user.id);

    const [post] = await ctx.db
      .insert(posts)
      .values({ title: "Hello", content: "World", authorId: user.id })
      .returning();

    const rows = await ctx.db
      .select()
      .from(posts)
      .where(eq(posts.authorId, user.id));

    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe(post.id);
    expect(rows[0]?.title).toBe("Hello");
  });
});
