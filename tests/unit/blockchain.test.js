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
describe("Mining pending transactions", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function createTransaction() {
    return {
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800000,
    };
  }

  it("should mine pending transactions into a new block", () => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    const blockchain = new Blockchain();
    const transaction = createTransaction();

    blockchain.addTransaction(transaction);

    const block = blockchain.minePendingTransactions();

    expect(blockchain.chain).toHaveLength(2);
    expect(block).toBeInstanceOf(Block);
    expect(block.index).toBe(1);
    expect(block.data).toEqual([transaction]);
    expect(blockchain.getLatestBlock()).toBe(block);
  });

  it("should link the new block to the previous block", () => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    const blockchain = new Blockchain();
    const previousBlock = blockchain.getLatestBlock();

    blockchain.addTransaction(createTransaction());

    const block = blockchain.minePendingTransactions();

    expect(block.previousHash).toBe(previousBlock.hash);
  });

  it("should use the configured mining difficulty", () => {
    vi.stubEnv("POW_DIFFICULTY", "2");

    const blockchain = new Blockchain();

    blockchain.addTransaction(createTransaction());

    const block = blockchain.minePendingTransactions();

    expect(block.hash.startsWith("00")).toBe(true);
    expect(block.hash).toBe(block.calculateHash());
  });

  it("should clear pending transactions after mining", () => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    const blockchain = new Blockchain();

    blockchain.addTransaction(createTransaction());
    blockchain.minePendingTransactions();

    expect(blockchain.pendingTransactions).toEqual([]);
  });

  it("should reject mining when there are no pending transactions", () => {
    const blockchain = new Blockchain();

    expect(() => blockchain.minePendingTransactions()).toThrow(
      "No pending transactions to mine.",
    );

    expect(blockchain.chain).toHaveLength(1);
  });
});
describe("Blockchain validation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function mutableBlockCopy(block) {
    return Object.assign(
      Object.create(Block.prototype),
      structuredClone(block)
    );
  }

  function createMinedBlockchain() {
    vi.stubEnv("POW_DIFFICULTY", "1");

    const blockchain = new Blockchain();

    blockchain.addTransaction({
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800000,
    });

    blockchain.minePendingTransactions();

    return blockchain;
  }

  it("should validate a chain containing only the genesis block", () => {
    const blockchain = new Blockchain();

    expect(blockchain.isChainValid()).toBe(true);
  });

  it("should validate a correctly mined blockchain", () => {
    const blockchain = createMinedBlockchain();

    expect(blockchain.isChainValid()).toBe(true);
  });

  it("should detect tampering with transaction data", () => {
    const blockchain = createMinedBlockchain();

    blockchain.chain[1] = mutableBlockCopy(blockchain.chain[1]);
    blockchain.chain[1].data[0].toAddress = "Unauthorized";

    expect(blockchain.isChainValid()).toBe(false);
  });

  it("should detect an invalid block hash", () => {
    const blockchain = createMinedBlockchain();

    blockchain.chain[1] = mutableBlockCopy(blockchain.chain[1]);
    blockchain.chain[1].hash = "invalid-hash";

    expect(blockchain.isChainValid()).toBe(false);
  });

  it("should detect a broken previous hash reference", () => {
    const blockchain = createMinedBlockchain();

    blockchain.chain[1] = mutableBlockCopy(blockchain.chain[1]);
    const block = blockchain.chain[1];

    block.previousHash = "invalid-previous-hash";
    block.hash = block.calculateHash();
    block.mineBlock(blockchain.difficulty);

    expect(blockchain.isChainValid()).toBe(false);
  });

  it("should reject a block that does not satisfy Proof-of-Work", () => {
    const blockchain = createMinedBlockchain();

    blockchain.chain[1] = mutableBlockCopy(blockchain.chain[1]);
    const block = blockchain.chain[1];

    do {
      block.nonce++;
      block.hash = block.calculateHash();
    } while (block.hash.startsWith("0"));

    expect(blockchain.isChainValid()).toBe(false);
  });

  it("should detect tampering with the genesis block", () => {
    const blockchain = new Blockchain();

    blockchain.chain[0] = mutableBlockCopy(blockchain.chain[0]);
    blockchain.chain[0].timestamp = 123456789;
    blockchain.chain[0].hash =
      blockchain.chain[0].calculateHash();

    expect(blockchain.isChainValid()).toBe(false);
  });

  it("should reject an empty blockchain", () => {
    const blockchain = new Blockchain();

    blockchain.chain = [];

    expect(blockchain.isChainValid()).toBe(false);
  });
});
   
describe("Block immutability", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function createMinedBlock() {
    vi.stubEnv("POW_DIFFICULTY", "1");

    const blockchain = new Blockchain();

    blockchain.addTransaction({
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800000,
    });

    return blockchain.minePendingTransactions();
  }

  it("should freeze the genesis block", () => {
    const blockchain = new Blockchain();

    expect(Object.isFrozen(blockchain.chain[0])).toBe(true);
    expect(Object.isFrozen(blockchain.chain[0].data)).toBe(true);
  });

  it("should freeze a mined block", () => {
    const block = createMinedBlock();

    expect(Object.isFrozen(block)).toBe(true);
  });

  it("should prevent modification of a mined block hash", () => {
    const block = createMinedBlock();
    const originalHash = block.hash;

    expect(() => {
      block.hash = "modified-hash";
    }).toThrow(TypeError);

    expect(block.hash).toBe(originalHash);
  });

  it("should prevent modification of mined transaction data", () => {
    const block = createMinedBlock();

    expect(Object.isFrozen(block.data[0])).toBe(true);

    expect(() => {
      block.data[0].toAddress = "Unauthorized";
    }).toThrow(TypeError);

    expect(block.data[0].toAddress).toBe("Dealer");
  });

  it("should prevent adding transactions to a mined block", () => {
    const block = createMinedBlock();

    expect(Object.isFrozen(block.data)).toBe(true);

    expect(() => {
      block.data.push({
        serialNumber: "FAKE-001",
      });
    }).toThrow(TypeError);

    expect(block.data).toHaveLength(1);
  });
});
describe("Additional blockchain integrity checks", () => {
  it("should reject a block with an incorrect index", () => {
    const blockchain = new Blockchain();

    blockchain.addTransaction({
      serialNumber: "ROLEX-001",
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
    });

    blockchain.minePendingTransactions();

    const originalBlock = blockchain.chain[1];

    const tamperedBlock = Object.assign(
      Object.create(Object.getPrototypeOf(originalBlock)),
      originalBlock,
      {
        index: 99,
      }
    );

    blockchain.chain[1] = tamperedBlock;

    expect(blockchain.isChainValid()).toBe(false);
  });
});