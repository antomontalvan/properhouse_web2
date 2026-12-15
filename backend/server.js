const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');   
const bcrypt = require('bcryptjs'); 
const fs = require('fs');
const path = require('path');

const app = express();
const port = 3001; // el front en React va a correr en otro puerto (normalmente 3000)

app.use(cors());
app.use(bodyParser.json({ limit: '5mb' }));

// Si el body no llegó como JSON, lo dejamos vacío (así las validaciones responden 400 en vez de romper)
app.use((req, res, next) => {
  if (!req.body) {
    req.body = {};
  }
  next();
});

const carpetaComunidad = path.join(__dirname, 'public', 'images', 'comunidad');
fs.mkdirSync(carpetaComunidad, { recursive: true }); // la crea si no existe
app.use('/images', express.static(path.join(__dirname, 'public', 'images')));

const secretKey = 'proper_house_secret_key';

// Middleware que verifica el token JWT
function verificarToken(req, res, next) {
  const authHeader = req.headers['authorization']; // formato esperado: "Bearer eyJhbGci..."
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No se proporcionó token' });
  }

  jwt.verify(token, secretKey, (err, usuarioDecodificado) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido o expirado' });
    }
    req.usuario = usuarioDecodificado; // guardamos los datos del usuario (id, email, role) para usarlos después
    next(); // seguimos a la siguiente función (la ruta en sí)
  });
}

// Middleware adicional que exige que el usuario sea admin
function verificarAdmin(req, res, next) {
  if (req.usuario.role !== 'admin') {
    return res.status(403).json({ error: 'Acceso solo para administradores' });
  }
  next();
}

// Guarda una imagen base64 en public/images/<carpeta> y devuelve la ruta pública
function guardarImagenBase64(imagen, carpeta, prefijo, callback) {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(imagen || '');
  if (!match) {
    return callback('Imagen inválida (solo jpeg, png o webp)');
  }
  const extension = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 3 * 1024 * 1024) {
    return callback('La imagen no puede superar los 3 MB');
  }

  const carpetaDisco = path.join(__dirname, 'public', 'images', carpeta);
  fs.mkdirSync(carpetaDisco, { recursive: true });
  const nombreArchivo = `${prefijo}-${Date.now()}-${Math.floor(Math.random() * 1000)}.${extension}`;

  fs.writeFile(path.join(carpetaDisco, nombreArchivo), buffer, (err) => {
    if (err) {
      return callback('No se pudo guardar la imagen');
    }
    callback(null, `/images/${carpeta}/${nombreArchivo}`);
  });
}

// Borra del disco una imagen subida por la app (nunca las imágenes semilla)
function borrarImagenSubida(rutaPublica) {
  if (!rutaPublica) return;
  const nombre = path.basename(rutaPublica);
  const carpeta = path.basename(path.dirname(rutaPublica));
  const carpetasValidas = ['comunidad', 'servicios', 'barberos'];
  if (carpetasValidas.indexOf(carpeta) === -1) return;
  if (!/^(post|servicio|barbero)-\d/.test(nombre)) return;
  fs.unlink(path.join(__dirname, 'public', 'images', carpeta, nombre), () => {});
}


// Conexión a la base de datos
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',       // el usuario por defecto de XAMPP
  password: '',        // XAMPP por defecto no tiene clave
  database: 'properhouse2', 
});

connection.connect((error) => {
  if (error) {
    console.error(`Error de conexión: ${error.stack}`);
    return;
  }
  console.log('Conexión exitosa a la base de datos!');
});

// Comprueba que la categoría exista (null = sin categoría, es válido)
function verificarCategoria(categoryId, callback) {
  if (categoryId === null) return callback(null);
  if (!Number.isInteger(categoryId) || categoryId < 1) return callback('Categoría inválida');
  connection.query('SELECT id FROM categories WHERE id = ?', [categoryId], (error, rows) => {
    if (error) return callback('Error del servidor');
    if (rows.length === 0) return callback('La categoría no existe');
    callback(null);
  });
}

// Ruta de prueba
app.get('/', (req, res) => {
  res.send('Servidor de Proper House (React) funcionando');
});

// --- LOGIN ---
app.post('/login', (req, res) => {
  const { email, password } = req.body;

  connection.query(
    'SELECT * FROM users WHERE email = ?',
    [email],
    (error, results) => {
      if (error) {
        return res.status(500).json({ error: 'Error del servidor' });
      }
      if (results.length === 0) {
        return res.status(401).json({ error: 'Credenciales incorrectas' });
      }

      const usuario = results[0];

      // Comparamos la clave ingresada contra el hash guardado en la base
      bcrypt.compare(password, usuario.password, (err, esValida) => {
        if (err || !esValida) {
          return res.status(401).json({ error: 'Credenciales incorrectas' });
        }

        const token = jwt.sign(
          { id: usuario.id, email: usuario.email, role: usuario.role },
          secretKey,
          { expiresIn: '2h' }
        );

        res.json({ token, role: usuario.role, name: usuario.name });
      });
    }
  );
});

// Ruta de prueba protegida (cualquier usuario logueado)
app.get('/perfil', verificarToken, (req, res) => {
  res.json({ mensaje: 'Acceso concedido', usuario: req.usuario });
});

// Ruta de prueba protegida solo para admin
app.get('/admin-test', verificarToken, verificarAdmin, (req, res) => {
  res.json({ mensaje: 'Sos admin, bienvenido' });
});

// --- REGISTRO ---
app.post('/register', (req, res) => {
  let { name, email, username, password } = req.body;

  // 1. Validaciones básicas
  if (!name || !email || !username || !password) {
    return res.status(400).json({ error: 'Faltan datos obligatorios' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }
  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailValido) {
    return res.status(400).json({ error: 'El email no es válido' });
  }

  // El username se guarda siempre con "@" adelante (como los que ya tenés)
  if (!username.startsWith('@')) {
    username = '@' + username;
  }

  // 2. Verificar que el email o el username no existan ya
  connection.query(
    'SELECT id FROM users WHERE email = ? OR username = ?',
    [email, username],
    (error, results) => {
      if (error) {
        return res.status(500).json({ error: 'Error del servidor' });
      }
      if (results.length > 0) {
        return res.status(409).json({ error: 'El email o el usuario ya están registrados' });
      }

      // 3. Hashear la contraseña y guardar
      bcrypt.hash(password, 10, (err, hash) => {
        if (err) {
          return res.status(500).json({ error: 'Error del servidor' });
        }

        connection.query(
          'INSERT INTO users (name, email, username, password, role) VALUES (?, ?, ?, ?, ?)',
          [name, email, username, hash, 'client'],
          (errorInsert, resultado) => {
            if (errorInsert) {
              return res.status(500).json({ error: 'No se pudo crear el usuario' });
            }
            res.status(201).json({ mensaje: 'Usuario creado', id: resultado.insertId });
          }
        );
      });
    }
  );
});

// --- COMMUNITY: listado de publicaciones (público), filtro opcional ?category=ID ---
app.get('/posts', (req, res) => {
  const condiciones = [];
  const valores = [];
  if (req.query.category) {
    condiciones.push('posts.category_id = ?');
    valores.push(Number(req.query.category));
  }
  const where = condiciones.length > 0 ? 'WHERE ' + condiciones.join(' AND ') : '';

  const sql = `
    SELECT posts.id, posts.title, posts.image, posts.description, posts.created_at,
           posts.category_id, categories.name AS categoria,
           users.id AS user_id, users.name AS autor, users.username
    FROM posts
    JOIN users ON users.id = posts.user_id
    LEFT JOIN categories ON categories.id = posts.category_id
    ${where}
    ORDER BY posts.created_at DESC
  `;
  connection.query(sql, valores, (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    res.json(rows);
  });
});

// --- COMMUNITY: mis publicaciones (requiere login). Va ANTES de /posts/:id para que "mine" no se tome como id ---
app.get('/posts/mine', verificarToken, (req, res) => {
  const sql = `
    SELECT posts.id, posts.title, posts.image, posts.description, posts.created_at,
           posts.category_id, categories.name AS categoria
    FROM posts
    LEFT JOIN categories ON categories.id = posts.category_id
    WHERE posts.user_id = ?
    ORDER BY posts.created_at DESC
  `;
  connection.query(sql, [req.usuario.id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    res.json(rows);
  });
});

// --- COMMUNITY: detalle de una publicación ---
app.get('/posts/:id', (req, res) => {
  const { id } = req.params;
  const sql = `
    SELECT posts.id, posts.title, posts.image, posts.description, posts.created_at,
           posts.category_id, categories.name AS categoria,
           users.id AS user_id, users.name AS autor, users.username
    FROM posts
    JOIN users ON users.id = posts.user_id
    LEFT JOIN categories ON categories.id = posts.category_id
    WHERE posts.id = ?
  `;
  connection.query(sql, [id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }
    res.json(rows[0]);
  });
});

