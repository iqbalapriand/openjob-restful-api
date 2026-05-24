const app = require('./app');

const host = process.env.HOST || 'localhost';
const port = process.env.PORT || 5000;

app.listen(port, host, () => {
  console.log(`Server berjalan pada http://${host}:${port}`);
});
