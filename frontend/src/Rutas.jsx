import { Routes, Route } from 'react-router-dom';
import RutaProtegida from './partes/RutaProtegida';
import Home from './rutas/Home';
import Nosotros from './rutas/Nosotros';
import Community from './rutas/Community';
import NuevoPost from './rutas/NuevoPost';
import PostDetalle from './rutas/PostDetalle';
import EditarPost from './rutas/EditarPost';
import Perfil from './rutas/Perfil';
import Turnos from './rutas/Turnos';
import Login from './rutas/Login';
import Registro from './rutas/Registro';
import Admin from './rutas/Admin';

function Rutas() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="nosotros" element={<Nosotros />} />
      <Route path="community" element={<Community />} />
      <Route path="community/nueva" element={<RutaProtegida><NuevoPost /></RutaProtegida>} />
      <Route path="community/:id" element={<PostDetalle />} />
      <Route path="community/:id/editar" element={<RutaProtegida><EditarPost /></RutaProtegida>} />
      <Route path="perfil" element={<RutaProtegida><Perfil /></RutaProtegida>} />
      <Route path="turnos" element={<Turnos />} />
      <Route path="login" element={<Login />} />
      <Route path="registro" element={<Registro />} />
      <Route path="admin" element={<RutaProtegida soloAdmin><Admin /></RutaProtegida>}  />
    </Routes>
  );
}

export default Rutas;