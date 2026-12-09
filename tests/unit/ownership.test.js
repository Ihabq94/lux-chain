import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { Blockchain } from "../../src/engine/blockchain.js";
import { OwnershipService } from "../../src/services/ownership.service.js";

describe("Product ownership state", () => {
  let blockchain;
  let ownershipService;

  beforeEach(() => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    blockchain = new Blockchain();
    ownershipService = new OwnershipService(blockchain);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function registerProduct() {
    blockchain.addTransaction({
      serialNumber: "ROLEX-001",
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
    });
  }

  it("should return null for an unknown product", () => {
    expect(ownershipService.getCurrentOwner("UNKNOWN-001")).toBeNull();
  });

  it("should find the owner of a registered product", () => {
    registerProduct();
    blockchain.minePendingTransactions();

    expect(ownershipService.getCurrentOwner("ROLEX-001")).toBe("Manufacturer");
  });

  it("should find the latest owner after a transfer", () => {
    registerProduct();
    blockchain.minePendingTransactions();

    blockchain.addTransaction({
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800001,
    });

    blockchain.minePendingTransactions();

    expect(ownershipService.getCurrentOwner("ROLEX-001")).toBe("Dealer");
  });

  it("should track different products independently", () => {
    registerProduct();

    blockchain.addTransaction({
      serialNumber: "ROLEX-002",
      fromAddress: null,
      toAddress: "Ihab",
      timestamp: 1772188800001,
    });

    blockchain.minePendingTransactions();

    expect(ownershipService.getCurrentOwner("ROLEX-001")).toBe("Manufacturer");

    expect(ownershipService.getCurrentOwner("ROLEX-002")).toBe("Ihab");
  });

  it("should not treat pending transfers as confirmed ownership", () => {
    registerProduct();
    blockchain.minePendingTransactions();

    blockchain.addTransaction({
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800001,
    });

    expect(ownershipService.getCurrentOwner("ROLEX-001")).toBe("Manufacturer");
  });
});
describe("Product registration", () => {
  let blockchain;
  let ownershipService;

  beforeEach(() => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    blockchain = new Blockchain();
    ownershipService = new OwnershipService(blockchain);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function createRegistration(serialNumber = "ROLEX-001") {
    return {
      serialNumber,
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
    };
  }

  it("should register a new product", () => {
    const transaction = createRegistration();

    ownershipService.registerProduct(transaction);

    expect(blockchain.pendingTransactions).toHaveLength(1);
    expect(blockchain.pendingTransactions[0]).toEqual(transaction);
  });

  it("should reject registration of an already confirmed product", () => {
    ownershipService.registerProduct(createRegistration());

    blockchain.minePendingTransactions();

    expect(() => {
      ownershipService.registerProduct(createRegistration());
    }).toThrow("Product already exists.");

    expect(blockchain.pendingTransactions).toHaveLength(0);
  });

  it("should reject duplicate pending registrations", () => {
    ownershipService.registerProduct(createRegistration());

    expect(() => {
      ownershipService.registerProduct(createRegistration());
    }).toThrow("Product already exists.");

    expect(blockchain.pendingTransactions).toHaveLength(1);
  });

  it("should allow registration of different products", () => {
    ownershipService.registerProduct(createRegistration("ROLEX-001"));

    ownershipService.registerProduct(createRegistration("ROLEX-002"));

    expect(blockchain.pendingTransactions).toHaveLength(2);
  });

  it("should reject registration with a previous owner", () => {
    const transaction = {
      ...createRegistration(),
      fromAddress: "Dealer",
    };

    expect(() => {
      ownershipService.registerProduct(transaction);
    }).toThrow("Registration must have no previous owner.");

    expect(blockchain.pendingTransactions).toHaveLength(0);
  });
});
describe("Ownership transfer validation", () => {
  let blockchain;
  let ownershipService;

  beforeEach(() => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    blockchain = new Blockchain();
    ownershipService = new OwnershipService(blockchain);

    ownershipService.registerProduct({
      serialNumber: "ROLEX-001",
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
    });

    blockchain.minePendingTransactions();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function createTransfer(overrides = {}) {
    return {
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800001,
      ...overrides,
    };
  }

  it("should allow a transfer from the current owner", () => {
    const transaction = createTransfer();

    ownershipService.transferOwnership(transaction);

    expect(blockchain.pendingTransactions).toHaveLength(1);
    expect(blockchain.pendingTransactions[0]).toEqual(transaction);
  });

  it("should reject a transfer from a non-owner", () => {
    const transaction = createTransfer({
      fromAddress: "Unauthorized",
    });

    expect(() => {
      ownershipService.transferOwnership(transaction);
    }).toThrow("Sender is not the current owner.");

    expect(blockchain.pendingTransactions).toHaveLength(0);
  });

  it("should reject a transfer of an unknown product", () => {
    const transaction = createTransfer({
      serialNumber: "UNKNOWN-001",
    });

    expect(() => {
      ownershipService.transferOwnership(transaction);
    }).toThrow("Product not found.");

    expect(blockchain.pendingTransactions).toHaveLength(0);
  });

  it("should reject a transfer to the same owner", () => {
    const transaction = createTransfer({
      toAddress: "Manufacturer",
    });

    expect(() => {
      ownershipService.transferOwnership(transaction);
    }).toThrow("Cannot transfer ownership to the same owner.");

    expect(blockchain.pendingTransactions).toHaveLength(0);
  });

  it("should update confirmed ownership after mining", () => {
    ownershipService.transferOwnership(createTransfer());

    blockchain.minePendingTransactions();

    expect(ownershipService.getCurrentOwner("ROLEX-001")).toBe("Dealer");
  });

  it("should reject a transfer from the previous owner", () => {
    ownershipService.transferOwnership(createTransfer());

    blockchain.minePendingTransactions();

    expect(() => {
      ownershipService.transferOwnership(createTransfer({ toAddress: "Ihab" }));
    }).toThrow("Sender is not the current owner.");

    expect(blockchain.pendingTransactions).toHaveLength(0);
  });
});
describe("Pending ownership and double transfer prevention", () => {
  let blockchain;
  let ownershipService;

  beforeEach(() => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    blockchain = new Blockchain();
    ownershipService = new OwnershipService(blockchain);

    ownershipService.registerProduct({
      serialNumber: "ROLEX-001",
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
    });

    blockchain.minePendingTransactions();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function createTransfer(overrides = {}) {
    return {
      serialNumber: "ROLEX-001",
      fromAddress: "Manufacturer",
      toAddress: "Dealer",
      timestamp: 1772188800001,
      ...overrides,
    };
  }

  it("should return the projected owner after a pending transfer", () => {
    ownershipService.transferOwnership(createTransfer());

    expect(ownershipService.getProjectedOwner("ROLEX-001")).toBe("Dealer");
  });

  it("should reject double transfers before mining", () => {
    ownershipService.transferOwnership(createTransfer());

    expect(() => {
      ownershipService.transferOwnership(createTransfer({ toAddress: "Ihab" }));
    }).toThrow("Sender is not the current owner.");

    expect(blockchain.pendingTransactions).toHaveLength(1);
  });

  it("should allow sequential valid pending transfers", () => {
    ownershipService.transferOwnership(createTransfer());

    ownershipService.transferOwnership(
      createTransfer({
        fromAddress: "Dealer",
        toAddress: "Ihab",
        timestamp: 1772188800002,
      }),
    );

    expect(blockchain.pendingTransactions).toHaveLength(2);

    expect(ownershipService.getProjectedOwner("ROLEX-001")).toBe("Ihab");
  });

  it("should keep confirmed and projected ownership separate", () => {
    ownershipService.transferOwnership(createTransfer());

    expect(ownershipService.getCurrentOwner("ROLEX-001")).toBe("Manufacturer");

    expect(ownershipService.getProjectedOwner("ROLEX-001")).toBe("Dealer");
  });

  it("should recognize ownership from a pending registration", () => {
    ownershipService.registerProduct({
      serialNumber: "ROLEX-002",
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800002,
    });

    expect(ownershipService.getCurrentOwner("ROLEX-002")).toBeNull();

    expect(ownershipService.getProjectedOwner("ROLEX-002")).toBe(
      "Manufacturer",
    );
  });

  it("should confirm sequential ownership transfers after mining", () => {
    ownershipService.transferOwnership(createTransfer());

    ownershipService.transferOwnership(
      createTransfer({
        fromAddress: "Dealer",
        toAddress: "Ihab",
        timestamp: 1772188800002,
      }),
    );

    blockchain.minePendingTransactions();

    expect(ownershipService.getCurrentOwner("ROLEX-001")).toBe("Ihab");

    expect(blockchain.pendingTransactions).toHaveLength(0);
    expect(blockchain.isChainValid()).toBe(true);
  });
});
describe("Product ownership history", () => {
  let blockchain;
  let ownershipService;

  beforeEach(() => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    blockchain = new Blockchain();
    ownershipService = new OwnershipService(blockchain);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function registerProduct(serialNumber = "ROLEX-001") {
    ownershipService.registerProduct({
      serialNumber,
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
    });
  }

  function transferProduct(fromAddress, toAddress) {
    ownershipService.transferOwnership({
      serialNumber: "ROLEX-001",
      fromAddress,
      toAddress,
      timestamp: 1772188800001,
    });
  }

  it("should return an empty history for an unknown product", () => {
    expect(ownershipService.getProductHistory("UNKNOWN-001")).toEqual([]);
  });

  it("should return the registration history of a product", () => {
    registerProduct();

    const block = blockchain.minePendingTransactions();

    const history = ownershipService.getProductHistory("ROLEX-001");

    expect(history).toHaveLength(1);

    expect(history[0]).toEqual({
      serialNumber: "ROLEX-001",
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
      blockIndex: 1,
      blockHash: block.hash,
    });
  });

  it("should return the complete ownership history in order", () => {
    registerProduct();
    blockchain.minePendingTransactions();

    transferProduct("Manufacturer", "Dealer");
    blockchain.minePendingTransactions();

    transferProduct("Dealer", "Ihab");
    blockchain.minePendingTransactions();

    const history = ownershipService.getProductHistory("ROLEX-001");

    expect(history).toHaveLength(3);

    expect(history.map((entry) => entry.toAddress)).toEqual([
      "Manufacturer",
      "Dealer",
      "Ihab",
    ]);

    expect(history.map((entry) => entry.blockIndex)).toEqual([1, 2, 3]);
  });

  it("should exclude transactions belonging to other products", () => {
    registerProduct("ROLEX-001");
    registerProduct("ROLEX-002");

    blockchain.minePendingTransactions();

    const history = ownershipService.getProductHistory("ROLEX-001");

    expect(history).toHaveLength(1);
    expect(history[0].serialNumber).toBe("ROLEX-001");
  });

  it("should exclude pending transactions from confirmed history", () => {
    registerProduct();
    blockchain.minePendingTransactions();

    transferProduct("Manufacturer", "Dealer");

    const history = ownershipService.getProductHistory("ROLEX-001");

    expect(history).toHaveLength(1);
    expect(history[0].toAddress).toBe("Manufacturer");
  });

  it("should protect stored history from external modification", () => {
    registerProduct();
    blockchain.minePendingTransactions();

    const history = ownershipService.getProductHistory("ROLEX-001");

    history[0].toAddress = "Unauthorized";

    expect(ownershipService.getCurrentOwner("ROLEX-001")).toBe("Manufacturer");

    expect(blockchain.isChainValid()).toBe(true);
  });
});
describe("Additional ownership service coverage", () => {
  it("should ignore pending transactions for unrelated products", () => {
    const blockchain = new Blockchain();
    const ownershipService = new OwnershipService(blockchain);

    ownershipService.registerProduct({
      serialNumber: "ROLEX-001",
      fromAddress: null,
      toAddress: "Manufacturer",
      timestamp: 1772188800000,
    });

    blockchain.minePendingTransactions();

    ownershipService.registerProduct({
      serialNumber: "OMEGA-002",
      fromAddress: null,
      toAddress: "Dealer",
      timestamp: 1772188800001,
    });

    expect(
      ownershipService.getProjectedOwner("ROLEX-001")
    ).toBe("Manufacturer");

    expect(
      ownershipService.getProjectedOwner("OMEGA-002")
    ).toBe("Dealer");

    expect(
      ownershipService.getProjectedOwner("UNKNOWN-003")
    ).toBeNull();
  });
});