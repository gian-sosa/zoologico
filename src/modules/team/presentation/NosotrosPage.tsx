import { useTeam } from '../application/useTeam'
import TeamPhoto from './TeamPhoto'
import '../../../styles/discovery-pages.css'
import './Team.css'

export default function NosotrosPage() {
  const { members, loading, error, refresh } = useTeam()
  return (
    <main className="discovery-page team-page">
      <header className="discovery-intro team-intro">
        <div className="discovery-container team-intro-container">
          <div className="team-intro-kicker">
            <span className="team-kicker-dot" aria-hidden="true" />
            <span>Compromiso y Vocación · UNSCH</span>
          </div>
          <h1>
            Nosotros.
            <br />
            <span>El equipo de La Totorilla.</span>
          </h1>
          <p className="team-intro-lead">
            Conoce a las personas dedicadas al cuidado, bienestar, nutrición y conservación de la fauna silvestre en nuestro zoológico.
          </p>
          <div className="team-intro-pills" role="group" aria-label="Aspectos del equipo">
            <span className="team-pill">
              <span className="team-pill-dot" aria-hidden="true" />
              <span>Equipo profesional activo</span>
            </span>
            <span className="team-pill">
              <span>🌿 Facultad de Ciencias Biológicas</span>
            </span>
            <span className="team-pill">
              <span>🐾 Cuidado y conservación</span>
            </span>
          </div>
        </div>
      </header>
      <section
        className="discovery-container discovery-content"
        aria-label="Trabajadores del zoológico"
        aria-busy={loading}
      >
        {loading ? (
          <div role="status" className="team-loading">
            <span className="team-loading-spinner" aria-hidden="true" />
            <p>Cargando nuestro equipo…</p>
          </div>
        ) : error ? (
          <div className="discovery-feedback discovery-feedback--error">
            <p role="alert">{error}</p>
            <button type="button" onClick={refresh} className="discovery-link">
              Volver a intentar
            </button>
          </div>
        ) : members.length === 0 ? (
          <div className="team-empty">
            <h2>Nuestro equipo, muy pronto.</h2>
            <p>Pronto podrás conocer aquí a los trabajadores de La Totorilla.</p>
          </div>
        ) : (
          <ul className="team-grid">
            {members.map((member) => (
              <li key={member.id} className="team-item">
                <article className="team-profile">
                  <div className="team-photo-frame">
                    <TeamPhoto key={member.foto_path} path={member.foto_path} name={member.nombre} />
                  </div>
                  <div className="team-profile-copy">
                    <div className="team-meta">
                      <span className="team-occupation">{member.ocupacion}</span>
                      <h2 className="team-name">{member.nombre}</h2>
                    </div>

                    <div className="team-biography-container">
                      <svg
                        className="team-quote-mark"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
                      </svg>
                      <p className="team-biography">{member.biografia}</p>
                    </div>

                    <div className="team-card-footer">
                      <span className="team-footer-pill">
                        <span className="team-footer-dot" aria-hidden="true" />
                        Labor en La Totorilla
                      </span>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
