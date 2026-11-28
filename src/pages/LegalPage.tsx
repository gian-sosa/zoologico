import { Link } from 'react-router-dom'
import { SITE } from '../shared/site'
import './LegalPage.css'

type Section = { title: string; paragraphs: string[] }

const privacy: Section[] = [
  {
    title: 'Ámbito y responsable del tratamiento',
    paragraphs: [
      `Esta política describe el tratamiento de datos a través de la plataforma web del ${SITE.name}, ubicado en ${SITE.address}. No abarca el tratamiento que realizan por su cuenta los sitios externos a los que enlazamos.`,
      'La identificación legal completa del responsable del tratamiento, el canal específico para ejercer derechos y los detalles de las transferencias internacionales deben ser confirmados por la administración. Esta información debe completarse antes de considerar definitiva la presente política. El Libro de Reclamaciones muestra, además, los datos del proveedor y el aviso de privacidad configurados para ese servicio.',
    ],
  },
  {
    title: 'Qué información se trata',
    paragraphs: [
      'La consulta de páginas públicas no requiere una cuenta. El alojamiento y las herramientas de medición pueden procesar información técnica de las solicitudes, como dirección IP, navegador, dispositivo, páginas consultadas y datos de rendimiento, según la configuración de cada servicio.',
      'Mesa de Partes solicita nombres, correo, tipo de documento, asunto, contenido y autorización. La institución, el teléfono, el número de documento y el PDF adjunto son opcionales. Evita incluir información sensible o datos de terceros que no sean necesarios para tu presentación.',
      'El Libro de Reclamaciones recoge la identidad y el domicilio del consumidor, los datos del producto o servicio, el detalle y pedido y el medio de respuesta. Cuando corresponde, solicita datos de un padre o representante del menor. Los campos obligatorios y opcionales dependen del caso y se indican en el formulario.',
      'Para el acceso del personal se utiliza Google mediante Supabase Auth. Se tratan los datos de identificación proporcionados durante el acceso, la sesión, la membresía y el rol. Esta plataforma no solicita que escribas tu contraseña de Google en sus formularios.',
    ],
  },
  {
    title: 'Para qué se utiliza',
    paragraphs: [
      'Los datos de trámites se utilizan para registrar, revisar y atender la presentación y, cuando corresponda, contactar al remitente. Los datos de reclamaciones se utilizan para registrar la hoja, entregar su copia cuando el servicio esté configurado, atenderla y cumplir las obligaciones aplicables.',
      'Los datos de sesión permiten verificar identidad y permisos. Los datos técnicos ayudan a operar, proteger y evaluar el rendimiento de la plataforma. Los perfiles de trabajadores y sus fotografías se muestran públicamente en Nosotros cuando son publicados por el personal autorizado.',
      'La administración debe confirmar y documentar la base jurídica aplicable a cada tratamiento. El consentimiento de un formulario no sustituye las demás obligaciones de información ni se interpreta como una autorización general para usos distintos.',
    ],
  },
  {
    title: 'Servicios utilizados y acceso a la información',
    paragraphs: [
      'La plataforma utiliza Vercel para alojamiento y funciones, Supabase para datos, autenticación y archivos, Google para el acceso del personal y, cuando está configurado, Resend para comunicaciones del Libro de Reclamaciones. También integra Vercel Analytics y Speed Insights para medición de uso y rendimiento.',
      'Los documentos y reclamaciones están destinados al personal autorizado, no a su publicación en el sitio. Se aplican controles de acceso y validaciones; ninguna plataforma puede garantizar la ausencia absoluta de incidentes.',
      'El contenido de YouTube y los enlaces a Facebook o Google Maps pueden implicar tratamiento por esos proveedores cuando se utilizan. Sus propias políticas son aplicables. La administración debe verificar las ubicaciones de procesamiento, transferencias y condiciones contractuales de los proveedores.',
    ],
  },
  {
    title: 'Almacenamiento local y conservación',
    paragraphs: [
      'El navegador puede conservar información de sesión y datos técnicos necesarios para la navegación. La plataforma también utiliza caché temporal del catálogo público; esta caché no está destinada a almacenar documentos privados ni hojas de reclamación.',
      'Las hojas del Libro de Reclamaciones se conservan conforme a las obligaciones legales aplicables, incluida la conservación mínima de dos años. Los periodos para expedientes, archivos, sesiones y registros técnicos deben ser definidos por la administración según su finalidad y obligaciones; esta página no establece un plazo único ni una eliminación automática.',
    ],
  },
  {
    title: 'Derechos y solicitudes',
    paragraphs: [
      'La Ley N.° 29733, Ley de Protección de Datos Personales, y su Reglamento aprobado por D. S. N.° 016-2024-JUS regulan el tratamiento y los derechos que correspondan, incluidos acceso, rectificación, cancelación y oposición.',
      `Para solicitar orientación sobre el canal de atención de datos personales puedes presentar una comunicación por Mesa de Partes o acudir al establecimiento en ${SITE.address}. No envíes contraseñas ni documentación de identidad innecesaria. La atención puede requerir verificar tu identidad y considerar obligaciones legales de conservación.`,
      'Cuando el Libro de Reclamaciones muestre un contacto de privacidad, podrás utilizarlo para las solicitudes correspondientes. La administración debe habilitar y publicar un canal específico de derechos y sus instrucciones de atención.',
    ],
  },
  {
    title: 'Cambios en esta política',
    paragraphs: [
      'Las modificaciones se publicarán en esta página. Un cambio de texto no constituye por sí solo consentimiento para nuevas finalidades ni limita los derechos que reconozca la normativa.',
    ],
  },
]

