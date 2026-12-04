import request from "supertest";
import jwt from "jsonwebtoken";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { app } from "../index.js";
import { db } from "../db.js";
import { processFood } from "./processFood.js";

vi.mock("../db.js", () => ({ db: { query: vi.fn() } }));
vi.mock("./processFood.js");

process.env.JWT_SECRET = "test-secret";
const token = jwt.sign({ userId: 1 }, "test-secret");

function mockDay(finishedAt: string | null) {
  vi.mocked(db.query).mockImplementation((async (sql: string) => {
    if (sql.includes("FROM day_sessions")) {
      return { rows: [{ id: 10, finished_at: finishedAt }] };
    }
    if (sql.includes("FROM meal_sessions")) {
      return { rows: [{ id: 20 }] };
    }
    return { rows: [] };
  }) as any);
}

function addFood(amount: unknown) {
  return request(app)
    .post("/api/days/10/foods")
    .set("Authorization", `Bearer ${token}`)
    .send({ foodName: "apple", amount, unit: "g", mealSessionId: 20 });
}

describe("POST /api/days/:daySessionId/foods", () => {
  beforeEach(() => {
    vi.mocked(db.query).mockReset();
    vi.mocked(processFood).mockReset();
  });

  it("rejects a negative amount", async () => {
    mockDay(null);
    const response = await addFood(-5);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Please enter an amount greater than 0.");
    expect(processFood).not.toHaveBeenCalled();
  });

  it("rejects a zero amount", async () => {
    mockDay(null);
    const response = await addFood(0);

    expect(response.status).toBe(400);
    expect(processFood).not.toHaveBeenCalled();
  });

  it("rejects adding food to a finished day", async () => {
    mockDay("2026-12-03T10:00:00Z");
    const response = await addFood(100);

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("This day is already finished");
    expect(processFood).not.toHaveBeenCalled();
  });
});

describe("POST /api/days/:daySessionId/meal-sessions", () => {
  beforeEach(() => {
    vi.mocked(db.query).mockReset();
  });

  it("rejects creating a meal on a finished day", async () => {
    mockDay("2026-12-03T10:00:00Z");
    const response = await request(app)
      .post("/api/days/10/meal-sessions")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("This day is already finished");
  });
});
