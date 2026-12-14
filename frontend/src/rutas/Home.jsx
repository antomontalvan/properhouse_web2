import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API } from '../config';

function Home() {
  const [servicios, setServicios] = useState([]);
  const [barberos, setBarberos] = useState([]);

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

      <div>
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
            <Link className="boton boton-reserva" to="/turnos">Reservá tu turno →</Link>
            <Link className="boton boton-borde" to="/nosotros">Ver sedes</Link>
          </div>
        </section>

        {/* SERVICIOS: vienen de la base */}
        <section className="home-seccion">
          <p className="etiqueta">02 · Servicios</p>
          <h2 className="titulo">Todo tipo de cortes.</h2>
          <ul className="lista-servicios">
            {servicios.map((s) => (
              <li key={s.id}>
                <span className="servicio-nombre">{s.name}</span>
                <span className="servicio-desc">{s.description}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* STAFF: viene de la base */}
        <section className="home-seccion">
          <p className="etiqueta">03 · Staff</p>
          <h2 className="titulo">El equipo.</h2>
          <div className="grilla-staff">
            {barberos.map((b) => (
              <div key={b.id} className="staff-card">
                <img src={`${API}${b.photo}`} alt={b.name} />
                <p className="servicio-nombre">{b.name}</p>
                <p className="etiqueta">{b.username}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* FRASE DE CULTURA */}
      <section className="cultura ancho-completo" style={{ backgroundImage: `url(${API}/images/cultura.png)` }}>
        <p className="marca">VENÍ POR EL CORTE. QUEDATE POR LA CULTURA.</p>
      </section>
    </>
  );
}

export default Home;