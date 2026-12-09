import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { Blockchain } from "../../src/engine/blockchain.js";

describe("GET /api/chain", () => {
  let app;
  let blockchain;

  beforeEach(() => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    blockchain = new Blockchain();
    app = createApp(blockchain);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("should return HTTP status 200", async () => {
    const response = await request(app).get("/api/chain");

    expect(response.status).toBe(200);
  });

  it("should return the blockchain as JSON", async () => {
    const response = await request(app).get("/api/chain");

    expect(response.headers["content-type"]).toMatch(/json/);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].index).toBe(0);
  });

  it("should return all mined blocks", async () => {
    blockchain.addTransaction({
      serialNumber: "ROLEX-001",
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
    });

    blockchain.minePendingTransactions();

    const response = await request(app).get("/api/chain");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body[1].data[0].serialNumber).toBe(
      "ROLEX-001"
    );
  });
});