const terms: Section[] = [
  {
    title: 'Objeto y alcance',
    paragraphs: [
      `La plataforma del ${SITE.name} permite consultar información del zoológico, explorar fichas educativas y utilizar los canales digitales disponibles. Estas condiciones se refieren al uso del sitio y no sustituyen las normas de visita al establecimiento ni los derechos reconocidos por ley.`,
      'La plataforma informa sobre tarifas y horarios, pero no ofrece compra de entradas, reservas ni pagos en línea. Presentar una solicitud de visita educativa no equivale a una reserva confirmada.',
    ],
  },
  {
    title: 'Uso adecuado de la plataforma',
    paragraphs: [
      'Utiliza los formularios para su finalidad y proporciona información pertinente y veraz. No envíes archivos maliciosos, contenido ilícito, contraseñas, datos bancarios ni información de terceros sin justificación.',
      'No intentes eludir los controles de acceso, suplantar identidades, alterar información ajena o afectar la disponibilidad del servicio. Las pruebas de seguridad y carga requieren autorización previa y un alcance acordado.',
    ],
  },
  {
    title: 'Información pública y contenido educativo',
    paragraphs: [
      'Los horarios, tarifas, disponibilidad de especies y condiciones de visita pueden actualizarse. Revisa la información vigente antes de acudir y consulta al establecimiento si necesitas confirmar una condición particular.',
      'Las fichas de fauna tienen finalidad informativa y educativa. Deben respetarse los avisos de identificación pendiente y de imágenes o audios provisionales; estos recursos no deben interpretarse como una identificación científica confirmada.',
    ],
  },
  {
    title: 'Mesa de Partes',
    paragraphs: [
      'El formulario permite presentar documentos con un PDF opcional de hasta 3 MB. Completa los campos requeridos y revisa el contenido antes de enviarlo.',
      'La recepción se confirma cuando aparece el código de registro. Conserva ese código: acredita recepción, no aprobación ni resolución favorable. No se envía un correo automático de confirmación por este canal. Si no se confirma el registro, revisa el mensaje mostrado antes de repetir la operación.',
    ],
  },
  {
    title: 'Libro de Reclamaciones',
    paragraphs: [
      'Registrar un reclamo o queja es gratuito y no requiere una cuenta ni un pago previo. El registro queda confirmado al emitirse la hoja con su código; podrás imprimirla o guardarla como PDF. La entrega de la copia por correo se informa por separado y un correo pendiente no invalida una hoja ya registrada.',
      'El plazo máximo de respuesta es de 15 días hábiles improrrogables, conforme a la normativa aplicable. El registro no impide acudir a otras vías de solución ni constituye requisito previo para denunciar ante Indecopi. Si el canal virtual no está habilitado, contacta al establecimiento para solicitar un medio alternativo.',
    ],
  },
  {
    title: 'Acceso del personal',
    paragraphs: [
      'El acceso interno utiliza una cuenta institucional de Google y una autorización adicional por membresía y rol. Poseer una cuenta institucional no concede permisos automáticamente.',
      'El personal debe utilizar únicamente las funciones autorizadas, proteger su sesión y cerrarla en equipos compartidos. Las altas, cambios y revocaciones se realizan conforme a los niveles de autorización del sistema.',
    ],
  },
  {
    title: 'Contenido, enlaces y disponibilidad',
    paragraphs: [
      'Los textos, fotografías, ilustraciones y otros recursos pueden estar sujetos a derechos de sus respectivos titulares. Su consulta no concede una licencia general de reproducción o explotación; verifica la autorización correspondiente antes de reutilizarlos.',
      'Los enlaces externos se ofrecen como referencia y están sujetos a las condiciones de sus proveedores. El servicio puede presentar interrupciones o mantenimiento; no se garantiza disponibilidad ininterrumpida. Esto no excluye responsabilidades ni limita derechos que legalmente correspondan al usuario.',
    ],
  },
  {
    title: 'Privacidad, consultas y actualizaciones',
    paragraphs: [
      'El tratamiento de información personal se explica en la Política de Privacidad y en los avisos específicos de cada formulario. Estas condiciones no constituyen una autorización adicional para tratar datos.',
      `Para consultas sobre el uso del sitio puedes utilizar Mesa de Partes o acudir al establecimiento en ${SITE.address}. Las actualizaciones de estas condiciones se publicarán en esta página sin efecto retroactivo sobre derechos ya adquiridos.`,
    ],
  },
]

