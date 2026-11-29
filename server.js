const express = require('express');
const path = require('path');
const comodatoRoute = require('./routers/comodatoRoute');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares para leer JSON (desde fetch) y formularios
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Carpeta con tu HTML, CSS, JS e imágenes
app.use(express.static(path.join(__dirname, 'public')));

// Rutas de la API agrupadas por entidad
app.use('/api/comodato', comodatoRoute);

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});