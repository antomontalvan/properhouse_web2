# Proper House — Barbería

**Materia:** Programación Web II — UCES, Tecnicatura en Programación de Sistemas
**Autor:** Antonella Montalván
**Fecha de presentación:** 21/12/2026

---

## 1. Descripción del sistema

Proper House es el sitio web de una barbería con dos sedes (Parque Chas y Villa Urquiza).
La página de inicio es una sola página larga con secciones: **Nosotros** (la marca y las sedes con
su mapa), **Servicios**, **El equipo** (carrusel de barberos), **Turnos** (reserva online) y
**Contacto**. Además tiene una **Community**: un espacio donde los clientes registrados comparten
fotos de sus cortes, las comentan, guardan las que les gustan y se las envían a otros usuarios.
El sistema incluye un **panel de administración** para que el dueño del sitio gestione turnos,
usuarios, categorías, publicaciones, servicios y barberos.

El sistema tiene dos partes, como pide el enunciado:

- **Parte 1 — Community:** los usuarios registrados suben publicaciones (foto, título, descripción
  y categoría), comentan, guardan publicaciones y **comparten una publicación con uno o más usuarios**
  que buscan por nombre o @usuario. Cada usuario ve en su perfil sus publicaciones, las guardadas
  y las que le compartieron.
- **Parte 2 — Panel de administración:** un usuario con rol `admin` tiene el ABM completo (alta,
  baja y modificación) de **usuarios**, **categorías**, **publicaciones** y **servicios** (los estilos
  de corte que ofrece la barbería), y además administra la agenda de **turnos** y los **barberos**
  con sus horarios.

Además, cualquier visitante puede **reservar un turno**: elige sede, barbero (o "Sin preferencia"),
servicio (opcional), día y horario. Para confirmar hace falta tener cuenta, y cada usuario ve y
cancela sus turnos desde su perfil.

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
- **Turnos:** el servidor calcula los horarios libres de cada barbero según su horario de ese día
  (sede, primer y último turno), los días que abre el local, el horario de almuerzo y la duración
  del servicio (30 minutos si no se eligió ninguno). Antes de guardar un turno vuelve a revisar que
  el horario siga libre, para que dos personas no reserven el mismo.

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
| Google Maps (mapa embebido) | Mapa de cada sede en la sección Nosotros, con un `<iframe>` | https://www.google.com/maps |

Las herramientas de desarrollo (ESLint y el plugin de React para Vite) vienen con la plantilla de Vite
y figuran en `frontend/package.json`.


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

- **Sin cuenta:** se puede recorrer la página de inicio, ver la Community y el detalle de cada
  publicación, y armar un turno (para confirmarlo pide iniciar sesión).
- **Reservar un turno:** en el inicio, sección **Turnos** (o botón **"Reservá"** del menú). Se elige
  la sede, el barbero o "Sin preferencia", el servicio (opcional), el día y un horario libre, y se
  confirma. El botón **"Reservar en esta sede"** de la sección Nosotros deja la sede ya elegida.
- **Con cuenta** (se crea desde "Ingresar" → "Registrate", o se usan los usuarios de prueba):
  - **Publicar:** en Community, botón **"Subir publicación"**. Se elige una foto (jpeg, png o webp),
    un título, una descripción y una categoría.
  - **Filtrar:** en Community, los botones de categoría filtran las publicaciones.
  - **Comentar y guardar:** desde el detalle de una publicación, botones **"Comentar"** y **"Guardar"**.
  - **Compartir:** en el detalle de una publicación, botón **"Compartir"**. Se busca a otro usuario
    por nombre o @usuario, se marcan uno o varios con la casilla y se confirma con
    **"Compartir con N usuario(s)"**.
  - **Editar o borrar:** el autor de una publicación ve los botones **"Editar"** y **"Borrar"** en el detalle.
  - **Mi perfil:** tiene cuatro pestañas: **Mis publicaciones**, **Guardadas**, **Compartidas conmigo**
    (acá aparece lo que otros usuarios te compartieron) y **Mis turnos** (con botón "Cancelar").
- **Administrador:** en el menú aparece **"Panel Admin"**, que tiene su propia barra con estas pestañas:
  - **Turnos:** la agenda agrupada por día, con filtros (hoy, próximos, pasados, todos, día, sede,
    barbero y búsqueda por nombre o email) y botón "Cancelar". Con **"+ Nuevo turno"** el admin carga
    un turno escribiendo el **nombre y apellido del cliente**: la persona no necesita tener cuenta
    (por ejemplo, alguien que llama por teléfono o se acerca al local).
  - **Usuarios:** alta con **"+ Nuevo usuario"**, modificación con **"Editar"** (nombre, email,
    usuario y, si se quiere, una contraseña nueva), cambio de rol (Cliente / Admin) y "Eliminar".
    El sistema no deja que un admin se borre ni se quite el rol a sí mismo.
  - **Categorías:** alta con "Nueva categoría", **"Renombrar"** y "Eliminar".
    No se puede borrar una categoría que tiene publicaciones.
  - **Publicaciones:** listado de todas las publicaciones con **"+ Nueva publicación"**, **"Editar"**
    (el admin puede editar la de cualquier usuario) y "Eliminar" (moderación).
  - **Servicios:** alta con **"+ Nuevo servicio"** (nombre, descripción, duración y precio),
    "Editar" y "Eliminar". Son los servicios que se ven en el inicio y se eligen en el turnero.
    No se puede borrar un servicio que ya tiene turnos.
  - **Barberos:** días que abre el local y horario de almuerzo; por cada barbero, si aparece en el
    turnero, si corta para almorzar y su sede y horario de cada día. También alta y baja de barberos.

## 6. Modelo de datos

Tablas principales: `users`, `posts`, `categories`, `post_comments`, `post_saves`, `post_shares`
(Community), y `services`, `barbers`, `barber_schedules`, `settings`, `appointments` (turnos).

- Un usuario tiene muchas publicaciones (`posts.user_id`).
- Una publicación pertenece a una categoría (`posts.category_id`).
- `post_shares` guarda quién compartió qué publicación con quién (`shared_by_user_id`, `shared_with_user_id`).
- `post_comments` y `post_saves` relacionan usuarios con publicaciones.
- `appointments` relaciona un barbero con un cliente y, opcionalmente, un servicio. Si el turno lo
  sacó un usuario registrado se guarda su `user_id`; si lo cargó el admin para alguien sin cuenta,
  `user_id` queda vacío y se guarda el nombre en `client_name`. `service_id` también puede quedar vacío.
- `barber_schedules` guarda, por barbero y día de la semana, en qué sede trabaja y su primer y último turno.
- `settings` tiene una sola fila con los días que abre el local y el horario de almuerzo.

Diagrama de la base (desde el Diseñador de phpMyAdmin):

![Diagrama de la base de datos](capturas/diagrama-base.png)

## 7. Capturas de pantalla

### Inicio
![Inicio](capturas/inicio.png)

### Reservar un turno
![Turnos](capturas/turnos.png)

### Community
![Community](capturas/community.png)

### Nueva publicación
![Nueva publicación](capturas/nueva-publicacion.png)

### Compartir una publicación
![Compartir](capturas/compartir.png)

### Mi perfil
![Mi perfil](capturas/perfil.png)

### Panel de administración — Turnos
![Panel de administración, turnos](capturas/admin.png)

### Panel de administración — Usuarios
![Panel de administración, usuarios](capturas/admin-usuarios.png)

### Panel de administración — Barberos
![Panel de administración, barberos](capturas/admin-barberos.png)