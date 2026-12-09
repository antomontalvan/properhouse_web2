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

          {user ? (
            <>
              <span className="header-usuario">{user.name}</span>
              <button onClick={salir}>Salir</button>
            </>
          ) : (
            <Link to="/login">Ingresar</Link>
          )}
        </nav>

        <Link className="boton" to="/turnos">Reservá</Link>
      </header>
    </>
  );
}

export default Header;