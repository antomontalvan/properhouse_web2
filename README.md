# Proper House — Barbería

**Materia:** Programación Web II — UCES, Tecnicatura en Programación de Sistemas
**Autor:** Antonella Montalván
**Fecha de presentación:** 21/12/2026

---

## 1. Descripción del sistema

Proper House es el sitio web de una barbería. Además de presentar el local y sus servicios,
tiene una **Community**: un espacio donde los clientes registrados comparten fotos de sus cortes,
las comentan, guardan las que les gustan y se las envían a otros usuarios. El sistema incluye un
**panel de administración** para que el dueño del sitio modere usuarios, categorías y publicaciones.

El sistema tiene dos partes, como pide el enunciado:

- **Parte 1 — Community:** los usuarios registrados suben publicaciones (foto, título, descripción
  y categoría), comentan, guardan publicaciones y **comparten una publicación con uno o más usuarios**
  que buscan por nombre o @usuario. Cada usuario ve en su perfil sus publicaciones, las guardadas
  y las que le compartieron.
- **Parte 2 — Panel de administración:** un usuario con rol `admin` puede listar, eliminar y cambiar
  el rol de los usuarios, dar de alta y de baja categorías, y eliminar publicaciones de cualquier usuario.

## 2. Detalles del desarrollo

- **Arquitectura:** frontend y backend separados. El frontend (React) le pide los datos al backend
  (Express) por HTTP con axios, y el backend los lee y guarda en MySQL.
- **Autenticación:** al hacer login el servidor devuelve un **JWT** firmado que dura 2 horas.
  El frontend lo manda en cada pedido en el encabezado `Authorization: Bearer <token>`.
- **Permisos:** las rutas protegidas usan dos middlewares encadenados: `verificarToken` (sin token
  o con token vencido responde 401/403) y `verificarAdmin` (si el rol no es admin responde 403).
  En el frontend, `RutaProtegida` oculta las pantallas, pero la seguridad real está en el servidor.
- **Contraseñas:** se guardan hasheadas con **bcrypt**, nunca en texto plano.
- **Inyección SQL:** todas las consultas usan parámetros `?` de mysql2; nunca se concatena
  lo que manda el usuario dentro del SQL.
- **Validaciones del lado del servidor:** campos obligatorios, formato de email, largo de contraseña,
  tipo de imagen (solo jpeg, png o webp), duplicados (responde 409), y reglas como que un admin
  no puede borrarse ni quitarse el rol a sí mismo.
- **Imágenes:** el frontend convierte la foto a base64 (`FileReader`) y el servidor la guarda como
  archivo en `backend/public/images/` (con `fs`), y en la base solo guarda la ruta.
- **Sesión:** el token se guarda en `localStorage` para que el login no se pierda al recargar.

## 3. Tecnologías y bibliotecas de terceros

| Biblioteca | Para qué se usa | Fuente |
|---|---|---|
| Express | Servidor y API REST | https://expressjs.com |
| body-parser | Leer el cuerpo JSON de los pedidos | https://www.npmjs.com/package/body-parser |
| cors | Permitir pedidos desde el frontend (otro puerto) | https://www.npmjs.com/package/cors |
| mysql2 | Conexión y consultas a MySQL | https://www.npmjs.com/package/mysql2 |
| jsonwebtoken | Crear y verificar los JWT | https://www.npmjs.com/package/jsonwebtoken |
| bcryptjs | Hashear y comparar contraseñas | https://www.npmjs.com/package/bcryptjs |
| React | Interfaz de usuario | https://es.react.dev |
| Vite | Servidor de desarrollo y build del frontend | https://vitejs.dev |
| Redux Toolkit / react-redux | Estado global (login y community) | https://redux-toolkit.js.org |
| axios | Pedidos HTTP al backend | https://axios-http.com |
| react-router-dom | Navegación entre páginas | https://reactrouter.com |
| jwt-decode | Leer los datos del token en el frontend | https://www.npmjs.com/package/jwt-decode |
| Google Fonts | Tipografías Inter Tight, IBM Plex Mono, Anton y Permanent Marker (definidas en el brandbook) | https://fonts.google.com |


