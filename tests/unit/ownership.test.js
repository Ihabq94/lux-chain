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
