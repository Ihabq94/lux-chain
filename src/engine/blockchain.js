import { Block } from "./block.js";
import { getPowDifficulty } from "../config/env.js";
import { deepFreeze } from "../utils/deepFreeze.js";
import { AppError } from "../errors/AppError.js";

export class Blockchain {
  constructor() {
    this.chain = [this.createGenesisBlock()];
    this.pendingTransactions = [];
    this.difficulty = getPowDifficulty();
  }

  createGenesisBlock() {
    return deepFreeze(new Block(0, 0, [], "0"));
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  addTransaction(transaction) {
    this.pendingTransactions.push(structuredClone(transaction));
  }

  minePendingTransactions() {
    if (this.pendingTransactions.length === 0) {
      throw new AppError("No pending transactions to mine.", 422);
    }

    const block = new Block(
      this.chain.length,
      Date.now(),
      structuredClone(this.pendingTransactions),
      this.getLatestBlock().hash,
    );

    block.mineBlock(this.difficulty);

    deepFreeze(block);

    this.chain.push(block);
    this.pendingTransactions = [];

    return block;
  }

  isChainValid() {
    if (this.chain.length === 0) {
      return false;
    }

    const genesis = this.chain[0];
    const expectedGenesis = this.createGenesisBlock();

    if (
      genesis.hash !== expectedGenesis.hash ||
      genesis.hash !== genesis.calculateHash()
    ) {
      return false;
    }

    const target = "0".repeat(this.difficulty);

    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      if (currentBlock.index !== i) {
        return false;
      }

      if (currentBlock.hash !== currentBlock.calculateHash()) {
        return false;
      }

      if (currentBlock.previousHash !== previousBlock.hash) {
        return false;
      }

      if (!currentBlock.hash.startsWith(target)) {
        return false;
      }
    }

    return true;
  }
}
