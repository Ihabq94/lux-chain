import { Block } from "./block.js";
import { getPowDifficulty } from "../config/env.js";

export class Blockchain {
  constructor() {
    this.chain = [this.createGenesisBlock()];
    this.pendingTransactions = [];
    this.difficulty = getPowDifficulty();
  }

  createGenesisBlock() {
    return new Block(0, 0, [], "0");
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  addTransaction(transaction) {
    this.pendingTransactions.push(
      structuredClone(transaction)
    );
  }

  minePendingTransactions() {
    if (this.pendingTransactions.length === 0) {
      throw new Error("No pending transactions to mine.");
    }

    const block = new Block(
      this.chain.length,
      Date.now(),
      structuredClone(this.pendingTransactions),
      this.getLatestBlock().hash
    );

    block.mineBlock(this.difficulty);

    this.chain.push(block);
    this.pendingTransactions = [];

    return block;
  }
}