import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { logout } from '../store/slices/authSlice';
import AdminTurnos from '../partes/admin/AdminTurnos';
import AdminUsuarios from '../partes/admin/AdminUsuarios';
import AdminCategorias from '../partes/admin/AdminCategorias';
import AdminPublicaciones from '../partes/admin/AdminPublicaciones';
import AdminBarberos from '../partes/admin/AdminBarberos';
import AdminServicios from '../partes/admin/AdminServicios';

// Pestañas del panel: cada una es un componente aparte (carpeta partes/admin)
const PESTANAS = [
  { clave: 'turnos', texto: 'Turnos' },
  { clave: 'usuarios', texto: 'Usuarios' },
  { clave: 'categorias', texto: 'Categorías' },
  { clave: 'publicaciones', texto: 'Publicaciones' },
  { clave: 'servicios', texto: 'Servicios' },
  { clave: 'barberos', texto: 'Barberos' },
];

function Admin() {
  const [pestana, setPestana] = useState('turnos');
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const salir = () => {
    dispatch(logout());
    navigate('/');
  };

  return (
    <div className="admin ancho-completo">
      {/* Barra propia del panel (el header del sitio se oculta en /admin) */}
      <header className="admin-barra">
        <span className="header-marca">
          PROPER HOUSE <span className="admin-sello">Admin</span>
        </span>

        <nav className="admin-pestanas">
          {PESTANAS.map((p) => (
            <button
              key={p.clave}
              className={pestana === p.clave ? 'activa' : ''}
              onClick={() => setPestana(p.clave)}
            >
              {p.texto}
            </button>
          ))}
        </nav>

        <div className="header-acciones">
          <Link className="link-subrayado" to="/">Ver sitio ↗</Link>
          <button className="boton boton-borde" onClick={salir}>Salir</button>
        </div>
      </header>

      <div className="admin-contenido">
        {pestana === 'turnos' && <AdminTurnos />}
        {pestana === 'usuarios' && <AdminUsuarios />}
        {pestana === 'categorias' && <AdminCategorias />}
        {pestana === 'publicaciones' && <AdminPublicaciones />}
        {pestana === 'servicios' && <AdminServicios />}
        {pestana === 'barberos' && <AdminBarberos />}
      </div>
    </div>
  );
}

export default Admin;