// --- BUSCAR USUARIOS (para elegir con quién compartir) ---
app.get('/users/search', verificarToken, (req, res) => {
  const q = (req.query.q || '').trim();

  if (q.length < 2) {
    return res.status(400).json({ error: 'Escribí al menos 2 caracteres para buscar' });
  }

  const sql = `
    SELECT id, name, username, avatar
    FROM users
    WHERE (name LIKE ? OR username LIKE ?) AND id <> ?
    LIMIT 10
  `;
  const patron = `%${q}%`;

  connection.query(sql, [patron, patron, req.usuario.id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    res.json(rows);
  });
});

// --- COMPARTIR UNA PUBLICACIÓN CON UNO O MÁS USUARIOS ---
app.post('/posts/:id/share', verificarToken, (req, res) => {
  const postId = Number(req.params.id);
  const miId = req.usuario.id;
  let { userIds } = req.body;

  // Validaciones
  if (!Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({ error: 'Indicá al menos un usuario' });
  }
  userIds = userIds.map(Number).filter((n) => Number.isInteger(n) && n > 0);
  if (userIds.length === 0) {
    return res.status(400).json({ error: 'Lista de usuarios inválida' });
  }

  // 1. Verificar que la publicación exista
  connection.query('SELECT id FROM posts WHERE id = ?', [postId], (error, posts) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (posts.length === 0) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }

    // 2. Insertar solo para usuarios que existan, que no sea yo mismo,
    //    y que no se la hayan compartido ya antes
    const sql = `
      INSERT INTO post_shares (post_id, shared_by_user_id, shared_with_user_id)
      SELECT ?, ?, u.id
      FROM users u
      WHERE u.id IN (?) AND u.id <> ?
        AND NOT EXISTS (
          SELECT 1 FROM post_shares ps
          WHERE ps.post_id = ? AND ps.shared_by_user_id = ? AND ps.shared_with_user_id = u.id
        )
    `;
    connection.query(sql, [postId, miId, userIds, miId, postId, miId], (errorInsert, resultado) => {
      if (errorInsert) {
        return res.status(500).json({ error: 'No se pudo compartir' });
      }
      res.status(201).json({ mensaje: 'Publicación compartida', compartidos: resultado.affectedRows });
    });
  });
});

// --- PUBLICACIONES QUE ME COMPARTIERON ---
app.get('/compartidos', verificarToken, (req, res) => {
  const sql = `
    SELECT posts.id, posts.title, posts.image, posts.description, posts.created_at,
           autor.name AS autor, autor.username,
           quien.name AS compartido_por, post_shares.created_at AS compartido_el
    FROM post_shares
    JOIN posts ON posts.id = post_shares.post_id
    JOIN users AS autor ON autor.id = posts.user_id
    JOIN users AS quien ON quien.id = post_shares.shared_by_user_id
    WHERE post_shares.shared_with_user_id = ?
    ORDER BY post_shares.created_at DESC
  `;
  connection.query(sql, [req.usuario.id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    res.json(rows);
  });
});

// --- COMENTARIOS: listar los de una publicación (público) ---
app.get('/posts/:id/comments', (req, res) => {
  const sql = `
    SELECT post_comments.id, post_comments.texto, post_comments.created_at,
           users.id AS user_id, users.name AS autor, users.username, users.avatar
    FROM post_comments
    JOIN users ON users.id = post_comments.user_id
    WHERE post_comments.post_id = ?
    ORDER BY post_comments.created_at ASC
  `;
  connection.query(sql, [req.params.id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    res.json(rows);
  });
});

// --- COMENTARIOS: agregar uno (requiere login) ---
app.post('/posts/:id/comments', verificarToken, (req, res) => {
  const postId = Number(req.params.id);
  const texto = (req.body.texto || '').trim();

  if (texto.length === 0) {
    return res.status(400).json({ error: 'El comentario no puede estar vacío' });
  }
  if (texto.length > 500) {
    return res.status(400).json({ error: 'El comentario no puede superar los 500 caracteres' });
  }

  connection.query('SELECT id FROM posts WHERE id = ?', [postId], (error, posts) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (posts.length === 0) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }

    connection.query(
      'INSERT INTO post_comments (post_id, user_id, texto) VALUES (?, ?, ?)',
      [postId, req.usuario.id, texto],
      (errorInsert, resultado) => {
        if (errorInsert) {
          return res.status(500).json({ error: 'No se pudo guardar el comentario' });
        }
        res.status(201).json({ mensaje: 'Comentario agregado', id: resultado.insertId });
      }
    );
  });
});

// --- GUARDADOS: guardar / quitar de guardados (alterna) ---
app.post('/posts/:id/save', verificarToken, (req, res) => {
  const postId = Number(req.params.id);
  const miId = req.usuario.id;

  connection.query('SELECT id FROM posts WHERE id = ?', [postId], (error, posts) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (posts.length === 0) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }

    connection.query(
      'SELECT 1 FROM post_saves WHERE user_id = ? AND post_id = ?',
      [miId, postId],
      (errorSel, filas) => {
        if (errorSel) {
          return res.status(500).json({ error: 'Error del servidor' });
        }

        if (filas.length > 0) {
          // Ya estaba guardada: la quitamos
          connection.query(
            'DELETE FROM post_saves WHERE user_id = ? AND post_id = ?',
            [miId, postId],
            (errorDel) => {
              if (errorDel) {
                return res.status(500).json({ error: 'Error del servidor' });
              }
              res.json({ guardado: false });
            }
          );
        } else {
          // No estaba guardada: la guardamos
          connection.query(
            'INSERT INTO post_saves (user_id, post_id) VALUES (?, ?)',
            [miId, postId],
            (errorIns) => {
              if (errorIns) {
                return res.status(500).json({ error: 'Error del servidor' });
              }
              res.status(201).json({ guardado: true });
            }
          );
        }
      }
    );
  });
});

// --- GUARDADOS: mis publicaciones guardadas ---
app.get('/guardados', verificarToken, (req, res) => {
  const sql = `
    SELECT posts.id, posts.title, posts.image, posts.description, posts.created_at,
           users.name AS autor, users.username, post_saves.created_at AS guardado_el
    FROM post_saves
    JOIN posts ON posts.id = post_saves.post_id
    JOIN users ON users.id = posts.user_id
    WHERE post_saves.user_id = ?
    ORDER BY post_saves.created_at DESC
  `;
  connection.query(sql, [req.usuario.id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    res.json(rows);
  });
});

// --- CREAR PUBLICACIÓN (requiere login) ---
app.post('/posts', verificarToken, (req, res) => {
  const title = (req.body.title || '').trim();
  const description = (req.body.description || '').trim();
  const imagen = req.body.image || '';
  const categoryId = req.body.category_id ? Number(req.body.category_id) : null;

  if (title.length === 0 || title.length > 100) {
    return res.status(400).json({ error: 'El título es obligatorio (máximo 100 caracteres)' });
  }
  if (description.length > 500) {
    return res.status(400).json({ error: 'La descripción no puede superar los 500 caracteres' });
  }

  // La imagen debe ser un data URL de jpeg, png o webp
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(imagen);
  if (!match) {
    return res.status(400).json({ error: 'Imagen inválida (solo jpeg, png o webp)' });
  }

  const extension = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 3 * 1024 * 1024) {
    return res.status(400).json({ error: 'La imagen no puede superar los 3 MB' });
  }

  // El nombre lo generamos nosotros, nunca usamos uno que venga del cliente
  const nombreArchivo = `post-${Date.now()}-${req.usuario.id}.${extension}`;
  const rutaDisco = path.join(carpetaComunidad, nombreArchivo);
  const rutaPublica = `/images/comunidad/${nombreArchivo}`;

  verificarCategoria(categoryId, (errorCat) => {
    if (errorCat) {
      return res.status(400).json({ error: errorCat });
    }

    fs.writeFile(rutaDisco, buffer, (errorArchivo) => {
      if (errorArchivo) {
        return res.status(500).json({ error: 'No se pudo guardar la imagen' });
      }

      connection.query(
        'INSERT INTO posts (user_id, title, image, description, category_id) VALUES (?, ?, ?, ?, ?)',
        [req.usuario.id, title, rutaPublica, description, categoryId],
        (errorInsert, resultado) => {
          if (errorInsert) {
            fs.unlink(rutaDisco, () => {}); // si falla la base, no dejamos la imagen huérfana
            return res.status(500).json({ error: 'No se pudo crear la publicación' });
          }
          res.status(201).json({ mensaje: 'Publicación creada', id: resultado.insertId, image: rutaPublica });
        }
      );
    });
  });
});

