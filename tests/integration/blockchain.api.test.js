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
    expect(response.body[1].data[0].serialNumber).toBe("ROLEX-001");
  });
});
describe("POST /api/transactions", () => {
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

  function createRegistration() {
    return {
      serialNumber: "ROLEX-001",
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
    };
  }

  it("should register a new product through the API", async () => {
    const transaction = createRegistration();

    const response = await request(app)
      .post("/api/transactions")
      .send(transaction);

    expect(response.status).toBe(201);
    expect(response.body).toEqual(transaction);
    expect(blockchain.pendingTransactions).toHaveLength(1);
  });

  it("should add the registration to the pending pool", async () => {
    const transaction = createRegistration();

    await request(app).post("/api/transactions").send(transaction);

    expect(blockchain.pendingTransactions[0]).toEqual(transaction);

    expect(blockchain.chain).toHaveLength(1);
  });

  it("should accept a valid ownership transfer", async () => {
    await request(app).post("/api/transactions").send(createRegistration());

    blockchain.minePendingTransactions();

    const transaction = {
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800001,
    };

    const response = await request(app)
      .post("/api/transactions")
      .send(transaction);

    expect(response.status).toBe(201);
    expect(response.body).toEqual(transaction);

    expect(blockchain.pendingTransactions).toHaveLength(1);
    expect(blockchain.pendingTransactions[0]).toEqual(transaction);
  });

  it("should accept sequential valid pending transactions", async () => {
    const registration = await request(app)
      .post("/api/transactions")
      .send(createRegistration());

    const transfer = await request(app).post("/api/transactions").send({
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800001,
    });

    expect(registration.status).toBe(201);
    expect(transfer.status).toBe(201);

    expect(blockchain.pendingTransactions).toHaveLength(2);
    expect(blockchain.chain).toHaveLength(1);
  });
});
describe("POST /api/mine", () => {
  let app;
  let blockchain;

  beforeEach(async () => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    blockchain = new Blockchain();
    app = createApp(blockchain);

    await request(app)
      .post("/api/transactions")
      .send({
        serialNumber: "ROLEX-001",
        fromAddress: null,
        toAddress: "Manufacturer",
        timestamp: 1772188800000,
      })
      .expect(201);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("should mine pending transactions through the API", async () => {
    const response = await request(app).post("/api/mine");

    expect(response.status).toBe(201);
    expect(blockchain.chain).toHaveLength(2);
    expect(response.body.index).toBe(1);
  });

  it("should return the mined block with its transactions", async () => {
    const response = await request(app).post("/api/mine");

    expect(response.status).toBe(201);

    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].serialNumber).toBe("ROLEX-001");

    expect(response.body.data[0].toAddress).toBe("Manufacturer");
  });

  it("should produce a valid Proof-of-Work hash", async () => {
    const response = await request(app).post("/api/mine");

    expect(response.status).toBe(201);
    expect(response.body.hash).toMatch(/^0[a-f0-9]{63}$/);
    expect(blockchain.isChainValid()).toBe(true);
  });

  it("should link the mined block to the previous block", async () => {
    const previousHash = blockchain.getLatestBlock().hash;

    const response = await request(app).post("/api/mine");

    expect(response.status).toBe(201);
    expect(response.body.previousHash).toBe(previousHash);
  });

  it("should clear the pending transaction pool after mining", async () => {
    const response = await request(app).post("/api/mine");

    expect(response.status).toBe(201);
    expect(blockchain.pendingTransactions).toHaveLength(0);
  });

  it("should expose the mined block through the chain endpoint", async () => {
    const mined = await request(app).post("/api/mine");

    expect(mined.status).toBe(201);

    const response = await request(app).get("/api/chain");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body[1]).toEqual(mined.body);
  });
});
describe("GET /api/verify/:id", () => {
  let app;
  let blockchain;

  beforeEach(async () => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    blockchain = new Blockchain();
    app = createApp(blockchain);

    await request(app)
      .post("/api/transactions")
      .send({
        serialNumber: "ROLEX-001",
        fromAddress: null,
        toAddress: "Manufacturer",
        timestamp: 1772188800000,
      })
      .expect(201);

    await request(app)
      .post("/api/mine")
      .expect(201);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  async function transferProduct(fromAddress, toAddress) {
    await request(app)
      .post("/api/transactions")
      .send({
        serialNumber: "ROLEX-001",
        fromAddress,
        toAddress,
        timestamp: 1772188800001,
      })
      .expect(201);
  }

  it("should verify a registered product", async () => {
    const response = await request(app)
      .get("/api/verify/ROLEX-001");

    expect(response.status).toBe(200);
    expect(response.body.serialNumber).toBe("ROLEX-001");
    expect(response.body.currentOwner).toBe("Manufacturer");
  });

  it("should return the complete product ownership history", async () => {
    await transferProduct("Manufacturer", "Dealer");
    await request(app).post("/api/mine").expect(201);

    await transferProduct("Dealer", "Ihab");
    await request(app).post("/api/mine").expect(201);

    const response = await request(app)
      .get("/api/verify/ROLEX-001");

    expect(response.status).toBe(200);
    expect(response.body.currentOwner).toBe("Ihab");
    expect(response.body.history).toHaveLength(3);

    expect(
      response.body.history.map((entry) => entry.toAddress)
    ).toEqual(["Manufacturer", "Dealer", "Ihab"]);
  });

  it("should include block verification information", async () => {
    const response = await request(app)
      .get("/api/verify/ROLEX-001");

    expect(response.status).toBe(200);
    expect(response.body.history[0].blockIndex).toBe(1);

    expect(response.body.history[0].blockHash).toBe(
      blockchain.chain[1].hash
    );
  });

  it("should exclude pending transfers from confirmed history", async () => {
    await transferProduct("Manufacturer", "Dealer");

    const response = await request(app)
      .get("/api/verify/ROLEX-001");

    expect(response.status).toBe(200);
    expect(response.body.currentOwner).toBe("Manufacturer");
    expect(response.body.history).toHaveLength(1);
  });

  it("should return the updated owner after mining", async () => {
    await transferProduct("Manufacturer", "Dealer");

    await request(app)
      .post("/api/mine")
      .expect(201);

    const response = await request(app)
      .get("/api/verify/ROLEX-001");

    expect(response.status).toBe(200);
    expect(response.body.currentOwner).toBe("Dealer");
    expect(response.body.history).toHaveLength(2);
  });

  it("should return JSON verification data", async () => {
    const response = await request(app)
      .get("/api/verify/ROLEX-001");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/json/);
    expect(Array.isArray(response.body.history)).toBe(true);
  });
});
describe("Transaction input validation", () => {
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

  function createTransaction(overrides = {}) {
    return {
      serialNumber: "ROLEX-001",
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
      ...overrides,
    };
  }

  it.each([
    ["missing serial number", { serialNumber: undefined }],
    ["empty serial number", { serialNumber: "" }],
    ["whitespace serial number", { serialNumber: "   " }],
    ["numeric serial number", { serialNumber: 123 }],
    ["missing sender", { fromAddress: undefined }],
    ["invalid sender", { fromAddress: 123 }],
    ["empty sender", { fromAddress: "" }],
    ["whitespace sender", { fromAddress: "   " }],
    ["missing recipient", { toAddress: undefined }],
    ["null recipient", { toAddress: null }],
    ["empty recipient", { toAddress: "" }],
    ["whitespace recipient", { toAddress: "   " }],
    ["numeric recipient", { toAddress: 123 }],
    ["missing timestamp", { timestamp: undefined }],
    ["string timestamp", { timestamp: "1772188800000" }],
    ["negative timestamp", { timestamp: -1 }],
    ["decimal timestamp", { timestamp: 1.5 }],
  ])("should reject %s", async (description, overrides) => {
    const response = await request(app)
      .post("/api/transactions")
      .send(createTransaction(overrides));

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual(expect.any(String));

    expect(blockchain.pendingTransactions).toHaveLength(0);
    expect(blockchain.chain).toHaveLength(1);
  });

  it("should reject an empty transaction body", async () => {
    const response = await request(app)
      .post("/api/transactions")
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual(expect.any(String));
    expect(blockchain.pendingTransactions).toHaveLength(0);
  });

  it("should reject an array instead of a transaction", async () => {
    const response = await request(app)
      .post("/api/transactions")
      .send([createTransaction()]);

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual(expect.any(String));
    expect(blockchain.pendingTransactions).toHaveLength(0);
  });
});
describe("Centralized error handling", () => {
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

  it("should return a JSON 404 error for unknown routes", async () => {
    const response = await request(app)
      .get("/api/unknown");

    expect(response.status).toBe(404);

    expect(response.headers["content-type"]).toMatch(/json/);

    expect(response.body).toEqual({
      error: "Route not found.",
    });
  });

  it("should return a JSON 404 error for unsupported methods", async () => {
    const response = await request(app)
      .delete("/api/chain");

    expect(response.status).toBe(404);

    expect(response.body).toEqual({
      error: "Route not found.",
    });
  });

  it("should handle malformed JSON with HTTP 400", async () => {
    const response = await request(app)
      .post("/api/transactions")
      .set("Content-Type", "application/json")
      .send('{"serialNumber":');

    expect(response.status).toBe(400);

    expect(response.headers["content-type"]).toMatch(/json/);

    expect(response.body).toEqual({
      error: "Invalid JSON payload.",
    });

    expect(blockchain.pendingTransactions).toHaveLength(0);
  });

  it("should not expose stack traces in error responses", async () => {
    const response = await request(app)
      .post("/api/transactions")
      .set("Content-Type", "application/json")
      .send('{"invalid":');

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual(expect.any(String));

    expect(response.body).not.toHaveProperty("stack");
    expect(response.body).not.toHaveProperty("stackTrace");

    expect(response.headers["content-type"]).toMatch(/json/);
  });
});
describe("Domain error handling", () => {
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

  function createRegistration(overrides = {}) {
    return {
      serialNumber: "ROLEX-001",
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
      ...overrides,
    };
  }

  function createTransfer(overrides = {}) {
    return {
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800001,
      ...overrides,
    };
  }

  async function registerAndMine() {
    await request(app)
      .post("/api/transactions")
      .send(createRegistration())
      .expect(201);

    await request(app)
      .post("/api/mine")
      .expect(201);
  }

  it("should reject duplicate confirmed registrations with HTTP 422", async () => {
    await registerAndMine();

    const response = await request(app)
      .post("/api/transactions")
      .send(createRegistration());

    expect(response.status).toBe(422);
    expect(response.body.error).toBe("Product already exists.");
    expect(blockchain.pendingTransactions).toHaveLength(0);
  });

  it("should reject duplicate pending registrations with HTTP 422", async () => {
    await request(app)
      .post("/api/transactions")
      .send(createRegistration())
      .expect(201);

    const response = await request(app)
      .post("/api/transactions")
      .send(createRegistration());

    expect(response.status).toBe(422);
    expect(response.body.error).toBe("Product already exists.");
    expect(blockchain.pendingTransactions).toHaveLength(1);
  });

  it("should reject transfers from non-owners with HTTP 422", async () => {
    await registerAndMine();

    const response = await request(app)
      .post("/api/transactions")
      .send(createTransfer({
        fromAddress: "Unauthorized",
      }));

    expect(response.status).toBe(422);

    expect(response.body.error).toBe(
      "Sender is not the current owner."
    );

    expect(blockchain.pendingTransactions).toHaveLength(0);
  });

  it("should reject double transfers with HTTP 422", async () => {
    await registerAndMine();

    await request(app)
      .post("/api/transactions")
      .send(createTransfer())
      .expect(201);

    const response = await request(app)
      .post("/api/transactions")
      .send(createTransfer({
        toAddress: "Ihab",
      }));

    expect(response.status).toBe(422);

    expect(response.body.error).toBe(
      "Sender is not the current owner."
    );

    expect(blockchain.pendingTransactions).toHaveLength(1);
  });

  it("should reject transfers to the same owner with HTTP 422", async () => {
    await registerAndMine();

    const response = await request(app)
      .post("/api/transactions")
      .send(createTransfer({
        toAddress: "Manufacturer",
      }));

    expect(response.status).toBe(422);

    expect(response.body.error).toBe(
      "Cannot transfer ownership to the same owner."
    );

    expect(blockchain.pendingTransactions).toHaveLength(0);
  });

  it("should reject transfers of unknown products with HTTP 404", async () => {
    const response = await request(app)
      .post("/api/transactions")
      .send(createTransfer());

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Product not found.");
    expect(blockchain.pendingTransactions).toHaveLength(0);
  });

  it("should return HTTP 404 when verifying an unknown product", async () => {
    const response = await request(app)
      .get("/api/verify/UNKNOWN-001");

    expect(response.status).toBe(404);

    expect(response.body).toEqual({
      error: "Product not found.",
    });
  });

  it("should reject mining an empty pending pool with HTTP 422", async () => {
    const response = await request(app)
      .post("/api/mine");

    expect(response.status).toBe(422);

    expect(response.body.error).toBe(
      "No pending transactions to mine."
    );

    expect(blockchain.chain).toHaveLength(1);
    expect(blockchain.pendingTransactions).toHaveLength(0);
  });
});
describe("Blockchain integrity verification", () => {
  let app;
  let blockchain;

  beforeEach(async () => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    blockchain = new Blockchain();
    app = createApp(blockchain);

    await request(app)
      .post("/api/transactions")
      .send({
        serialNumber: "ROLEX-001",
        fromAddress: null,
        toAddress: "Manufacturer",
        timestamp: 1772188800000,
      })
      .expect(201);

    await request(app)
      .post("/api/mine")
      .expect(201);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("should confirm blockchain integrity for a valid product", async () => {
    const response = await request(app)
      .get("/api/verify/ROLEX-001");

    expect(response.status).toBe(200);
    expect(response.body.chainValid).toBe(true);
    expect(response.body.currentOwner).toBe("Manufacturer");
  });

  it("should reject verification when blockchain integrity fails", async () => {
    vi.spyOn(blockchain, "isChainValid")
      .mockReturnValue(false);

    const response = await request(app)
      .get("/api/verify/ROLEX-001");

    expect(response.status).toBe(422);

    expect(response.body).toEqual({
      error: "Blockchain integrity verification failed.",
    });
  });

  it("should reject verification when a stored block is tampered with", async () => {
    const originalBlock = blockchain.chain[1];

    const tamperedBlock = Object.assign(
      Object.create(Object.getPrototypeOf(originalBlock)),
      originalBlock,
      {
        hash: "invalid-hash",
      }
    );

    blockchain.chain[1] = tamperedBlock;

    expect(blockchain.isChainValid()).toBe(false);

    const response = await request(app)
      .get("/api/verify/ROLEX-001");

    expect(response.status).toBe(422);

    expect(response.body.error).toBe(
      "Blockchain integrity verification failed."
    );
  });
});
describe("Internal server error handling", () => {
  let app;
  let blockchain;

  beforeEach(() => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    blockchain = new Blockchain();
    app = createApp(blockchain);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("should return HTTP 500 for an unexpected mining error", async () => {
    vi.spyOn(blockchain, "minePendingTransactions")
      .mockImplementation(() => {
        throw new Error("Unexpected internal mining failure");
      });

    const response = await request(app)
      .post("/api/mine");

    expect(response.status).toBe(500);

    expect(response.body).toEqual({
      error: "Internal server error.",
    });
  });

  it("should hide sensitive internal error details", async () => {
    vi.spyOn(blockchain, "minePendingTransactions")
      .mockImplementation(() => {
        throw new Error("Sensitive internal system details");
      });

    const response = await request(app)
      .post("/api/mine");

    expect(response.status).toBe(500);

    expect(response.text).not.toContain(
      "Sensitive internal system details"
    );

    expect(response.body).not.toHaveProperty("stack");
    expect(response.body).not.toHaveProperty("stackTrace");
  });

  it("should return JSON when an unexpected error occurs", async () => {
    vi.spyOn(blockchain, "isChainValid")
      .mockImplementation(() => {
        throw new Error("Unexpected verification failure");
      });

    const response = await request(app)
      .get("/api/verify/ROLEX-001");

    expect(response.status).toBe(500);

    expect(response.headers["content-type"]).toMatch(/json/);

    expect(response.body).toEqual({
      error: "Internal server error.",
    });
  });
});