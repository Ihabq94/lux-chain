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

  registerProduct(transaction) {
    if (transaction.fromAddress !== null) {
      throw new Error("Registration must have no previous owner.");
    }

    const confirmedOwner = this.getCurrentOwner(transaction.serialNumber);

    const pendingProduct = this.blockchain.pendingTransactions.some(
      (pending) => pending.serialNumber === transaction.serialNumber,
    );

    if (confirmedOwner !== null || pendingProduct) {
      throw new Error("Product already exists.");
    }

    this.blockchain.addTransaction(transaction);
  }
}
