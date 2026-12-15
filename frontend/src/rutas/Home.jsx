import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { API } from '../config';
import Nosotros from './Nosotros';
import Turnos from './Turnos';
import Contacto from '../partes/Contacto';

// Palabras de la tira negra que se mueve
const PALABRAS_TIRA = ['Fades', 'Cortes clásicos', 'Tijera', 'Navaja', 'Cejas', 'Afeitado tradicional', 'Asesoramiento'];

function Home() {
  const [servicios, setServicios] = useState([]);
  const [barberos, setBarberos] = useState([]);
  // La sede del turnero vive acá (en el padre) porque la usan dos secciones:
  // Nosotros la cambia con "Reservar en..." y Turnos la muestra elegida
  const [sedeTurno, setSedeTurno] = useState('');
  // Carrusel del staff: "indice" es el primer barbero que se ve
  const [indice, setIndice] = useState(0);
  const location = useLocation();

  // Al entrar a la página pedimos servicios y barberos (rutas públicas, sin token)
  useEffect(() => {
    const cargar = async () => {
      try {
        const resServicios = await axios.get(`${API}/services`);
        setServicios(resServicios.data);
        const resBarberos = await axios.get(`${API}/barbers`);
        setBarberos(resBarberos.data);
      } catch (err) {
        console.error(err); // si el backend está apagado, la Home se ve igual pero sin listas
      }
    };
    cargar();
  }, []); // [] = solo al montar

  // Links del menú como "/#turnos": cuando la dirección trae un #, bajamos hasta esa sección.
  // También se repite cuando llegan servicios y barberos, porque al cargarse la página se alarga.
  useEffect(() => {
    if (!location.hash) return;
    const seccion = document.getElementById(location.hash.slice(1)); // '#turnos' -> 'turnos'
    if (seccion) seccion.scrollIntoView();
  }, [location, servicios, barberos]);

  // Cuántos barberos entran a la vez: 3 en compu, 1 en celular (mismo corte que el CSS)
  const porVista = window.innerWidth <= 768 ? 1 : 3;
  const ultimoIndice = Math.max(0, barberos.length - porVista);

  return (
    <>
      {/* HERO: la foto ocupa todo el ancho y el alto se ajusta solo */}
      <section className="hero ancho-completo">
        <img className="hero-imagen" src={`${API}/images/hero.PNG`} alt="Proper House" />
        <p className="hero-since">since 2019</p>
        <img className="hero-logo" src={`${API}/images/logoNegro.png`} alt="Logo PH" />
      </section>

      {/* DATOS: tres etiquetas en una fila, debajo de la foto */}
      <div className="hero-datos">
        <span>Barbería · Estilo · Identidad</span>
        <span>Parque Chas · Villa Urquiza</span>
        <span>Mar a sáb · 10 a 20 hs</span>
      </div>

      {/* PRESENTACIÓN */}
      <section className="home-intro">
        <div>
          <h1 className="titulo">Barbería en Parque Chas y Villa Urquiza, CABA.</h1>
          <p className="home-bajada">
            Técnicas clásicas y contemporáneas, asesoramiento personalizado y atención al detalle.
            Con turno o por orden de llegada.
          </p>
        </div>
        <div className="home-botones">
          <a className="boton boton-reserva" href="#turnos">Reservá tu turno →</a>
          <a className="boton boton-borde" href="#sedes">Ver sedes</a>
        </div>
      </section>

      {/* TIRA EN MOVIMIENTO: la lista va dos veces seguidas; la animación de CSS la corre
          la mitad de su largo y vuelve a empezar, así parece que no se termina nunca */}
      <div className="tira-movil ancho-completo">
        <div className="tira-movil-pista">
          {[...PALABRAS_TIRA, ...PALABRAS_TIRA].map((palabra, i) => (
            <span key={i}>{palabra} -</span>
          ))}
        </div>
      </div>

      {/* NOSOTROS: la marca, el Pompadour y las sedes */}
      <section id="nosotros" className="home-seccion">
        <Nosotros onReservar={setSedeTurno} />
      </section>

      {/* SERVICIOS: vienen de la base, solo informativos */}
      <section id="servicios" className="home-seccion">
        <div className="seccion-cabecera">
          <div>
            <p className="etiqueta">Servicios</p>
            <h2 className="titulo">Todo tipo de cortes.</h2>
          </div>
          <a className="link-subrayado" href="#turnos">Reservá →</a>
        </div>
        <ul className="lista-servicios tabla-servicios">
          {servicios.map((s, i) => (
            <li key={s.id}>
              <span className="servicio-numero">{String(i + 1).padStart(2, '0')}</span>
              <span className="servicio-nombre">{s.name}</span>
              <span className="servicio-desc">{s.description}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* STAFF: viene de la base. Carrusel: una sola fila que se corre con las flechas */}
      <section id="staff" className="home-seccion">
        <div className="seccion-cabecera">
          <div>
            <p className="etiqueta">Staff</p>
            <h2 className="titulo">El equipo.</h2>
          </div>
          <div className="carrusel-flechas">
            <button onClick={() => setIndice(indice - 1)} disabled={indice === 0} aria-label="Anterior">←</button>
            <button onClick={() => setIndice(indice + 1)} disabled={indice >= ultimoIndice} aria-label="Siguiente">→</button>
          </div>
        </div>
        <div className="carrusel">
          {/* La pista se corre hacia la izquierda según el índice (la cuenta está en el CSS) */}
          <div className="carrusel-pista" style={{ '--indice': indice }}>
            {barberos.map((b) => (
              <div key={b.id} className="staff-card">
                <img src={`${API}${b.photo}`} alt={b.name} />
                <p className="servicio-nombre">{b.name}</p>
                <p className="etiqueta">{b.username}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TURNOS: el mismo componente de antes, ahora como sección de la Home */}
      <section id="turnos" className="home-seccion">
        <Turnos sede={sedeTurno} setSede={setSedeTurno} />
      </section>

      {/* CONTACTO (fondo negro, todo el ancho) */}
      <Contacto />

      {/* FRASE DE CULTURA */}
      <section className="cultura ancho-completo" style={{ backgroundImage: `url(${API}/images/cultura.png)` }}>
        <p className="marca">VENÍ POR EL CORTE. QUEDATE POR LA CULTURA.</p>
      </section>
    </>
  );
}

export default Home;