// --- MODIFICAR PUBLICACIÓN (el dueño o el admin): título, descripción y categoría ---
app.patch('/posts/:id', verificarToken, (req, res) => {
  const postId = Number(req.params.id);
  const title = (req.body.title || '').trim();
  const description = (req.body.description || '').trim();
  const categoryId = req.body.category_id ? Number(req.body.category_id) : null;

  if (title.length === 0 || title.length > 100) {
    return res.status(400).json({ error: 'El título es obligatorio (máximo 100 caracteres)' });
  }
  if (description.length > 500) {
    return res.status(400).json({ error: 'La descripción no puede superar los 500 caracteres' });
  }

  connection.query('SELECT user_id FROM posts WHERE id = ?', [postId], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }
    if (rows[0].user_id !== req.usuario.id && req.usuario.role !== 'admin') {
      return res.status(403).json({ error: 'No podés modificar publicaciones de otros usuarios' });
    }

    verificarCategoria(categoryId, (errorCat) => {
      if (errorCat) {
        return res.status(400).json({ error: errorCat });
      }
      connection.query(
        'UPDATE posts SET title = ?, description = ?, category_id = ? WHERE id = ?',
        [title, description, categoryId, postId],
        (errorUpd) => {
          if (errorUpd) {
            return res.status(500).json({ error: 'No se pudo modificar la publicación' });
          }
          res.json({ mensaje: 'Publicación modificada', id: postId });
        }
      );
    });
  });
});

// --- BORRAR PUBLICACIÓN (el dueño o el admin) ---
app.delete('/posts/:id', verificarToken, (req, res) => {
  const postId = Number(req.params.id);

  connection.query('SELECT id, user_id, image FROM posts WHERE id = ?', [postId], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Publicación no encontrada' });
    }

    const post = rows[0];
    const esDuenio = post.user_id === req.usuario.id;
    if (!esDuenio && req.usuario.role !== 'admin') {
      return res.status(403).json({ error: 'No podés borrar publicaciones de otros usuarios' });
    }

    // Primero borramos lo que depende de la publicación, después la publicación
    const tablas = ['post_comments', 'post_saves', 'post_shares'];

    const borrarRelacionados = (i) => {
      if (i === tablas.length) {
        return connection.query('DELETE FROM posts WHERE id = ?', [postId], (errorDel) => {
          if (errorDel) {
            return res.status(500).json({ error: 'No se pudo borrar la publicación' });
          }
          // Solo borramos el archivo si lo subió un usuario (no las imágenes semilla)
          const nombre = path.basename(post.image || '');
          if (nombre.startsWith('post-')) {
            fs.unlink(path.join(carpetaComunidad, nombre), () => {});
          }
          res.json({ mensaje: 'Publicación eliminada' });
        });
      }

      connection.query(`DELETE FROM ${tablas[i]} WHERE post_id = ?`, [postId], (errorRel) => {
        if (errorRel) {
          return res.status(500).json({ error: 'Error del servidor' });
        }
        borrarRelacionados(i + 1);
      });
    };

    borrarRelacionados(0);
  });
});

const ROLES_VALIDOS = ['client', 'admin'];

// --- ADMIN: listar usuarios ---
app.get('/admin/users', verificarToken, verificarAdmin, (req, res) => {
  connection.query(
    'SELECT id, name, email, username, avatar, role, created_at FROM users ORDER BY id',
    (error, rows) => {
      if (error) {
        return res.status(500).json({ error: 'Error del servidor' });
      }
      res.json(rows);
    }
  );
});

// --- ADMIN: crear usuario (puede elegir el rol) ---
app.post('/admin/users', verificarToken, verificarAdmin, (req, res) => {
  let { name, email, username, password, role } = req.body;

  if (!name || !email || !username || !password || !role) {
    return res.status(400).json({ error: 'Faltan datos obligatorios' });
  }
  if (ROLES_VALIDOS.indexOf(role) === -1) {
    return res.status(400).json({ error: 'Rol inválido' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'El email no es válido' });
  }
  if (!username.startsWith('@')) {
    username = '@' + username;
  }

  connection.query(
    'SELECT id FROM users WHERE email = ? OR username = ?',
    [email, username],
    (error, results) => {
      if (error) {
        return res.status(500).json({ error: 'Error del servidor' });
      }
      if (results.length > 0) {
        return res.status(409).json({ error: 'El email o el usuario ya están registrados' });
      }

      bcrypt.hash(password, 10, (err, hash) => {
        if (err) {
          return res.status(500).json({ error: 'Error del servidor' });
        }
        connection.query(
          'INSERT INTO users (name, email, username, password, role) VALUES (?, ?, ?, ?, ?)',
          [name, email, username, hash, role],
          (errorInsert, resultado) => {
            if (errorInsert) {
              return res.status(500).json({ error: 'No se pudo crear el usuario' });
            }
            res.status(201).json({ mensaje: 'Usuario creado', id: resultado.insertId });
          }
        );
      });
    }
  );
});

// --- ADMIN: modificar usuario (la contraseña es opcional) ---
app.patch('/admin/users/:id', verificarToken, verificarAdmin, (req, res) => {
  const id = Number(req.params.id);
  let { name, email, username, role, password } = req.body;

  if (!name || !email || !username || !role) {
    return res.status(400).json({ error: 'Faltan datos obligatorios' });
  }
  if (ROLES_VALIDOS.indexOf(role) === -1) {
    return res.status(400).json({ error: 'Rol inválido' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'El email no es válido' });
  }
  if (id === req.usuario.id && role !== 'admin') {
    return res.status(400).json({ error: 'No podés quitarte el rol de administrador a vos mismo' });
  }
  if (password && password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }
  if (!username.startsWith('@')) {
    username = '@' + username;
  }

  // Que el email o username nuevo no pertenezca a OTRO usuario
  connection.query(
    'SELECT id FROM users WHERE (email = ? OR username = ?) AND id <> ?',
    [email, username, id],
    (error, results) => {
      if (error) {
        return res.status(500).json({ error: 'Error del servidor' });
      }
      if (results.length > 0) {
        return res.status(409).json({ error: 'El email o el usuario ya están en uso' });
      }

      const actualizar = (hash) => {
        let sql = 'UPDATE users SET name = ?, email = ?, username = ?, role = ?';
        const valores = [name, email, username, role];
        if (hash) {
          sql += ', password = ?';
          valores.push(hash);
        }
        sql += ' WHERE id = ?';
        valores.push(id);

        connection.query(sql, valores, (errorUpd, resultado) => {
          if (errorUpd) {
            return res.status(500).json({ error: 'No se pudo modificar el usuario' });
          }
          if (resultado.affectedRows === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
          }
          res.json({ mensaje: 'Usuario modificado', id });
        });
      };

      if (password) {
        bcrypt.hash(password, 10, (err, hash) => {
          if (err) {
            return res.status(500).json({ error: 'Error del servidor' });
          }
          actualizar(hash);
        });
      } else {
        actualizar(null);
      }
    }
  );
});

