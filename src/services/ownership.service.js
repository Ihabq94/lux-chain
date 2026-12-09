import { AppError } from "../errors/AppError.js";

export class OwnershipService {
  constructor(blockchain) {
    this.blockchain = blockchain;
  }

  getCurrentOwner(serialNumber) {
    let currentOwner = null;

    for (const block of this.blockchain.chain) {
      for (const transaction of block.data) {
        if (transaction.serialNumber === serialNumber) {
          currentOwner = transaction.toAddress;
        }
      }
    }

    return currentOwner;
  }

  getProjectedOwner(serialNumber) {
    let projectedOwner = this.getCurrentOwner(serialNumber);

    for (const transaction of this.blockchain.pendingTransactions) {
      if (transaction.serialNumber === serialNumber) {
        projectedOwner = transaction.toAddress;
      }
    }

    return projectedOwner;
  }

  registerProduct(transaction) {
    if (transaction.fromAddress !== null) {
      throw new AppError(
        "Registration must have no previous owner.",
        422
      );
    }

    const confirmedOwner = this.getCurrentOwner(
      transaction.serialNumber
    );

    const pendingProduct = this.blockchain.pendingTransactions.some(
      (pending) =>
        pending.serialNumber === transaction.serialNumber
    );

    if (confirmedOwner !== null || pendingProduct) {
      throw new AppError("Product already exists.", 422);
    }

    this.blockchain.addTransaction(transaction);
  }

  transferOwnership(transaction) {
    const currentOwner = this.getProjectedOwner(
      transaction.serialNumber
    );

    if (currentOwner === null) {
      throw new AppError("Product not found.", 404);
    }

    if (transaction.fromAddress !== currentOwner) {
      throw new AppError(
        "Sender is not the current owner.",
        422
      );
    }

    if (transaction.toAddress === currentOwner) {
      throw new AppError(
        "Cannot transfer ownership to the same owner.",
        422
      );
    }

    this.blockchain.addTransaction(transaction);
  }

  getProductHistory(serialNumber) {
    const history = [];

    for (const block of this.blockchain.chain) {
      for (const transaction of block.data) {
        if (transaction.serialNumber === serialNumber) {
          history.push({
            ...structuredClone(transaction),
            blockIndex: block.index,
            blockHash: block.hash,
          });
        }
      }
    }

    return history;
  }
}