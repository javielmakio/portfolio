/* =========================================================================
   CONFIGURACIÓN DEL SITIO
   Edita aquí textos, etiquetas, avatar, fotos del collage y contacto.
   Los valores marcados con  ⚠ REEMPLAZAR  son temporales.
   ========================================================================= */
window.SITE = {
  name: 'Javier Velásquez',
  role: 'Director de arte / Estratega creativo / Diseñador gráfico',

  /* Avatar: el GIF se reproduce en loop. La versión estática se usa cuando
     el sistema pide "movimiento reducido". */
  avatar: {
    gif: 'assets/gif/avatar.gif',           // ⚠ REEMPLAZAR por tu GIF
    still: 'assets/gif/avatar-static.png',  // ⚠ REEMPLAZAR (primer frame en PNG/WebP)
    alt: 'Avatar ilustrado de Javier Velásquez'
  },

  /* Etiquetas con física del HERO. color: green | yellow | purple | orange | lime | pink | teal | red */
  tags: [
    { text: 'Art Direction',     color: 'yellow' },
    { text: 'Branding',          color: 'lime'   },
    { text: 'Motion Graphics',   color: 'green'  },
    { text: 'Creative Strategy', color: 'purple' },
    { text: 'Visual Identity',   color: 'orange' },
    { text: 'Digital Design',    color: 'pink'   },
    { text: 'Audiovisual',       color: 'teal'   },
    { text: 'Web Design',        color: 'red'    },
    { text: 'Social Media',      color: 'green'  },
    { text: 'Key Visual',        color: 'yellow' },
    { text: 'Illustration',      color: 'pink'   },
    { text: 'Rebranding',        color: 'teal'   },
    { text: 'Brand Strategy',    color: 'orange' },
    { text: 'Content Creation',  color: 'lime'   },
    { text: 'Campaigns',         color: 'purple' }
  ],

  /* En pantallas pequeñas solo se muestran los primeros N para que la pila
     no tape el nombre. Agrega lo más importante arriba en cada lista. */
  heroMobile: { tags: 8, skills: 17 },

  /* PROYECTOS DESDE BEHANCE
     1. Pon tu usuario (el de behance.net/USUARIO).
     2. Ejecuta:  node tools/behance-sync.mjs
     3. Se generan js/projects.behance.js y las imágenes en las carpetas assets/projects/behance-ID
     mode: 'append'  → tus proyectos manuales primero y luego los de Behance
           'prepend' → primero los de Behance
           'replace' → solo los de Behance (ignora js/projects.js)
           'off'     → no mostrar los de Behance */
  behance: {
    username: 'javierV',             // behance.net/javierV
    mode: 'replace',                 // solo Behance (los de js/projects.js eran temporales)
    defaultCategory: '',             // categoría si Behance no la entrega ('' = sin etiqueta)
    extra: ['https://www.behance.net/gallery/153803153/IA-Colombia'],                    // URLs de proyectos sueltos: ['https://www.behance.net/gallery/123/Nombre']
    /* Ajustes por proyecto (clave = behanceId, aparece en js/projects.behance.js):
       '123456': { category: 'Branding', color: 'pink', title: 'Otro título', client: 'Marca', year: '2024', hidden: true } */
    overrides: {
      '255442067': { tags: ['Branding', 'Identidad de marca', 'Rebranding'], client: 'Radioacktiva' },           // 01 Rebranding Radioacktiva
      '188716521': { tags: ['Estrategia', 'Producción audiovisual', 'Motion graphics'], client: 'El País' },       // 02 Un País con Contexto
      '235368017': { tags: ['Imagen', 'Social media'], client: 'Radioacktiva' },                                   // 03 Maratón del Gallo
      '101875067': { tags: ['Estrategia creativa'] },                                                            // 04 Short list Young Lions PR 2020
      '197957295': { tags: ['Estrategia', 'Imagen'], client: 'Refisal' },                                        // 05 On fire Refisal
      '169413861': { tags: ['Estrategia', 'Identidad visual'] },                                                 // 06 TaDa
      '235234011': { tags: ['Estrategia creativa y conceptual', 'Identidad de marca'], client: 'W Radio' },       // 07 W Radio
      '101879543': { tags: ['Estrategia creativa', 'Ilustración'], client: 'VISA' },                             // 08 VISA
      '235244701': { tags: ['Key visual', 'Identidad de marca'], client: 'LOS40' },                              // 09 LOS40
      '137560705': { tags: ['Ilustración', 'Social media'] },                                                    // 10 Jingle Bell Rock
      '156363365': { tags: ['Identidad visual'] },                                                               // 11 ¡Qué visaje la vida!
      '157142849': { tags: ['Estrategia creativa'] },                                                            // 12 Superstar Time Capsule
      '153803153': { tags: ['Branding', 'Identidad visual'] }                                                    // 13 IA Colombia
    }
  },

  /* CLIENTES (última sección, carrusel que rota despacio en un solo tono).
     name: nombre de la marca. logo: ruta a su logo (SVG o PNG con fondo transparente,
     por ejemplo 'assets/clients/visa.svg'). Sin logo se muestra el nombre como texto. */
  clients: {
    title: 'Marcas con las que he trabajado',
    speed: 45,                       // segundos por vuelta (más alto = más lento)
    list: [
      { name: 'Radioacktiva',      logo: 'assets/clients/radioacktiva.png' },
      { name: 'El País',           logo: 'assets/clients/el-pais.png' },
      { name: 'Caracol Radio',     logo: 'assets/clients/caracol-radio.png' },
      { name: 'LOS40',             logo: 'assets/clients/los40.png' },
      { name: 'Win Sports',        logo: 'assets/clients/win-sports.png' },
      { name: 'Tropicana',         logo: 'assets/clients/tropicana.png' },
      { name: 'Bésame',            logo: 'assets/clients/besame.png' },
      { name: 'AS',                logo: 'assets/clients/as.svg' },
      { name: 'PHD',               logo: 'assets/clients/phd.png' },
      { name: 'Prosegur',          logo: 'assets/clients/prosegur.png' },
      { name: 'América Solidaria', logo: 'assets/clients/america-solidaria.png' },
      { name: '15 Minutos',        logo: 'assets/clients/15-minutos.png' },
      { name: 'Bunny Studio',      logo: 'assets/clients/bunny-studio.png' },
      { name: 'Lotengo Marketing Lab', logo: 'assets/clients/lotengo.svg' },
      { name: 'Cliente M',         logo: 'assets/clients/cliente-m.png' },   // ⚠ pon el nombre real (texto alternativo)
      { name: 'Cliente T',         logo: 'assets/clients/cliente-t.png' }    // ⚠ pon el nombre real (texto alternativo)
    ]
  },

  /* BASURERO del hero: cuántos elementos aguanta antes de explotar.
     (no puede ser mayor que el total de etiquetas + círculos) */
  bin: { enabled: true, capacity: 10 },

  /* Círculos de HABILIDADES (misma física que las etiquetas).
     Al agarrarlos muestran el % de manejo.
     level: 0–100   ⚠ REEMPLAZAR por tus porcentajes reales (los actuales son de ejemplo)
     icon disponibles: illustrator, photoshop, aftereffects, premiere, indesign, lightroom, xd,
       creativecloud, adobe, figma, blender, cinema4d, vscode, powerpoint, canva, notion,
       camera, pen, motion, audition, acrobat, davinci, framer, webflow, wordpress,
       instagram-logo, tiktok, meta, chatgpt, miro
     color: green | yellow | purple | orange | lime | pink | teal | red */
  skills: [
    { name: 'Illustrator',    icon: 'illustrator',   level: 95, color: 'orange' },
    { name: 'Photoshop',      icon: 'photoshop',     level: 90, color: 'teal'   },
    { name: 'After Effects',  icon: 'aftereffects',  level: 85, color: 'purple' },
    { name: 'Premiere Pro',   icon: 'premiere',      level: 80, color: 'pink'   },
    { name: 'InDesign',       icon: 'indesign',      level: 80, color: 'red'    },
    { name: 'Lightroom',      icon: 'lightroom',     level: 75, color: 'teal'   },
    { name: 'Adobe XD',       icon: 'xd',            level: 70, color: 'pink'   },
    { name: 'Creative Cloud', icon: 'creativecloud', level: 90, color: 'red'    },
    { name: 'Suite Adobe',    icon: 'adobe',         level: 90, color: 'yellow' },
    { name: 'Figma',          icon: 'figma',         level: 90, color: 'green'  },
    { name: 'Blender',        icon: 'blender',       level: 60, color: 'orange' },
    { name: 'Cinema 4D',      icon: 'cinema4d',      level: 55, color: 'lime'   },
    { name: 'VS Code',        icon: 'vscode',        level: 50, color: 'teal'   },
    { name: 'PowerPoint',     icon: 'powerpoint',    level: 85, color: 'orange' },
    { name: 'Canva',          icon: 'canva',         level: 85, color: 'lime'   },
    { name: 'Fotografía',     icon: 'camera',        level: 80, color: 'yellow' },
    { name: 'Copywriting',    icon: 'pen',           level: 75, color: 'purple' },
    { name: 'Audition',       icon: 'audition',      level: 70, color: 'teal'   },
    { name: 'Acrobat',        icon: 'acrobat',       level: 85, color: 'red'    },
    { name: 'DaVinci Resolve',icon: 'davinci',       level: 60, color: 'purple' },
    { name: 'Framer',         icon: 'framer',        level: 55, color: 'pink'   },
    { name: 'Webflow',        icon: 'webflow',       level: 55, color: 'teal'   },
    { name: 'WordPress',      icon: 'wordpress',     level: 65, color: 'yellow' },
    { name: 'Instagram',      icon: 'instagram-logo',level: 90, color: 'orange' },
    { name: 'TikTok',         icon: 'tiktok',        level: 80, color: 'green'  },
    { name: 'Meta Ads',       icon: 'meta',          level: 70, color: 'lime'   },
    { name: 'ChatGPT',        icon: 'chatgpt',       level: 85, color: 'yellow' },
    { name: 'Notion',         icon: 'notion',        level: 75, color: 'pink'   },
    { name: 'Miro',           icon: 'miro',          level: 75, color: 'orange' }
  ],

  /* SOBRE MÍ — texto tomado de tu diseño de referencia. Edítalo libremente. */
  about: {
    intro: [
      'Soy director de arte con más de 5 años de experiencia en estrategia creativa, conceptualización y producción audiovisual. Me apasiona crear contenido innovador y dirigir el arte de proyectos para medios digitales y tradicionales.',
      'Desde 2019 trabajo en PRISA Media Colombia, donde lidero la estrategia gráfica y conceptual de medios como W Radio, Caracol Radio, El País, Canal 1, AS.com, Radioacktiva, Bésame, Tropicana y LOS40.'
    ],
    blocks: [
      { title: 'Dirección de arte inhouse · 2022 – hoy', text: 'En PRISA Media Colombia desarrollo branding, comerciales de TV, motion graphics, piezas digitales y estrategias publicitarias. También creo contenido para radio, diseño avisos de prensa y participo en premios de publicidad y mercadeo.' },
      { title: 'Estratega creativo · 2019 – hoy', text: 'Desarrollo propuestas comerciales creativas y diferenciales para agencias y marcas nacionales, e implemento productos y campañas de contenido digital, radial y experiencias comerciales.' },
      { title: 'Freelance', text: 'He trabajado con Lotengo Marketing Lab, Bunny Studio, PHD, ITGA Ingeniería, entre otros, desarrollando piezas digitales, revisando proyectos gráficos y creando logotipos e identidades visuales para distintas campañas.' },
      { title: 'Formación', text: 'Diseñador gráfico de la Corporación Universitaria Minuto de Dios, con diplomados en Dirección de Arte (Nogma, Escuela de Creatividad e Innovación) y en Diseño Gráfico para la Web (Corporación Universitaria Minuto de Dios).' },
      { title: 'Cuando no estoy diseñando', text: 'Normalmente me encontrarás dibujando, planeando mi próximo viaje, siguiendo los chismes de famosos (mi placer culpable).' }
    ],
    disciplines: [
      { text: 'Dirección de arte',      color: 'yellow' },
      { text: 'Branding',               color: 'lime'   },
      { text: 'Motion graphics',        color: 'green'  },
      { text: 'Estrategia creativa',    color: 'purple' },
      { text: 'Producción audiovisual', color: 'orange' },
      { text: 'Diseño web',             color: 'pink'   }
    ],
    /* Collage: x, y y w en % del contenedor; rotate en grados; depth = intensidad de parallax.
       Coloca tus fotos en assets/about/ y cambia src. */
    photos: [
      { src: 'assets/about/foto-01.webp', alt: 'Javier frente a la Torre Eiffel en París', x: 0,  y: 0,  w: 54, ratio: '896/1195', rotate: -3,  depth: 0.6, caption: '' },
      { src: 'assets/about/foto-02.webp', alt: 'Javier y su familia de espaldas frente al castillo de Disneyland París', x: 46, y: 11, w: 54, ratio: '3/4', rotate: 2.5, depth: 1.0, caption: '' },
      { src: 'assets/about/foto-03.webp', alt: 'Javier haciendo una cara graciosa en una foto editada', x: 3,  y: 50, w: 48, ratio: '1/1', rotate: -2,  depth: 0.8, caption: '' },
      { src: 'assets/about/foto-04.webp', alt: 'Javier sonriendo junto a una bebé con gafas de corazón', x: 54, y: 50, w: 42, ratio: '9/16', rotate: 3,   depth: 1.2, caption: '' }
    ]
  },

  /* CONTACTO */
  contact: {
    heading: 'Construyamos juntos',
    email: 'javier16201@gmail.com',   // se muestra en el modal y recibe los mensajes del formulario
    /* Envío del formulario:
       formService 'web3forms'  → los mensajes llegan al correo con el que creaste la clave en web3forms.com.
                                  Pega la clave en web3formsKey (es pública, está hecha para ir en el sitio).
       formService 'formsubmit' → formsubmit.co con el correo de arriba (requiere activación por correo).
       formEndpoint: URL de otro servicio (Formspree, Getform…); si se llena, tiene prioridad.
       Sin servicio configurado (o web3forms sin clave) = el formulario abre el correo del visitante
       con el mensaje ya escrito. */
    phone: '+57 312 514 5151',        // WhatsApp (se muestra en el modal y abre el chat)
    formService: 'web3forms',
    web3formsKey: 'e22a7cf9-bb46-4d88-aaf0-1494a767bc5d',   // clave pública de web3forms.com (solo permite enviarte mensajes)
    formEndpoint: '',
    /* CV: reemplaza el PDF en assets/cv/ (mismo nombre) o cambia la ruta. Vacío = botón oculto */
    cv: 'assets/cv/CV-Javier-Velasquez-2026.pdf',   // si actualizas el CV, súbelo con otro nombre y cámbialo aquí
    /* Redes: icon = linkedin | whatsapp | instagram | behance | dribbble | x. url vacía = no se muestra */
    socials: [
      { label: 'WhatsApp +57 312 514 5151', icon: 'whatsapp', url: 'https://wa.me/573125145151' },
      { label: 'LinkedIn',  icon: 'linkedin',  url: 'https://www.linkedin.com/in/javier-vel%C3%A1squez-a95609179/' },
      { label: 'Behance',   icon: 'behance',   url: 'https://www.behance.net/javierV' },
      { label: 'Instagram', icon: 'instagram', url: '' }
    ]
  }
};
