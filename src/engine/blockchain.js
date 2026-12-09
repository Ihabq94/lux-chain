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
}