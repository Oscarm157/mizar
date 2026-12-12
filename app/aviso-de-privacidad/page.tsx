import type { Metadata } from "next";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import PageHero from "@/components/site/PageHero";
import { getContact } from "@/lib/site-contact";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Cómo Mizar Credit recopila, usa y protege tus datos personales.",
  alternates: { canonical: "/aviso-de-privacidad" },
};

// Texto conservado del sitio anterior (mizar.mx/politicas-de-privacidad), con
// el nombre comercial actualizado. Las secciones "Asesor virtual" y "Cookies y
// medición" son nuevas porque el sitio ahora tiene chat y analítica con
// consentimiento.
// TODO(cliente): confirmar razón social y si el responsable sigue siendo
// "Mizar Administradora de Carteras" como persona moral.
export default async function AvisoPrivacidadPage() {
  const contact = await getContact();
  const email = contact.email;
  const site = "https://www.mizar.mx/";

  return (
    <>
      <Navbar dark />
      <main>
        <PageHero
          eyebrow="Legal"
          title="Política de privacidad"
          crumbs={[{ href: "/aviso-de-privacidad", label: "Política de privacidad" }]}
        />
        <article className="container-x py-12 lg:py-16">
          <div className="mx-auto max-w-[70ch] space-y-6 text-[1rem] leading-relaxed text-ink">
            <p>
              El sitio web {site} es propiedad de Mizar Credit, que es un controlador de datos de tus datos
              personales.
            </p>
            <p>
              Hemos adoptado esta Política de privacidad, que determina cómo procesamos la información recopilada
              por {site}, que también proporciona las razones por las que debemos recopilar ciertos datos
              personales sobre ti. Por lo tanto, debes leer esta Política de privacidad antes de usar el sitio web
              de {site}.
            </p>
            <p>Cuidamos tus datos personales y nos comprometemos a garantizar su confidencialidad y seguridad.</p>

            <H>Información personal que recopilamos</H>
            <p>
              Cuando visitas {site}, recopilamos automáticamente cierta información sobre tu dispositivo, incluida
              información sobre tu navegador web, dirección IP, zona horaria y algunas de las cookies instaladas en
              tu dispositivo. Además, a medida que navegas por el sitio, recopilamos información sobre las páginas
              web individuales o los productos que ves, qué sitios web o términos de búsqueda te remitieron al
              sitio y cómo interactúas con él. Nos referimos a esta información recopilada automáticamente como
              &quot;Información del dispositivo&quot;. Además, podemos recopilar los datos personales que nos
              proporcionas (incluidos, entre otros, nombre, apellido, dirección, información de pago, etc.)
              durante el registro para poder cumplir con el acuerdo.
            </p>

            <H>¿Por qué procesamos tus datos?</H>
            <p>
              Nuestra máxima prioridad es la seguridad de los datos del cliente y, como tal, podemos procesar solo
              los datos mínimos del usuario. La información recopilada se utiliza solo para envío de boletines,
              promociones y comunicación directa con nuestros clientes.
            </p>
            <p>
              Puedes visitar el sitio sin decirnos quién eres ni revelar ninguna información por la cual alguien
              pueda identificarte como una persona específica. Sin embargo, si deseas utilizar algunas de las
              funciones del sitio web, o deseas recibir nuestro boletín informativo o proporcionar otros detalles
              al completar un formulario, puedes proporcionarnos datos personales, como tu correo electrónico,
              nombre, apellido, ciudad de residencia, organización y número de teléfono. Puedes optar por no
              proporcionar tus datos personales, pero es posible que no puedas aprovechar algunas de las funciones
              del sitio web. Por ejemplo, no podrás recibir nuestro boletín ni contactarnos directamente desde el
              sitio web. Los usuarios que no estén seguros de qué información es obligatoria pueden ponerse en
              contacto con nosotros a través de <Mail email={email} />.
            </p>

            <H>Asesor virtual</H>
            <p>
              El sitio cuenta con un asesor virtual automatizado. Lo que escribas en la conversación, junto con los
              datos de contacto que decidas compartir, se guarda para que un asesor de Mizar Credit pueda darte
              seguimiento. No compartas en el chat información bancaria ni contraseñas.
            </p>

            <H>Cookies y medición</H>
            <p>
              Usamos cookies propias y de terceros (Google Analytics, Google Tag Manager y Meta) para medir el uso
              del sitio y mejorar nuestras campañas. Las cookies de medición y publicidad solo se activan si las
              aceptas en el aviso de cookies; puedes cambiar tu decisión en cualquier momento borrando las cookies
              de tu navegador.
            </p>

            <p>
              Nuestro sitio puede contener enlaces a otros sitios web que no son de nuestra propiedad ni están
              controlados por nosotros. Ten en cuenta que no somos responsables de dichos sitios web ni de las
              prácticas de privacidad de terceros. Te recomendamos que estés atento cuando abandones nuestro sitio
              web y leas las declaraciones de privacidad de cada sitio que pueda recopilar información personal.
            </p>

            <H>Seguridad de la información</H>
            <p>
              Aseguramos la información que proporcionas en servidores informáticos en un entorno controlado y
              seguro, protegido del acceso, uso o divulgación no autorizados. Mantenemos medidas de seguridad
              administrativas, técnicas y físicas razonables para proteger contra el acceso no autorizado, el uso,
              la modificación y la divulgación de datos personales bajo su control y custodia. Sin embargo, no se
              puede garantizar la transmisión de datos a través de Internet o redes inalámbricas.
            </p>

            <H>Divulgación legal</H>
            <p>
              Divulgaremos cualquier información que recopilemos, usemos o recibamos si así lo requiere o lo
              permite la ley, como para cumplir con una citación o un proceso legal similar, y cuando creemos de
              buena fe que la divulgación es necesaria para proteger nuestros derechos, proteger tu seguridad o la
              seguridad de los demás, investigar el fraude o responder a una solicitud del gobierno.
            </p>

            <H>Información de contacto</H>
            <p>
              Si deseas comunicarte con nosotros para comprender más sobre esta Política o deseas comunicarte con
              nosotros en relación con cualquier asunto sobre los derechos individuales y tu información personal,
              puedes enviarnos un correo electrónico a <Mail email={email} />.
            </p>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}

function Mail({ email }: { email: string }) {
  return (
    <a href={`mailto:${email}`} className="font-medium text-violet hover:text-navy">
      {email}
    </a>
  );
}

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="pt-4 font-display text-[1.25rem] font-semibold text-navy">{children}</h2>;
}
