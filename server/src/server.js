import 'dotenv/config';
import { connectDatabase } from './config/database.js';
import { createApp } from './app.js';

const port = process.env.PORT || 5000;

async function start() {
  await connectDatabase(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/financial_management');
  const app = createApp();
  app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
}
start().catch((error) => {
  console.error('Server startup failed:', error.message);
  process.exit(1);
});
