import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API } from '../config';

function Admin() {
  // Sacamos el token del store de Redux (lo guardó el login)
  const { token } = useSelector((state) => state.auth);

  // Estados
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [nuevaCategoria, setNuevaCategoria] = useState('');
  const [posts, setPosts] = useState([]);

  // Se ejecuta al entrar a la página (y si cambia el token)
  useEffect(() => {
    const cargar = async () => {
      try { //await espera la respuesta del servidor , si algo falla o esta caido se ejecuta el catch. 
        const response = await axios.get(`${API}/admin/users`, {
          headers: { Authorization: `Bearer ${token}` }, // sin esto el server responde 401
        });
        setUsuarios(response.data); // el array de usuarios que devuelve el backend
        const resCat = await axios.get(`${API}/categories`);
        setCategorias(resCat.data);
        const resPosts = await axios.get(`${API}/posts`);
        setPosts(resPosts.data);
      } catch (err) {
        // Si el server mandó un mensaje de error lo mostramos; si no, uno genérico
        setError(err.response?.data?.error || 'No se pudieron cargar los usuarios');
      } finally {
        setCargando(false); // pase lo que pase, terminó de cargar
      }
    };
    cargar();
  }, [token]);


  const eliminarUsuario = async (id) => {
  // Pedimos confirmación: borrar no se puede deshacer
  if (!window.confirm('¿Seguro que querés eliminar este usuario?')) return;

  try {
    await axios.delete(`${API}/admin/users/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    // Sacamos al usuario de la lista sin volver a pedirla al servidor
    setUsuarios(usuarios.filter((u) => u.id !== id));
  } catch (err) {
    alert(err.response?.data?.error || 'No se pudo eliminar el usuario');
  }
};

  const cambiarRol = async (usuario, nuevoRol) => {
    try {
      // El PATCH del backend exige name, email, username y role:
      // mandamos los datos del usuario con el rol nuevo
      await axios.patch(
        `${API}/admin/users/${usuario.id}`,
        { name: usuario.name, email: usuario.email, username: usuario.username, role: nuevoRol },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Reemplazamos solo ese usuario en la lista
      setUsuarios(usuarios.map((u) => (u.id === usuario.id ? { ...u, role: nuevoRol } : u)));
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo cambiar el rol');
    }
  };

  const crearCategoria = async (e) => {
    e.preventDefault(); // evita que el form recargue la página
    try {
      const res = await axios.post(
        `${API}/admin/categories`,
        { name: nuevaCategoria },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCategorias([...categorias, { id: res.data.id, name: nuevaCategoria.trim() }]);
      setNuevaCategoria(''); // limpiamos el input
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo crear la categoría');
    }
  };

  const eliminarCategoria = async (id) => {
    if (!window.confirm('¿Eliminar esta categoría?')) return;
    try {
      await axios.delete(`${API}/admin/categories/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCategorias(categorias.filter((c) => c.id !== id));
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo eliminar la categoría');
    }
  };

  const eliminarPost = async (id) => {
    if (!window.confirm('¿Eliminar esta publicación?')) return;
    try {
      await axios.delete(`${API}/posts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts(posts.filter((p) => p.id !== id));
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo eliminar la publicación');
    }
  };

  // Mostrarlo. Primero los casos "especiales" y después la tabla
  if (cargando) return <p>Cargando...</p>;
  if (error) return <p>{error}</p>;

  return (
    <div>
      <h1 className="titulo">Panel de Administración</h1>

      <h2>Usuarios</h2>
      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Email</th>
            <th>Usuario</th>
            <th>Rol</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {usuarios.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>{u.username}</td>
              <td>
                <select value={u.role} onChange={(e) => cambiarRol(u, e.target.value)}>
                  <option value="client">Cliente</option>
                  <option value="admin">Admin</option>
                </select>
              </td>
              <td><button onClick={() => eliminarUsuario(u.id)}>Eliminar</button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Categorías</h2>
      <form onSubmit={crearCategoria}>
        <input
          value={nuevaCategoria}
          onChange={(e) => setNuevaCategoria(e.target.value)}
          placeholder="Nueva categoría"
        />
        <button type="submit">Agregar</button>
      </form>
      <ul>
        {categorias.map((c) => (
          <li key={c.id}>
            {c.name} <button onClick={() => eliminarCategoria(c.id)}>Eliminar</button>
          </li>
        ))}
      </ul>

      <h2>Publicaciones</h2>
      <ul>
        {posts.map((p) => (
          <li key={p.id}>
            {p.title} — {p.autor} ({p.username})
            <button onClick={() => eliminarPost(p.id)}>Eliminar</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Admin;