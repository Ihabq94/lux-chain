import { describe, it, expect, afterEach, vi } from "vitest";
import { Blockchain } from "../../src/engine/blockchain.js";
import { Block } from "../../src/engine/block.js";

describe("Blockchain initialization", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("should initialize with exactly one genesis block", () => {
    const blockchain = new Blockchain();

    expect(blockchain.chain).toHaveLength(1);
    expect(blockchain.chain[0]).toBeInstanceOf(Block);
    expect(blockchain.chain[0].index).toBe(0);
    expect(blockchain.chain[0].previousHash).toBe("0");
    expect(blockchain.chain[0].data).toEqual([]);
  });

  it("should create a deterministic genesis block", () => {
    const first = new Blockchain();
    const second = new Blockchain();

    expect(first.chain[0].timestamp).toBe(second.chain[0].timestamp);

    expect(first.chain[0].hash).toBe(second.chain[0].hash);
  });

  it("should initialize an empty pending transaction pool", () => {
    const blockchain = new Blockchain();

    expect(blockchain.pendingTransactions).toEqual([]);
  });

  it("should return the latest block in the chain", () => {
    const blockchain = new Blockchain();

    expect(blockchain.getLatestBlock()).toBe(blockchain.chain[0]);
  });

  it("should configure difficulty from the environment", () => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    const blockchain = new Blockchain();

    expect(blockchain.difficulty).toBe(1);
  });
});
describe("Pending transactions", () => {
  it("should add a transaction to the pending pool", () => {
    const blockchain = new Blockchain();

    const transaction = {
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800000,
    };

    blockchain.addTransaction(transaction);

    expect(blockchain.pendingTransactions).toHaveLength(1);
    expect(blockchain.pendingTransactions[0]).toEqual(transaction);
  });

  it("should preserve the order of pending transactions", () => {
    const blockchain = new Blockchain();

    const first = {
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800000,
    };

    const second = {
      serialNumber: "ROLEX-002",
      fromAddress: "Manufacturer",
      toAddress: "Customer",
      timestamp: 1772188800001,
    };

    blockchain.addTransaction(first);
    blockchain.addTransaction(second);

    expect(blockchain.pendingTransactions).toEqual([first, second]);
  });

  it("should not add pending transactions directly to the chain", () => {
    const blockchain = new Blockchain();

    blockchain.addTransaction({
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800000,
    });

    expect(blockchain.chain).toHaveLength(1);
    expect(blockchain.getLatestBlock().data).toEqual([]);
    expect(blockchain.pendingTransactions).toHaveLength(1);
  });

  it("should protect pending transactions from external mutation", () => {
    const blockchain = new Blockchain();

    const transaction = {
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800000,
    };

    blockchain.addTransaction(transaction);

    transaction.toAddress = "Unauthorized";

    expect(blockchain.pendingTransactions[0].toAddress).toBe("Dealer");
  });
});
