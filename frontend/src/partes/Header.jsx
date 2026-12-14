import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/slices/authSlice';

function Header() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const salir = () => {
    dispatch(logout());
    navigate('/');
  };

  return (
  <>
    <div className="tira">7 años. La misma casa. Más historias.</div>
    <header className="header">
      <Link className="header-marca" to="/">PROPER HOUSE</Link>

      <nav className="header-menu">
        <Link to="/nosotros">Nosotros</Link>
        <Link to="/community">Community</Link>
        <Link to="/turnos">Turnos</Link>
        {user && <Link to="/perfil">Mi perfil</Link>}
        {user?.role === 'admin' && <Link to="/admin">Panel Admin</Link>}
      </nav>

      {/* Acciones a la derecha: Reservá y, al lado, Ingresar (o el usuario + Salir) */}
      <div className="header-acciones">
        <Link className="boton boton-reserva" to="/turnos">Reservá</Link>

        {user ? (
          <>
            <span className="header-usuario">{user.name}</span>
            <button className="header-link" onClick={salir}>Salir</button>
          </>
        ) : (
          <Link className="header-link" to="/login">
            {/* Ícono de persona dibujado con SVG: un círculo (cabeza) y una curva (hombros) */}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
            </svg>
            Ingresar
          </Link>
        )}
      </div>
    </header>
  </>
);
}

export default Header;