// --- ADMIN: eliminar usuario (y todo lo que depende de él) ---
app.delete('/admin/users/:id', verificarToken, verificarAdmin, (req, res) => {
  const id = Number(req.params.id);

  if (id === req.usuario.id) {
    return res.status(400).json({ error: 'No podés eliminar tu propia cuenta' });
  }

  connection.query('SELECT id FROM users WHERE id = ?', [id], (error, usuarios) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (usuarios.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Guardamos las imágenes de sus posts para borrar los archivos al final
    connection.query('SELECT image FROM posts WHERE user_id = ?', [id], (errorImg, posts) => {
      if (errorImg) {
        return res.status(500).json({ error: 'Error del servidor' });
      }

      const susPosts = '(SELECT id FROM posts WHERE user_id = ?)';

      // Orden: primero lo que depende de otras cosas, al final el usuario
      const pasos = [
        ['DELETE FROM post_comments WHERE post_id IN ' + susPosts, [id]],
        ['DELETE FROM post_saves WHERE post_id IN ' + susPosts, [id]],
        ['DELETE FROM post_shares WHERE post_id IN ' + susPosts, [id]],
        ['DELETE FROM posts WHERE user_id = ?', [id]],
        ['DELETE FROM post_comments WHERE user_id = ?', [id]],
        ['DELETE FROM post_saves WHERE user_id = ?', [id]],
        ['DELETE FROM post_shares WHERE shared_by_user_id = ? OR shared_with_user_id = ?', [id, id]],
        ['DELETE FROM appointments WHERE user_id = ?', [id]],
        ['DELETE FROM users WHERE id = ?', [id]],
      ];

      connection.beginTransaction((errorTx) => {
        if (errorTx) {
          return res.status(500).json({ error: 'Error del servidor' });
        }

        const ejecutar = (i) => {
          if (i === pasos.length) {
            return connection.commit((errorCommit) => {
              if (errorCommit) {
                return connection.rollback(() =>
                  res.status(500).json({ error: 'No se pudo eliminar el usuario' })
                );
              }
              // Ya se borró todo: eliminamos los archivos de imagen subidos por el usuario
              posts.forEach((p) => {
                const nombre = path.basename(p.image || '');
                if (nombre.startsWith('post-')) {
                  fs.unlink(path.join(carpetaComunidad, nombre), () => {});
                }
              });
              res.json({ mensaje: 'Usuario eliminado' });
            });
          }

          connection.query(pasos[i][0], pasos[i][1], (errorPaso) => {
            if (errorPaso) {
              return connection.rollback(() =>
                res.status(500).json({ error: 'No se pudo eliminar el usuario' })
              );
            }
            ejecutar(i + 1);
          });
        };

        ejecutar(0);
      });
    });
  });
});

// =====================================================================
// CATEGORÍAS
// =====================================================================

// --- CATEGORÍAS: listado público ---
app.get('/categories', (req, res) => {
  connection.query('SELECT id, name FROM categories ORDER BY name', (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    res.json(rows);
  });
});

// --- ADMIN: crear categoría ---
app.post('/admin/categories', verificarToken, verificarAdmin, (req, res) => {
  const name = (req.body.name || '').trim();
  if (name.length === 0 || name.length > 100) {
    return res.status(400).json({ error: 'El nombre es obligatorio (máximo 100 caracteres)' });
  }

  connection.query('SELECT id FROM categories WHERE name = ?', [name], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (rows.length > 0) {
      return res.status(409).json({ error: 'Ya existe una categoría con ese nombre' });
    }
    connection.query('INSERT INTO categories (name) VALUES (?)', [name], (errorIns, resultado) => {
      if (errorIns) {
        return res.status(500).json({ error: 'No se pudo crear la categoría' });
      }
      res.status(201).json({ mensaje: 'Categoría creada', id: resultado.insertId });
    });
  });
});

// --- ADMIN: modificar categoría ---
app.patch('/admin/categories/:id', verificarToken, verificarAdmin, (req, res) => {
  const id = Number(req.params.id);
  const name = (req.body.name || '').trim();
  if (name.length === 0 || name.length > 100) {
    return res.status(400).json({ error: 'El nombre es obligatorio (máximo 100 caracteres)' });
  }

  connection.query('SELECT id FROM categories WHERE name = ? AND id <> ?', [name, id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (rows.length > 0) {
      return res.status(409).json({ error: 'Ya existe una categoría con ese nombre' });
    }
    connection.query('UPDATE categories SET name = ? WHERE id = ?', [name, id], (errorUpd, resultado) => {
      if (errorUpd) {
        return res.status(500).json({ error: 'No se pudo modificar la categoría' });
      }
      if (resultado.affectedRows === 0) {
        return res.status(404).json({ error: 'Categoría no encontrada' });
      }
      res.json({ mensaje: 'Categoría modificada', id });
    });
  });
});

// --- ADMIN: eliminar categoría (solo si no tiene publicaciones) ---
app.delete('/admin/categories/:id', verificarToken, verificarAdmin, (req, res) => {
  const id = Number(req.params.id);

  connection.query('SELECT COUNT(*) AS cantidad FROM posts WHERE category_id = ?', [id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (rows[0].cantidad > 0) {
      return res.status(409).json({
        error: `No se puede eliminar: tiene ${rows[0].cantidad} publicación(es). Cambiales la categoría primero.`,
      });
    }
    connection.query('DELETE FROM categories WHERE id = ?', [id], (errorDel, resultado) => {
      if (errorDel) {
        return res.status(500).json({ error: 'No se pudo eliminar la categoría' });
      }
      if (resultado.affectedRows === 0) {
        return res.status(404).json({ error: 'Categoría no encontrada' });
      }
      res.json({ mensaje: 'Categoría eliminada' });
    });
  });
});

// =====================================================================
// SERVICIOS
// =====================================================================

// Validación compartida por crear y modificar
function validarServicio(b) {
  const name = (b.name || '').trim();
  if (name.length === 0 || name.length > 100) {
    return 'El nombre es obligatorio (máximo 100 caracteres)';
  }
  if (b.price === undefined || b.price === null || b.price === '' ||
      !Number.isFinite(Number(b.price)) || Number(b.price) < 0 || Number(b.price) > 99999999) {
    return 'El precio no es válido';
  }
  if (!Number.isInteger(Number(b.duration)) || Number(b.duration) < 5 || Number(b.duration) > 480) {
    return 'La duración debe ser un número entero de minutos (entre 5 y 480)';
  }
  if ((b.description || '').length > 1000) {
    return 'La descripción no puede superar los 1000 caracteres';
  }
  return null;
}

// --- SERVICIOS: listado público ---
app.get('/services', (req, res) => {
  connection.query(
    'SELECT id, name, description, price, duration, image FROM services ORDER BY id',
    (error, rows) => {
      if (error) {
        return res.status(500).json({ error: 'Error del servidor' });
      }
      res.json(rows);
    }
  );
});

// --- ADMIN: crear servicio (la imagen es opcional) ---
app.post('/admin/services', verificarToken, verificarAdmin, (req, res) => {
  const errorValidacion = validarServicio(req.body);
  if (errorValidacion) {
    return res.status(400).json({ error: errorValidacion });
  }
  const name = req.body.name.trim();
  const description = (req.body.description || '').trim();
  const price = Number(req.body.price);
  const duration = Number(req.body.duration);

  const insertar = (rutaImagen) => {
    connection.query(
      'INSERT INTO services (name, description, price, duration, image) VALUES (?, ?, ?, ?, ?)',
      [name, description, price, duration, rutaImagen],
      (error, resultado) => {
        if (error) {
          borrarImagenSubida(rutaImagen);
          return res.status(500).json({ error: 'No se pudo crear el servicio' });
        }
        res.status(201).json({ mensaje: 'Servicio creado', id: resultado.insertId });
      }
    );
  };

  if (req.body.image) {
    guardarImagenBase64(req.body.image, 'servicios', 'servicio', (errorImg, ruta) => {
      if (errorImg) {
        return res.status(400).json({ error: errorImg });
      }
      insertar(ruta);
    });
  } else {
    insertar(null);
  }
});

