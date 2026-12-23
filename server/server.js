require('dotenv').config();

const app = require('./app');

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`WebSec Academy running at http://localhost:${PORT}`);
});
