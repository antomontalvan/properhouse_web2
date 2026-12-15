// Sección "Contacto" de la Home: redes y WhatsApp de cada sede.
// Son links comunes (<a>) porque llevan a otros sitios, no a rutas de nuestra app.

const CONTACTOS = [
  { etiqueta: 'Instagram Studio', texto: '@properhousestudio', link: 'https://www.instagram.com/properhousestudio' },
  { etiqueta: 'Instagram Store', texto: '@properhousestore', link: 'https://www.instagram.com/properhousestore' },
  { etiqueta: 'WhatsApp Parque Chas', texto: '+54 9 11 3068-1320', link: 'https://wa.me/5491130681320' },
  { etiqueta: 'WhatsApp Villa Urquiza', texto: '+54 9 11 3207-0838', link: 'https://wa.me/5491132070838' },
];

function Contacto() {
  return (
    <section id="contacto" className="contacto ancho-completo">
      <div className="contacto-contenido">
        <div>
          <p className="etiqueta">Contacto</p>
          <p className="contacto-lema">
            No rules<br />culture<br />© 2019 PH.
          </p>
        </div>

        <ul className="contacto-lista">
          {CONTACTOS.map((c) => (
            <li key={c.etiqueta}>
              <a href={c.link} target="_blank" rel="noreferrer">
                <span>
                  <span className="etiqueta">{c.etiqueta}</span>
                  <span className="contacto-dato">{c.texto}</span>
                </span>
                <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default Contacto;