// --- ADMIN: modificar servicio (si no se manda imagen, se conserva la actual) ---
app.patch('/admin/services/:id', verificarToken, verificarAdmin, (req, res) => {
  const id = Number(req.params.id);
  const errorValidacion = validarServicio(req.body);
  if (errorValidacion) {
    return res.status(400).json({ error: errorValidacion });
  }
  const name = req.body.name.trim();
  const description = (req.body.description || '').trim();
  const price = Number(req.body.price);
  const duration = Number(req.body.duration);

  connection.query('SELECT image FROM services WHERE id = ?', [id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Servicio no encontrado' });
    }
    const imagenAnterior = rows[0].image;

    const actualizar = (rutaNueva) => {
      // IFNULL: si rutaNueva es null, la columna image queda como estaba
      connection.query(
        'UPDATE services SET name = ?, description = ?, price = ?, duration = ?, image = IFNULL(?, image) WHERE id = ?',
        [name, description, price, duration, rutaNueva, id],
        (errorUpd) => {
          if (errorUpd) {
            borrarImagenSubida(rutaNueva);
            return res.status(500).json({ error: 'No se pudo modificar el servicio' });
          }
          if (rutaNueva) {
            borrarImagenSubida(imagenAnterior);
          }
          res.json({ mensaje: 'Servicio modificado', id });
        }
      );
    };

    if (req.body.image) {
      guardarImagenBase64(req.body.image, 'servicios', 'servicio', (errorImg, ruta) => {
        if (errorImg) {
          return res.status(400).json({ error: errorImg });
        }
        actualizar(ruta);
      });
    } else {
      actualizar(null);
    }
  });
});

// --- ADMIN: eliminar servicio (solo si no tiene turnos asociados) ---
app.delete('/admin/services/:id', verificarToken, verificarAdmin, (req, res) => {
  const id = Number(req.params.id);

  connection.query('SELECT image FROM services WHERE id = ?', [id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Servicio no encontrado' });
    }
    const imagen = rows[0].image;

    connection.query('SELECT COUNT(*) AS cantidad FROM appointments WHERE service_id = ?', [id], (errorCnt, cnt) => {
      if (errorCnt) {
        return res.status(500).json({ error: 'Error del servidor' });
      }
      if (cnt[0].cantidad > 0) {
        return res.status(409).json({
          error: `No se puede eliminar: tiene ${cnt[0].cantidad} turno(s) asociado(s).`,
        });
      }
      connection.query('DELETE FROM services WHERE id = ?', [id], (errorDel) => {
        if (errorDel) {
          return res.status(500).json({ error: 'No se pudo eliminar el servicio' });
        }
        borrarImagenSubida(imagen);
        res.json({ mensaje: 'Servicio eliminado' });
      });
    });
  });
});

// =====================================================================
// BARBEROS
// =====================================================================

function validarBarbero(b) {
  const name = (b.name || '').trim();
  if (name.length === 0 || name.length > 100) {
    return 'El nombre es obligatorio (máximo 100 caracteres)';
  }
  if ((b.username || '').trim().length > 100) {
    return 'El usuario no puede superar los 100 caracteres';
  }
  return null;
}

// --- BARBEROS: listado público ---
// Además de los datos, trae en qué sedes trabaja (ej. 'Parque Chas') y su primer y último turno
app.get('/barbers', (req, res) => {
  const sql = `
    SELECT b.id, b.name, b.username, b.photo, b.active,
           GROUP_CONCAT(DISTINCT h.sede) AS sedes,
           TIME_FORMAT(MIN(h.first_turn), '%H:%i') AS desde,
           TIME_FORMAT(MAX(h.last_turn), '%H:%i') AS hasta
    FROM barbers b
    LEFT JOIN barber_schedules h ON h.barber_id = b.id
    GROUP BY b.id
    ORDER BY b.id
  `;
  connection.query(sql, (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    res.json(rows);
  });
});

// --- ADMIN: crear barbero (la foto es opcional) ---
app.post('/admin/barbers', verificarToken, verificarAdmin, (req, res) => {
  const errorValidacion = validarBarbero(req.body);
  if (errorValidacion) {
    return res.status(400).json({ error: errorValidacion });
  }
  const name = req.body.name.trim();
  const username = (req.body.username || '').trim() || null;

  const insertar = (rutaFoto) => {
    connection.query(
      'INSERT INTO barbers (name, username, photo) VALUES (?, ?, ?)',
      [name, username, rutaFoto],
      (error, resultado) => {
        if (error) {
          borrarImagenSubida(rutaFoto);
          return res.status(500).json({ error: 'No se pudo crear el barbero' });
        }
        res.status(201).json({ mensaje: 'Barbero creado', id: resultado.insertId });
      }
    );
  };

  if (req.body.photo) {
    guardarImagenBase64(req.body.photo, 'barberos', 'barbero', (errorImg, ruta) => {
      if (errorImg) {
        return res.status(400).json({ error: errorImg });
      }
      insertar(ruta);
    });
  } else {
    insertar(null);
  }
});

// --- ADMIN: modificar barbero (si no se manda foto, se conserva la actual) ---
app.patch('/admin/barbers/:id', verificarToken, verificarAdmin, (req, res) => {
  const id = Number(req.params.id);
  const errorValidacion = validarBarbero(req.body);
  if (errorValidacion) {
    return res.status(400).json({ error: errorValidacion });
  }
  const name = req.body.name.trim();
  const username = (req.body.username || '').trim() || null;

  connection.query('SELECT photo FROM barbers WHERE id = ?', [id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Barbero no encontrado' });
    }
    const fotoAnterior = rows[0].photo;

    const actualizar = (rutaNueva) => {
      connection.query(
        'UPDATE barbers SET name = ?, username = ?, photo = IFNULL(?, photo) WHERE id = ?',
        [name, username, rutaNueva, id],
        (errorUpd) => {
          if (errorUpd) {
            borrarImagenSubida(rutaNueva);
            return res.status(500).json({ error: 'No se pudo modificar el barbero' });
          }
          if (rutaNueva) {
            borrarImagenSubida(fotoAnterior);
          }
          res.json({ mensaje: 'Barbero modificado', id });
        }
      );
    };

    if (req.body.photo) {
      guardarImagenBase64(req.body.photo, 'barberos', 'barbero', (errorImg, ruta) => {
        if (errorImg) {
          return res.status(400).json({ error: errorImg });
        }
        actualizar(ruta);
      });
    } else {
      actualizar(null);
    }
  });
});

// --- ADMIN: eliminar barbero (solo si no tiene turnos asociados) ---
app.delete('/admin/barbers/:id', verificarToken, verificarAdmin, (req, res) => {
  const id = Number(req.params.id);

  connection.query('SELECT photo FROM barbers WHERE id = ?', [id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Barbero no encontrado' });
    }
    const foto = rows[0].photo;

    connection.query('SELECT COUNT(*) AS cantidad FROM appointments WHERE barber_id = ?', [id], (errorCnt, cnt) => {
      if (errorCnt) {
        return res.status(500).json({ error: 'Error del servidor' });
      }
      if (cnt[0].cantidad > 0) {
        return res.status(409).json({
          error: `No se puede eliminar: tiene ${cnt[0].cantidad} turno(s) asociado(s).`,
        });
      }
      connection.query('DELETE FROM barbers WHERE id = ?', [id], (errorDel) => {
        if (errorDel) {
          return res.status(500).json({ error: 'No se pudo eliminar el barbero' });
        }
        borrarImagenSubida(foto);
        res.json({ mensaje: 'Barbero eliminado' });
      });
    });
  });
});

// =====================================================================
// TURNOS
// =====================================================================

const SEDES_VALIDAS = ['Villa Urquiza', 'Parque Chas'];
const ESTADOS_TURNO = ['confirmed', 'cancelled'];
const PASO_TURNO = 30;               // los turnos pueden empezar cada 30 minutos
const DIAS_MAX_ANTICIPACION = 60;    // hasta cuántos días adelante se puede reservar
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const FORMATO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

