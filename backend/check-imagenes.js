// Revisa que todas las imágenes guardadas en la base existan en backend/public
const mysql = require('mysql2');
const fs = require('fs');
const path = require('path');

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'properhouse2',
});

const consultas = [
  'SELECT image AS ruta FROM posts',
  'SELECT image AS ruta FROM services',
  'SELECT photo AS ruta FROM barbers',
  'SELECT avatar AS ruta FROM users',
];

let pendientes = consultas.length;
let total = 0;
let faltantes = 0;

consultas.forEach((sql) => {
  connection.query(sql, (error, filas) => {
    if (error) {
      console.error('Error en la consulta:', sql, error.message);
    } else {
      filas.forEach((fila) => {
        if (!fila.ruta) return;
        total++;
        const archivo = path.join(__dirname, 'public', fila.ruta);
        if (!fs.existsSync(archivo)) {
          faltantes++;
          console.log('FALTA:', fila.ruta);
        }
      });
    }
    pendientes--;
    if (pendientes === 0) {
      console.log(`Revisadas ${total} imágenes. Faltantes: ${faltantes}`);
      connection.end();
    }
  });
});
