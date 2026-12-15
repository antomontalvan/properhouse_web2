import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API } from '../../config';

const VACIO = { name: '', username: '', email: '', password: '', role: 'client' };

// ABM de usuarios: alta, listado, edición (datos y rol) y baja
function AdminUsuarios() {
  const { token } = useSelector((state) => state.auth);
  const auth = { headers: { Authorization: `Bearer ${token}` } }; // sin esto el server responde 401

  const [usuarios, setUsuarios] = useState([]);
  const [error, setError] = useState(null);
  const [recarga, setRecarga] = useState(0);

  // Alta
  const [mostrarNuevo, setMostrarNuevo] = useState(false);
  const [nuevo, setNuevo] = useState(VACIO);

  // Edición: id del usuario que se está editando y una copia de sus datos
  const [editandoId, setEditandoId] = useState(null);
  const [editado, setEditado] = useState(VACIO);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await axios.get(`${API}/admin/users`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUsuarios(res.data);
      } catch (err) {
        setError(err.response?.data?.error || 'No se pudieron cargar los usuarios');
      }
    };
    cargar();
  }, [token, recarga]);

  const crear = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/admin/users`, nuevo, auth);
      setNuevo(VACIO);
      setMostrarNuevo(false);
      setError(null);
      setRecarga(recarga + 1);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo crear el usuario');
    }
  };

  const empezarEdicion = (u) => {
    setEditandoId(u.id);
    setEditado({ name: u.name, username: u.username, email: u.email, password: '', role: u.role });
  };

  const guardarEdicion = async () => {
    try {
      // Si la contraseña queda vacía, el backend no la cambia
      await axios.patch(`${API}/admin/users/${editandoId}`, editado, auth);
      setEditandoId(null);
      setError(null);
      setRecarga(recarga + 1);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el usuario');
    }
  };

  const cambiarRol = async (usuario, nuevoRol) => {
    try {
      await axios.patch(
        `${API}/admin/users/${usuario.id}`,
        { name: usuario.name, email: usuario.email, username: usuario.username, role: nuevoRol },
        auth
      );
      setUsuarios(usuarios.map((u) => (u.id === usuario.id ? { ...u, role: nuevoRol } : u)));
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo cambiar el rol');
    }
  };

  const eliminarUsuario = async (id) => {
    // Pedimos confirmación: borrar no se puede deshacer
    if (!window.confirm('¿Seguro que querés eliminar este usuario? Se borran también sus publicaciones y turnos.')) return;
    try {
      await axios.delete(`${API}/admin/users/${id}`, auth);
      setUsuarios(usuarios.filter((u) => u.id !== id));
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo eliminar el usuario');
    }
  };

  // Cambia un campo de un formulario (nuevo o editado) sin perder los demás
  const campo = (datos, setDatos, nombre) => (e) => setDatos({ ...datos, [nombre]: e.target.value });

  return (
    <>
      <div className="admin-cabecera">
        <div>
          <p className="etiqueta">Comunidad · {usuarios.length} usuarios</p>
          <h1 className="titulo">Usuarios.</h1>
        </div>
        <button className="boton boton-reserva" onClick={() => setMostrarNuevo(!mostrarNuevo)}>
          {mostrarNuevo ? 'Cerrar' : '+ Nuevo usuario'}
        </button>
      </div>

      {error && <p className="mensaje-error">{error}</p>}

      {/* ALTA */}
      {mostrarNuevo && (
        <form className="admin-caja admin-filtros" onSubmit={crear}>
          <div className="admin-campos">
            <label>Nombre<input value={nuevo.name} onChange={campo(nuevo, setNuevo, 'name')} required /></label>
            <label>Usuario<input value={nuevo.username} onChange={campo(nuevo, setNuevo, 'username')} placeholder="@usuario" required /></label>
            <label>Email<input type="email" value={nuevo.email} onChange={campo(nuevo, setNuevo, 'email')} required /></label>
            <label>Contraseña<input type="password" value={nuevo.password} onChange={campo(nuevo, setNuevo, 'password')} minLength={6} required /></label>
            <label>
              Rol
              <select value={nuevo.role} onChange={campo(nuevo, setNuevo, 'role')}>
                <option value="client">Cliente</option>
                <option value="admin">Admin</option>
              </select>
            </label>
          </div>
          <div className="admin-pie">
            <button className="boton boton-reserva" type="submit">Crear usuario</button>
          </div>
        </form>
      )}

      {/* LISTADO + EDICIÓN + BAJA */}
      <div className="admin-caja">
        <table className="admin-tabla">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Email</th>
              <th>Usuario</th>
              <th>Rol</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u) =>
              editandoId === u.id ? (
                <tr key={u.id}>
                  <td><input value={editado.name} onChange={campo(editado, setEditado, 'name')} /></td>
                  <td><input type="email" value={editado.email} onChange={campo(editado, setEditado, 'email')} /></td>
                  <td><input value={editado.username} onChange={campo(editado, setEditado, 'username')} /></td>
                  <td>
                    <input
                      type="password"
                      value={editado.password}
                      onChange={campo(editado, setEditado, 'password')}
                      placeholder="Nueva contraseña (opcional)"
                    />
                  </td>
                  <td>
                    <div className="admin-acciones">
                      <button className="boton boton-borde" onClick={() => setEditandoId(null)}>Cancelar</button>
                      <button className="boton boton-reserva" onClick={guardarEdicion}>Guardar</button>
                    </div>
                  </td>
                </tr>
              ) : (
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
                  <td>
                    <div className="admin-acciones">
                      <button className="boton boton-borde" onClick={() => empezarEdicion(u)}>Editar</button>
                      <button className="boton boton-borde" onClick={() => eliminarUsuario(u.id)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default AdminUsuarios;
