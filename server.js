require('dotenv').config();
console.log('SUPABASE_URL:', Boolean(process.env.SUPABASE_URL));
console.log('SUPABASE_SERVICE_KEY:', Boolean(process.env.SUPABASE_SERVICE_KEY));
console.log('SUPABASE_SECRET_KEY:', Boolean(process.env.SUPABASE_SECRET_KEY));
const express = require('express');
const path = require('path');
const comodatoRoute = require('./routes/comodatoRoute');
const desalojoRoute = require('./routes/desalojoRoute');


const contactoRoute = require('./routes/contactoRoute');
const contratosRoute = require('./routes/contratosRoute');


const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/comodato', comodatoRoute);
// ...
app.use('/api/desalojo', desalojoRoute);

app.use('/api/contacto', contactoRoute);
app.use('/api/contratos', contratosRoute);

// Solo levanta el puerto cuando lo corrés local (node server.js)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
  });
}

// Exporta la app para que la use Vercel
module.exports = app;