// Fecha local en formato AAAA-MM-DD
function textoFecha(d) {
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

function horaAMinutos(hhmm) {
  const partes = hhmm.split(':').map(Number);
  return partes[0] * 60 + partes[1];
}

function minutosAHora(minutos) {
  return String(Math.floor(minutos / 60)).padStart(2, '0') + ':' + String(minutos % 60).padStart(2, '0');
}

// Devuelve un texto con el error, o null si la fecha sirve para reservar.
// Qué días se atiende ya no se controla acá: lo dice la tabla settings y el horario de cada barbero.
function validarFechaTurno(fecha) {
  if (!FORMATO_FECHA.test(fecha || '')) {
    return 'La fecha debe tener formato AAAA-MM-DD';
  }
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const d = new Date(anio, mes - 1, dia);
  if (d.getFullYear() !== anio || d.getMonth() !== mes - 1 || d.getDate() !== dia) {
    return 'La fecha no es válida';
  }
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  if (d < hoy) {
    return 'No se pueden reservar turnos en fechas pasadas';
  }
  const limite = new Date(hoy);
  limite.setDate(limite.getDate() + DIAS_MAX_ANTICIPACION);
  if (d > limite) {
    return `Solo se puede reservar con hasta ${DIAS_MAX_ANTICIPACION} días de anticipación`;
  }
  return null;
}

// Calcula las horas de inicio libres de un barbero en un día.
// horario = { inicio, ultimo, almuerzo } en minutos (almuerzo es null si ese barbero no corta).
// "ocupados" es una lista de { inicio, fin } en minutos.
function calcularHorariosLibres(fecha, duracion, horario, ocupados) {
  const ahora = new Date();
  const esHoy = fecha === textoFecha(ahora);
  const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const libres = [];

  for (let inicio = horario.inicio; inicio <= horario.ultimo; inicio += PASO_TURNO) {
    const fin = inicio + duracion;
    if (esHoy && inicio <= minutosAhora) continue; // ya pasó
    const almuerzo = horario.almuerzo;
    if (almuerzo && inicio < almuerzo.fin && fin > almuerzo.inicio) continue; // está almorzando
    const choca = ocupados.some((o) => inicio < o.fin && fin > o.inicio); // se pisa con otro turno
    if (!choca) {
      libres.push(minutosAHora(inicio));
    }
  }
  return libres;
}

// El servicio es OPCIONAL al reservar. Si no viene (o viene vacío) queda en null
// y el turno ocupa DURACION_SIN_SERVICIO minutos.
const DURACION_SIN_SERVICIO = 30;

function leerServicio(valor) {
  if (valor === undefined || valor === null || valor === '') {
    return null;
  }
  return Number(valor);
}

// Busca cuánto dura el servicio. Llama a listo(status, error, duracion).
function buscarDuracion(serviceId, listo) {
  if (serviceId === null) {
    return listo(200, null, DURACION_SIN_SERVICIO);
  }
  connection.query('SELECT duration FROM services WHERE id = ?', [serviceId], (error, servicios) => {
    if (error) {
      return listo(500, 'Error del servidor', null);
    }
    if (servicios.length === 0) {
      return listo(404, 'Servicio no encontrado', null);
    }
    listo(200, null, servicios[0].duration);
  });
}

// Busca en qué sede y en qué horario trabaja un barbero en una fecha. Llama a listo(error, horario).
// horario queda en null si ese día no atiende: la barbería cierra, el barbero no trabaja
// ese día o está oculto del turnero.
function buscarHorarioBarbero(barberId, fecha, listo) {
  const diaSemana = new Date(`${fecha}T00:00:00`).getDay(); // 0 = domingo ... 6 = sábado
  const sql = `
    SELECT h.sede,
           TIME_FORMAT(h.first_turn, '%H:%i') AS primero,
           TIME_FORMAT(h.last_turn, '%H:%i') AS ultimo,
           b.active, b.lunch_break,
           c.open_days, c.lunch_enabled,
           TIME_FORMAT(c.lunch_start, '%H:%i') AS almuerzo_desde,
           TIME_FORMAT(c.lunch_end, '%H:%i') AS almuerzo_hasta
    FROM barbers b
    JOIN barber_schedules h ON h.barber_id = b.id AND h.day_of_week = ?
    JOIN settings c ON c.id = 1
    WHERE b.id = ?
  `;
  connection.query(sql, [diaSemana, barberId], (error, rows) => {
    if (error) {
      return listo('Error del servidor', null);
    }
    if (rows.length === 0) {
      return listo(null, null);
    }
    const r = rows[0];
    const diasAbiertos = r.open_days.split(',').map(Number);
    if (!r.active || diasAbiertos.indexOf(diaSemana) === -1) {
      return listo(null, null);
    }
    let almuerzo = null;
    if (r.lunch_enabled && r.lunch_break) {
      almuerzo = { inicio: horaAMinutos(r.almuerzo_desde), fin: horaAMinutos(r.almuerzo_hasta) };
    }
    listo(null, {
      sede: r.sede,
      inicio: horaAMinutos(r.primero),
      ultimo: horaAMinutos(r.ultimo),
      almuerzo,
    });
  });
}

// =====================================================================
// HORARIOS: días que abre la barbería, almuerzo y horario de cada barbero
// =====================================================================

// Lista de días que viene del front: números del 0 (domingo) al 6 (sábado), sin repetir
function validarDias(dias) {
  if (!Array.isArray(dias)) {
    return false;
  }
  const vistos = [];
  for (const d of dias) {
    if (!Number.isInteger(d) || d < 0 || d > 6 || vistos.indexOf(d) !== -1) {
      return false;
    }
    vistos.push(d);
  }
  return true;
}

// --- HORARIOS: configuración general (pública, la usa el turnero) ---
app.get('/settings', (req, res) => {
  const sql = `
    SELECT open_days, lunch_enabled,
           TIME_FORMAT(lunch_start, '%H:%i') AS almuerzo_desde,
           TIME_FORMAT(lunch_end, '%H:%i') AS almuerzo_hasta
    FROM settings WHERE id = 1
  `;
  connection.query(sql, (error, rows) => {
    if (error || rows.length === 0) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    const c = rows[0];
    res.json({
      dias: c.open_days === '' ? [] : c.open_days.split(',').map(Number),
      almuerzo: c.lunch_enabled === 1,
      almuerzo_desde: c.almuerzo_desde,
      almuerzo_hasta: c.almuerzo_hasta,
    });
  });
});

// --- ADMIN: guardar días de atención y almuerzo ---
app.put('/admin/settings', verificarToken, verificarAdmin, (req, res) => {
  const { dias, almuerzo, almuerzo_desde, almuerzo_hasta } = req.body;

  if (!validarDias(dias)) {
    return res.status(400).json({ error: 'Días inválidos' });
  }
  if (!FORMATO_HORA.test(almuerzo_desde || '') || !FORMATO_HORA.test(almuerzo_hasta || '')) {
    return res.status(400).json({ error: 'El horario de almuerzo debe tener formato HH:MM' });
  }
  if (horaAMinutos(almuerzo_desde) >= horaAMinutos(almuerzo_hasta)) {
    return res.status(400).json({ error: 'El almuerzo tiene que terminar después de empezar' });
  }

  const sql = 'UPDATE settings SET open_days = ?, lunch_enabled = ?, lunch_start = ?, lunch_end = ? WHERE id = 1';
  const valores = [dias.join(','), almuerzo ? 1 : 0, almuerzo_desde, almuerzo_hasta];
  connection.query(sql, valores, (error) => {
    if (error) {
      return res.status(500).json({ error: 'No se pudo guardar' });
    }
    res.json({ mensaje: 'Días y almuerzo guardados' });
  });
});

// --- ADMIN: barberos con el horario de cada día ---
app.get('/admin/barbers', verificarToken, verificarAdmin, (req, res) => {
  connection.query('SELECT id, name, username, photo, active, lunch_break FROM barbers ORDER BY id', (error, barberos) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    const sql = `
      SELECT barber_id, day_of_week, sede,
             TIME_FORMAT(first_turn, '%H:%i') AS primero,
             TIME_FORMAT(last_turn, '%H:%i') AS ultimo
      FROM barber_schedules
    `;
    connection.query(sql, (errorH, horarios) => {
      if (errorH) {
        return res.status(500).json({ error: 'Error del servidor' });
      }
      // A cada barbero le pegamos sus horarios
      const resultado = barberos.map((b) => ({
        ...b,
        active: b.active === 1,
        lunch_break: b.lunch_break === 1,
        horarios: horarios.filter((h) => h.barber_id === b.id),
      }));
      res.json(resultado);
    });
  });
});