## 4. Manual de instalación

**Requisitos:** Node.js (con npm) y XAMPP (MySQL).

1. **Base de datos**
   - Iniciar MySQL desde el panel de XAMPP.
   - En phpMyAdmin, crear una base vacía llamada `properhouse2`.
   - Seleccionarla, ir a **Importar** y elegir el archivo `properhouse2-backup.sql` de la raíz del proyecto.
   - La conexión usa el usuario `root` sin contraseña (lo que trae XAMPP por defecto). Si tu MySQL
     tiene otra configuración, cambiala en `backend/server.js`, en `mysql.createConnection`.
2. **Backend**
   ```
   cd backend
   npm install
   node server.js
   ```
   Tiene que aparecer "Conexión exitosa a la base de datos!". La API queda en http://localhost:3001
3. **Frontend** (en otra terminal)
   ```
   cd frontend
   npm install
   npm run dev
   ```
   Abrir la dirección que muestra Vite (normalmente http://localhost:5173).

## 5. Manual de uso

**Usuarios de prueba** (ya cargados en la base):

| Rol | Email | Contraseña |
|---|---|---|
| Administrador | studio@properhouse.com | proper1313 |
| Cliente | prueba@test.com | prueba123 |

- **Sin cuenta:** se puede ver la Community y el detalle de cada publicación.
- **Con cuenta** (se crea desde "Ingresar" → "Registrate", o se usan los usuarios de prueba):
  - **Publicar:** en Community, botón **"Subir publicación"**. Se elige una foto (jpeg, png o webp),
    un título, una descripción y una categoría.
  - **Filtrar:** en Community, los botones de categoría filtran las publicaciones.
  - **Comentar y guardar:** desde el detalle de una publicación, botones **"Comentar"** y **"Guardar"**.
  - **Compartir:** en el detalle de una publicación, botón **"Compartir"**. Se busca a otro usuario
    por nombre o @usuario, se marcan uno o varios con la casilla y se confirma con
    **"Compartir con N usuario(s)"**.
  - **Editar o borrar:** el autor de una publicación ve los botones **"Editar"** y **"Borrar"** en el detalle.
  - **Mi perfil:** tiene tres pestañas: **Mis publicaciones**, **Guardadas** y **Compartidas conmigo**
    (acá aparece lo que otros usuarios te compartieron).
- **Administrador:** en el menú aparece **"Panel Admin"**, con tres secciones:
  - **Usuarios:** listado, cambio de rol (Cliente / Admin) y botón "Eliminar".
    El sistema no deja que un admin se borre ni se quite el rol a sí mismo.
  - **Categorías:** alta con el formulario "Nueva categoría" y baja con "Eliminar".
    No se puede borrar una categoría que tiene publicaciones.
  - **Publicaciones:** listado de todas las publicaciones con botón "Eliminar" (moderación).

## 6. Modelo de datos

Tablas principales: `users`, `posts`, `categories`, `post_comments`, `post_saves`, `post_shares`
(Community), y `services`, `barbers`, `appointments` (turnos).

- Un usuario tiene muchas publicaciones (`posts.user_id`).
- Una publicación pertenece a una categoría (`posts.category_id`).
- `post_shares` guarda quién compartió qué publicación con quién (`shared_by_user_id`, `shared_with_user_id`).
- `post_comments` y `post_saves` relacionan usuarios con publicaciones.
- `appointments` relaciona un usuario con un barbero y un servicio.

Diagrama de la base (desde el Diseñador de phpMyAdmin):

![Diagrama de la base de datos](capturas/diagrama-base.png)

## 7. Capturas de pantalla

### Community
![Community](capturas/community.png)

### Nueva publicación
![Nueva publicación](capturas/nueva-publicacion.png)

### Compartir una publicación
![Compartir](capturas/compartir.png)

### Mi perfil
![Mi perfil](capturas/perfil.png)

### Panel de administración
![Panel de administración](capturas/admin.png)