import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API } from '../config';

function Admin() {
  // Sacamos el token del store de Redux (lo guardó el login)
  const { token } = useSelector((state) => state.auth);

  // Los tres estados de cualquier pedido al servidor
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // Se ejecuta al entrar a la página (y si cambia el token)
  useEffect(() => {
    const cargar = async () => {
      try { //await espera la respuesta del servidor , si algo falla o esta caido se ejecuta el catch. 
        const response = await axios.get(`${API}/admin/users`, {
          headers: { Authorization: `Bearer ${token}` }, // sin esto el server responde 401
        });
        setUsuarios(response.data); // el array de usuarios que devuelve el backend
      } catch (err) {
        // Si el server mandó un mensaje de error lo mostramos; si no, uno genérico
        setError(err.response?.data?.error || 'No se pudieron cargar los usuarios');
      } finally {
        setCargando(false); // pase lo que pase, terminó de cargar
      }
    };
    cargar();
  }, [token]);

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
          </tr>
        </thead>
        <tbody>
          {usuarios.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>@{u.username}</td>
              <td>{u.role}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Admin;