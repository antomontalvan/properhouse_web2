import { API } from '../config';

// Sección "Nosotros" de la Home: la marca, las fotos del Pompadour y las dos sedes.
// No pide nada al backend: el contenido es fijo (solo las fotos salen de backend/public/images).

const RETRATOS = [
  { archivo: 'retrato-frente.jpg', vista: 'Frente' },
  { archivo: 'retrato-nuca.jpg', vista: 'Nuca' },
  { archivo: 'retrato-perfil.jpg', vista: 'Perfil' },
];

const SEDES = [
  {
    numero: '01',
    nombre: 'Parque Chas',
    direccion: 'Av. de los Incas 4573, CABA',
    telefono: '+54 9 11 3068-1320',
  },
  {
    numero: '02',
    nombre: 'Villa Urquiza',
    direccion: 'Av. Juramento 5273, CABA',
    telefono: '+54 9 11 3207-0838',
  },
];

// ¿Está abierto ahora? Martes a sábado de 10 a 20 hs
function estaAbierto() {
  const ahora = new Date();
  const dia = ahora.getDay(); // 0 = domingo ... 6 = sábado
  const hora = ahora.getHours();
  return dia >= 2 && hora >= 10 && hora < 20;
}

// onReservar viene de la Home: le avisa qué sede eligió para que el turnero la deje seleccionada
function Nosotros({ onReservar }) {
  const abierto = estaAbierto();

  return (
    <>
      {/* LA MARCA */}
      <p className="etiqueta">Nosotros</p>
      <h2 className="titulo">Más que una barbería, una identidad.</h2>

      <div className="nosotros-marca">
        <p className="nosotros-lema">
          Barbería.<br />Cultura.<br />Estilo.
        </p>
        <div>
          <p className="nosotros-texto">
            En Proper House Studio entendemos que un buen corte va más allá de la imagen:
            es una cuestión de estilo, identidad y atención al detalle.
          </p>
          <p className="home-bajada">
            Desde 2019 construimos una marca que combina barbería, cultura y estilo, respetando
            nuestra esencia y adaptándonos a distintas formas de expresión. Un servicio
            personalizado que se adapta a cada persona, su estilo y sus preferencias.
          </p>
          <div className="nosotros-valores">
            <div>
              <p className="etiqueta">Precisión</p>
              <p>Técnica y experiencia</p>
            </div>
            <div>
              <p className="etiqueta">Asesoría</p>
              <p>Según tus facciones</p>
            </div>
            <div>
              <p className="etiqueta">Seguimiento</p>
              <p>Tu imagen, siempre al día</p>
            </div>
          </div>
        </div>
      </div>

      {/* POMPADOUR: tres fotos en B/N que se ponen en color con el mouse */}
      <div className="grilla-retratos">
        {RETRATOS.map((r) => (
          <figure key={r.archivo} className="retrato">
            <div className="retrato-foto">
              <img src={`${API}/images/${r.archivo}`} alt={`Pompadour de ${r.vista.toLowerCase()}`} />
              {r.vista === 'Nuca' && <span className="retrato-sello">Cliente PH</span>}
            </div>
            <figcaption className="post-meta">
              <span>Pompadour</span>
              <span>{r.vista}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      {/* SEDES */}
      <div id="sedes" className="sedes">
        <h2 className="titulo">Dos casas en CABA.</h2>
        <div className="grilla-sedes">
          {SEDES.map((s) => (
            <article key={s.nombre} className="sede-card">
              {/* Mapa de Google embebido: es un iframe común de HTML, no necesita librerías */}
              <iframe
                className="sede-mapa"
                title={`Mapa ${s.nombre}`}
                src={`https://maps.google.com/maps?q=${encodeURIComponent(s.direccion)}&z=15&output=embed`}
                loading="lazy"
              />
              <div className="sede-info">
                <div className="post-meta">
                  <span>{abierto ? '● Abierto · hasta las 20 hs' : '○ Cerrado · abre mar a sáb 10 hs'}</span>
                  <span>Sede {s.numero}</span>
                </div>
                <h3 className="sede-nombre">{s.nombre}</h3>
                <dl className="sede-datos">
                  <dt className="etiqueta">Dirección</dt>
                  <dd>{s.direccion}</dd>
                  <dt className="etiqueta">Horario</dt>
                  <dd>
                    Martes a sábado · 10 a 20 hs
                    <small>Domingos y lunes cerrado</small>
                  </dd>
                  <dt className="etiqueta">Turnos</dt>
                  <dd>{s.telefono}</dd>
                </dl>
                <div className="home-botones">
                  <a className="boton boton-reserva" href="#turnos" onClick={() => onReservar(s.nombre)}>
                    Reservar en {s.nombre} ↗
                  </a>
                  <a
                    className="boton boton-borde"
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.direccion)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Cómo llegar
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}

export default Nosotros;