// --- ADMIN: guardar nombre, interruptores y horario semanal de un barbero ---
// body: { name, active, lunch_break, horarios: [{ day_of_week, sede, primero, ultimo }] }
app.put('/admin/barbers/:id/horarios', verificarToken, verificarAdmin, (req, res) => {
  const id = Number(req.params.id);
  const name = (req.body.name || '').trim();
  const horarios = req.body.horarios;

  if (name.length === 0 || name.length > 100) {
    return res.status(400).json({ error: 'El nombre es obligatorio (máximo 100 caracteres)' });
  }
  if (!Array.isArray(horarios) || !validarDias(horarios.map((h) => h.day_of_week))) {
    return res.status(400).json({ error: 'Horarios inválidos' });
  }
  for (const h of horarios) {
    if (SEDES_VALIDAS.indexOf(h.sede) === -1) {
      return res.status(400).json({ error: 'Sede inválida' });
    }
    if (!FORMATO_HORA.test(h.primero || '') || !FORMATO_HORA.test(h.ultimo || '')) {
      return res.status(400).json({ error: 'Los horarios deben tener formato HH:MM' });
    }
    if (horaAMinutos(h.primero) > horaAMinutos(h.ultimo)) {
      return res.status(400).json({ error: 'El primer turno no puede ser después del último' });
    }
  }

  const sqlBarbero = 'UPDATE barbers SET name = ?, active = ?, lunch_break = ? WHERE id = ?';
  const valores = [name, req.body.active ? 1 : 0, req.body.lunch_break ? 1 : 0, id];
  connection.query(sqlBarbero, valores, (error, resultado) => {
    if (error) {
      return res.status(500).json({ error: 'No se pudo guardar el barbero' });
    }
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ error: 'Barbero no encontrado' });
    }
    // Borramos el horario anterior y cargamos el nuevo
    connection.query('DELETE FROM barber_schedules WHERE barber_id = ?', [id], (errorDel) => {
      if (errorDel) {
        return res.status(500).json({ error: 'No se pudo guardar el horario' });
      }
      if (horarios.length === 0) {
        return res.json({ mensaje: 'Barbero guardado' });
      }
      // "VALUES ?" con una lista de listas inserta varias filas de una vez
      const filas = horarios.map((h) => [id, h.day_of_week, h.sede, h.primero, h.ultimo]);
      const sqlIns = 'INSERT INTO barber_schedules (barber_id, day_of_week, sede, first_turn, last_turn) VALUES ?';
      connection.query(sqlIns, [filas], (errorIns) => {
        if (errorIns) {
          return res.status(500).json({ error: 'No se pudo guardar el horario' });
        }
        res.json({ mensaje: 'Barbero guardado' });
      });
    });
  });
});

// =====================================================================
// TURNOS: disponibilidad y reservas
// =====================================================================

// --- TURNOS: horarios libres de un barbero en una fecha y sede (público). service_id es opcional ---
app.get('/appointments/availability', (req, res) => {
  const barberId = Number(req.query.barber_id);
  const serviceId = leerServicio(req.query.service_id);
  const { sede } = req.query;
  const fecha = req.query.date;

  if (!Number.isInteger(barberId)) {
    return res.status(400).json({ error: 'Elegí un barbero' });
  }
  if (serviceId !== null && !Number.isInteger(serviceId)) {
    return res.status(400).json({ error: 'Servicio inválido' });
  }
  if (sede !== undefined && SEDES_VALIDAS.indexOf(sede) === -1) {
    return res.status(400).json({ error: 'Sede inválida' });
  }
  const errorFecha = validarFechaTurno(fecha);
  if (errorFecha) {
    return res.status(400).json({ error: errorFecha });
  }

  buscarDuracion(serviceId, (status, errorServicio, duracion) => {
    if (errorServicio) {
      return res.status(status).json({ error: errorServicio });
    }

    buscarHorarioBarbero(barberId, fecha, (errorH, horario) => {
      if (errorH) {
        return res.status(500).json({ error: errorH });
      }
      // Ese día no atiende, o atiende en la otra sede: no hay horarios para ofrecer
      if (!horario || (sede !== undefined && horario.sede !== sede)) {
        return res.json({ date: fecha, horarios: [] });
      }

      const sql = `
        SELECT a.appointment_time AS hora, IFNULL(s.duration, ?) AS duration
        FROM appointments a
        LEFT JOIN services s ON s.id = a.service_id
        WHERE a.barber_id = ? AND a.appointment_date = ? AND a.status <> 'cancelled'
      `;
      connection.query(sql, [DURACION_SIN_SERVICIO, barberId, fecha], (errorT, turnos) => {
        if (errorT) {
          return res.status(500).json({ error: 'Error del servidor' });
        }
        const ocupados = turnos.map((t) => {
          const inicio = horaAMinutos(t.hora);
          return { inicio, fin: inicio + t.duration };
        });
        res.json({
          date: fecha,
          sede: horario.sede,
          horarios: calcularHorariosLibres(fecha, duracion, horario, ocupados),
        });
      });
    });
  });
});

// Crea un turno. La usan el cliente (POST /appointments, con su userId)
// y el admin cuando carga un turno a mano (POST /admin/appointments): ahí userId es null
// y se guarda solo el nombre y apellido del cliente, que no necesita estar registrado.
function crearTurno(userId, datos, res, nombreCliente = null) {
  const barberId = Number(datos.barber_id);
  const serviceId = leerServicio(datos.service_id); // opcional: puede quedar en null
  const { sede, date, time } = datos;

  if (!Number.isInteger(barberId)) {
    return res.status(400).json({ error: 'Elegí un barbero' });
  }
  if (serviceId !== null && !Number.isInteger(serviceId)) {
    return res.status(400).json({ error: 'Servicio inválido' });
  }
  if (SEDES_VALIDAS.indexOf(sede) === -1) {
    return res.status(400).json({ error: 'Sede inválida' });
  }
  const errorFecha = validarFechaTurno(date);
  if (errorFecha) {
    return res.status(400).json({ error: errorFecha });
  }
  if (!FORMATO_HORA.test(time || '')) {
    return res.status(400).json({ error: 'La hora debe tener formato HH:MM' });
  }

  buscarDuracion(serviceId, (status, errorServicio, duracion) => {
    if (errorServicio) {
      return res.status(status).json({ error: errorServicio });
    }

    buscarHorarioBarbero(barberId, date, (errorH, horario) => {
      if (errorH) {
        return res.status(500).json({ error: errorH });
      }
      if (!horario || horario.sede !== sede) {
        return res.status(400).json({ error: 'Ese barbero no atiende ese día en esa sede' });
      }
      // La hora tiene que estar dentro de su horario, no haber pasado y no caer en el almuerzo
      if (calcularHorariosLibres(date, duracion, horario, []).indexOf(time) === -1) {
        return res.status(400).json({ error: 'Ese horario no está disponible' });
      }

      // Un solo INSERT que se ejecuta únicamente si el barbero está libre en ese horario
      const hora = `${time}:00`;
      const sql = `
        INSERT INTO appointments (user_id, client_name, barber_id, service_id, sede, appointment_date, appointment_time, status)
        SELECT ?, ?, ?, ?, ?, ?, ?, 'confirmed'
        FROM DUAL
        WHERE NOT EXISTS (
          SELECT 1 FROM appointments a
          LEFT JOIN services s ON s.id = a.service_id
          WHERE a.barber_id = ? AND a.appointment_date = ?
            AND a.status <> 'cancelled'
            AND a.appointment_time < ADDTIME(?, SEC_TO_TIME(? * 60))
            AND ADDTIME(a.appointment_time, SEC_TO_TIME(IFNULL(s.duration, ?) * 60)) > ?
        )
      `;
      const valores = [
        userId, nombreCliente, barberId, serviceId, sede, date, hora,
        barberId, date, hora, duracion, DURACION_SIN_SERVICIO, hora,
      ];

      connection.query(sql, valores, (errorIns, resultado) => {
        if (errorIns) {
          return res.status(500).json({ error: 'No se pudo reservar el turno' });
        }
        if (resultado.affectedRows === 0) {
          return res.status(409).json({ error: 'Ese horario ya no está disponible. Elegí otro.' });
        }
        res.status(201).json({ mensaje: 'Turno reservado', id: resultado.insertId });
      });
    });
  });
}

// --- TURNOS: reservar un turno (requiere login) ---
app.post('/appointments', verificarToken, (req, res) => {
  crearTurno(req.usuario.id, req.body, res);
});

// --- ADMIN: cargar un turno a mano (ej. alguien que llamó). El cliente no tiene que estar registrado ---
app.post('/admin/appointments', verificarToken, verificarAdmin, (req, res) => {
  const cliente = (req.body.cliente || '').trim();
  if (cliente.length === 0 || cliente.length > 100) {
    return res.status(400).json({ error: 'Escribí el nombre y apellido del cliente (máximo 100 caracteres)' });
  }
  crearTurno(null, req.body, res, cliente);
});

