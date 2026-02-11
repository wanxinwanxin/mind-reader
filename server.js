require('dotenv').config();
const app = require('./server/app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`\n🎮 Mind Reader game running on port ${PORT}`);
  console.log(`📍 URL: http://localhost:${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}\n`);
});
