import "dotenv/config";

import { Blockchain } from "./engine/blockchain.js";
import { createApp } from "./app.js";

const PORT = Number(process.env.PORT ?? 3000);

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const blockchain = new Blockchain();
const app = createApp(blockchain);

app.listen(PORT, () => {
  console.log("LuxChain API is running.");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Proof-of-Work difficulty: ${blockchain.difficulty}`);
});