// --- TURNOS: mis turnos ---
app.get('/appointments/mine', verificarToken, (req, res) => {
  const sql = `
    SELECT a.id, a.sede,
           DATE_FORMAT(a.appointment_date, '%Y-%m-%d') AS appointment_date,
           TIME_FORMAT(a.appointment_time, '%H:%i') AS appointment_time,
           a.status, a.created_at,
           b.id AS barber_id, b.name AS barber,
           s.id AS service_id, IFNULL(s.name, 'Sin servicio elegido') AS service, s.price, s.duration
    FROM appointments a
    JOIN barbers b ON b.id = a.barber_id
    LEFT JOIN services s ON s.id = a.service_id
    WHERE a.user_id = ?
    ORDER BY a.appointment_date DESC, a.appointment_time DESC
  `;
  connection.query(sql, [req.usuario.id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    res.json(rows);
  });
});

// --- TURNOS: cancelar un turno (el dueño o el admin) ---
app.patch('/appointments/:id/cancel', verificarToken, (req, res) => {
  const id = Number(req.params.id);

  const sql = `
    SELECT user_id, DATE_FORMAT(appointment_date, '%Y-%m-%d') AS fecha,
           TIME_FORMAT(appointment_time, '%H:%i') AS hora, status
    FROM appointments WHERE id = ?
  `;
  connection.query(sql, [id], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Turno no encontrado' });
    }
    const turno = rows[0];

    if (turno.user_id !== req.usuario.id && req.usuario.role !== 'admin') {
      return res.status(403).json({ error: 'No podés cancelar turnos de otros usuarios' });
    }
    if (turno.status === 'cancelled') {
      return res.status(409).json({ error: 'El turno ya estaba cancelado' });
    }
    if (new Date(`${turno.fecha}T${turno.hora}:00`) <= new Date()) {
      return res.status(400).json({ error: 'No se puede cancelar un turno que ya pasó' });
    }

    connection.query("UPDATE appointments SET status = 'cancelled' WHERE id = ?", [id], (errorUpd) => {
      if (errorUpd) {
        return res.status(500).json({ error: 'No se pudo cancelar el turno' });
      }
      res.json({ mensaje: 'Turno cancelado' });
    });
  });
});

// ---------- Administración de turnos ----------

const SQL_TURNOS_ADMIN = `
  SELECT a.id, a.sede,
         DATE_FORMAT(a.appointment_date, '%Y-%m-%d') AS appointment_date,
         TIME_FORMAT(a.appointment_time, '%H:%i') AS appointment_time,
         a.status, DATE_FORMAT(a.created_at, '%d/%m %H:%i') AS creado,
         a.user_id, IFNULL(u.name, a.client_name) AS cliente, u.email,
         b.id AS barber_id, b.name AS barber,
         s.id AS service_id, IFNULL(s.name, 'Sin servicio elegido') AS service, s.price, s.duration
  FROM appointments a
  LEFT JOIN users u ON u.id = a.user_id
  JOIN barbers b ON b.id = a.barber_id
  LEFT JOIN services s ON s.id = a.service_id
`;

// Arma el WHERE a partir de los filtros opcionales:
// ?periodo=hoy|proximos|pasados &date= &status= &sede= &barber_id= &q= (nombre o email del cliente)
function armarFiltroTurnos(query) {
  const condiciones = [];
  const valores = [];

  if (query.periodo !== undefined) {
    if (query.periodo === 'hoy') {
      condiciones.push('a.appointment_date = CURDATE()');
    } else if (query.periodo === 'proximos') {
      condiciones.push('a.appointment_date >= CURDATE()');
    } else if (query.periodo === 'pasados') {
      condiciones.push('a.appointment_date < CURDATE()');
    } else {
      return { error: 'Período inválido' };
    }
  }
  if (query.q !== undefined && query.q.trim() !== '') {
    condiciones.push('(u.name LIKE ? OR u.email LIKE ? OR a.client_name LIKE ?)');
    const texto = `%${query.q.trim()}%`;
    valores.push(texto, texto, texto);
  }

  if (query.date !== undefined) {
    if (!FORMATO_FECHA.test(query.date)) {
      return { error: 'La fecha debe tener formato AAAA-MM-DD' };
    }
    condiciones.push('a.appointment_date = ?');
    valores.push(query.date);
  }
  if (query.status !== undefined) {
    if (ESTADOS_TURNO.indexOf(query.status) === -1) {
      return { error: 'Estado inválido' };
    }
    condiciones.push('a.status = ?');
    valores.push(query.status);
  }
  if (query.sede !== undefined) {
    if (SEDES_VALIDAS.indexOf(query.sede) === -1) {
      return { error: 'Sede inválida' };
    }
    condiciones.push('a.sede = ?');
    valores.push(query.sede);
  }
  if (query.barber_id !== undefined) {
    const barberId = Number(query.barber_id);
    if (!Number.isInteger(barberId)) {
      return { error: 'Barbero inválido' };
    }
    condiciones.push('a.barber_id = ?');
    valores.push(barberId);
  }

  const where = condiciones.length > 0 ? ' WHERE ' + condiciones.join(' AND ') : '';
  return { where, valores };
}

// --- ADMIN: listar turnos (con filtros opcionales) ---
app.get('/admin/appointments', verificarToken, verificarAdmin, (req, res) => {
  const filtro = armarFiltroTurnos(req.query);
  if (filtro.error) {
    return res.status(400).json({ error: filtro.error });
  }
  // Hoy y próximos: del más cercano al más lejano. Pasados y todos: del más nuevo al más viejo
  const ascendente = req.query.periodo === 'hoy' || req.query.periodo === 'proximos';
  const orden = ascendente
    ? ' ORDER BY a.appointment_date, a.appointment_time'
    : ' ORDER BY a.appointment_date DESC, a.appointment_time DESC';
  const sql = SQL_TURNOS_ADMIN + filtro.where + orden;

  connection.query(sql, filtro.valores, (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    res.json(rows);
  });
});

// Prepara un valor para el CSV: protege contra fórmulas de Excel y escapa separadores
function csvCelda(valor) {
  let texto = valor === null || valor === undefined ? '' : String(valor);
  if (/^[=+\-@]/.test(texto)) {
    texto = "'" + texto;
  }
  if (/[;"\n\r]/.test(texto)) {
    texto = '"' + texto.replace(/"/g, '""') + '"';
  }
  return texto;
}

// --- ADMIN: exportar turnos a CSV (separado por punto y coma, para el Excel en español) ---
app.get('/admin/appointments/export.csv', verificarToken, verificarAdmin, (req, res) => {
  const filtro = armarFiltroTurnos(req.query);
  if (filtro.error) {
    return res.status(400).json({ error: filtro.error });
  }
  const sql = SQL_TURNOS_ADMIN + filtro.where + ' ORDER BY a.appointment_date DESC, a.appointment_time DESC';

  connection.query(sql, filtro.valores, (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Error del servidor' });
    }
    const lineas = [['ID', 'Fecha', 'Hora', 'Sede', 'Estado', 'Cliente', 'Email', 'Barbero', 'Servicio', 'Precio', 'Duración (min)']
      .map(csvCelda).join(';')];

    rows.forEach((t) => {
      lineas.push([
        t.id, t.appointment_date, t.appointment_time, t.sede, t.status, t.cliente, t.email,
        t.barber, t.service, t.price === null ? '' : String(t.price).replace('.', ','), t.duration,
      ].map(csvCelda).join(';'));
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="turnos.csv"');
    res.send('﻿' + lineas.join('\r\n')); // el BOM hace que Excel muestre bien los acentos
  });
});

// --- ADMIN: eliminar un turno ---
app.delete('/admin/appointments/:id', verificarToken, verificarAdmin, (req, res) => {
  const id = Number(req.params.id);
  connection.query('DELETE FROM appointments WHERE id = ?', [id], (error, resultado) => {
    if (error) {
      return res.status(500).json({ error: 'No se pudo eliminar el turno' });
    }
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ error: 'Turno no encontrado' });
    }
    res.json({ mensaje: 'Turno eliminado' });
  });
});

app.listen(port, () => {
  console.log(`Servidor iniciado en http://localhost:${port}`);
});