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
}