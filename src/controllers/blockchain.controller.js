export function createBlockchainController(blockchain) {
  function getChain(req, res) {
    return res.status(200).json(blockchain.chain);
  }

  return {
    getChain,
  };
}