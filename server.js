const express = require('express');
const path = require('path');
const comodatoRoute = require('./routes/comodatoRoute');
const desalojoRouter = require('./routes/desalojoRouter');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/comodato', comodatoRoute);
// ...
app.use('/api/desalojo', desalojoRouter);

// Solo levanta el puerto cuando lo corrés local (node server.js)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
  });
}

// Exporta la app para que la use Vercel
module.exports = app;