export default function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const isPrivacy = kind === 'privacy'
  const title = isPrivacy ? 'Política de Privacidad' : 'Condiciones de Servicio'
  const sections = isPrivacy ? privacy : terms
  return (
    <main className="legal-page">
      <div className="inner-container">
        <header className="legal-heading">
          <h1>{title}</h1>
          <p>{isPrivacy
            ? 'Qué información se utiliza, con qué finalidad y cómo solicitar atención sobre tus datos personales.'
            : 'Información para utilizar los contenidos, trámites y canales digitales del zoológico.'}</p>
        </header>
        {isPrivacy && <p className="legal-review-note">Información pendiente de validación institucional: responsable legal, canal específico de derechos, periodos de conservación y condiciones de transferencias. Esta página no reemplaza los avisos particulares de los formularios.</p>}
        <div className="legal-layout">
          <nav aria-label={`Contenido de ${title}`} className="legal-index">
            <h2>En esta página</h2>
            <ul>{sections.map((section, index) => <li key={section.title}><a href={`#legal-section-${index}`}>{section.title}</a></li>)}</ul>
          </nav>
          <article aria-label={title} className="legal-content">
            {sections.map((section, index) => <section key={section.title} aria-labelledby={`legal-section-${index}`}>
              <h2 id={`legal-section-${index}`}>{section.title}</h2>
              {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            </section>)}
            <nav className="legal-related" aria-label="Información relacionada">
              <Link to={isPrivacy ? '/condiciones-de-servicio' : '/politica-de-privacidad'}>{isPrivacy ? 'Condiciones de Servicio' : 'Política de Privacidad'}</Link>
              <Link to="/mesadepartes">Mesa de Partes</Link>
              <Link to="/libro-de-reclamaciones">Libro de Reclamaciones</Link>
            </nav>
          </article>
        </div>
      </div>
    </main>
  )
}
