import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { Block } from "../../src/engine/block.js";

describe("Block hashing", () => {
  it("should initialize a block with the correct properties", () => {
    const data = [
      {
        serialNumber: "ROLEX-001",
        fromAddress: "Manufacturer",
        toAddress: "Dealer",
      },
    ];

    const block = new Block(1, 1772188800000, data, "previous-hash");

    expect(block.index).toBe(1);
    expect(block.timestamp).toBe(1772188800000);
    expect(block.data).toEqual(data);
    expect(block.previousHash).toBe("previous-hash");
    expect(block.nonce).toBe(0);
    expect(block.hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("should calculate the correct SHA-256 hash", () => {
    const block = new Block(1, 123456789, [], "abc");

    const expectedHash = createHash("sha256")
      .update(
        '{"data":[],"index":1,"nonce":0,"previousHash":"abc","timestamp":123456789}',
      )
      .digest("hex");

    expect(block.calculateHash()).toBe(expectedHash);
    expect(block.hash).toBe(expectedHash);
  });

  it("should produce the same hash regardless of object key order", () => {
    const first = new Block(
      1,
      123456789,
      [{ owner: "Ihab", id: "001" }],
      "abc",
    );

    const second = new Block(
      1,
      123456789,
      [{ id: "001", owner: "Ihab" }],
      "abc",
    );

    expect(first.hash).toBe(second.hash);
  });

  it("should change the calculated hash when the nonce changes", () => {
    const block = new Block(1, 123456789, [], "abc");
    const originalHash = block.hash;

    block.nonce++;

    expect(block.calculateHash()).not.toBe(originalHash);
  });
});
describe("Proof-of-Work mining", () => {
  it("should mine a block with the required difficulty", () => {
    const block = new Block(1, 123456789, [], "abc");

    block.mineBlock(2);

    expect(block.hash.startsWith("00")).toBe(true);
    expect(block.hash).toBe(block.calculateHash());
  });

  it("should increment the nonce during mining", () => {
    const block = new Block(1, 123456789, [], "abc");
    const originalHash = block.hash;

    block.mineBlock(2);

    expect(block.nonce).toBeGreaterThan(0);
    expect(block.hash).not.toBe(originalHash);
  });

  it("should support different difficulty levels", () => {
    const first = new Block(1, 123456789, [], "abc");
    const second = new Block(1, 123456789, [], "abc");

    first.mineBlock(1);
    second.mineBlock(3);

    expect(first.hash.startsWith("0")).toBe(true);
    expect(second.hash.startsWith("000")).toBe(true);
  });

  it("should reject invalid mining difficulty", () => {
    const block = new Block(1, 123456789, [], "abc");

    for (const difficulty of [-1, 0, 1.5, 5, "2", NaN]) {
      expect(() => block.mineBlock(difficulty)).toThrow(RangeError);
    }
  });
});
