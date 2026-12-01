/* =========================================================================
   PROYECTOS
   Cada proyecto vive en su carpeta:  assets/projects/<folder>/
   Para AGREGAR uno: crea la carpeta, copia tus imágenes y añade un objeto.
   Para QUITAR uno: borra (o comenta) su objeto. El orden del array = orden en la web.

   Campos:
     folder       carpeta dentro de assets/projects/            (obligatorio)
     title        nombre del proyecto                           (obligatorio)
     cover        imagen de portada (jpg / webp / png / svg)    (obligatorio)
     category     categoría que aparece en la etiqueta
     color        color de la etiqueta: green | yellow | purple | orange | lime | pink | teal | red
     year         año (texto). Vacío = no se muestra
     client       cliente. Vacío = no se muestra
     ratio        proporción de la portada, p.ej. '4/5', '1/1', '16/9'.
                  Si lo omites se detecta automáticamente al cargar la imagen.
     description  texto para la vista de detalle
     gallery      imágenes adicionales de la vista de detalle (mismo folder)
     credits      lista libre [{ label, value }]

   ⚠ Las imágenes actuales son TEMPORALES (los .svg dentro de cada carpeta de assets/projects).
     Los nombres de los 4 primeros provienen de tu diseño de referencia;
     completa año, cliente y descripción reales.
   ========================================================================= */
window.PROJECTS = [
  {
    folder: 'un-pais-con-contexto',
    title: 'Un País con Contexto',
    client: 'EP América',
    category: 'Estrategia',
    color: 'purple',
    year: '',
    ratio: '4/5',
    cover: 'cover.svg',
    gallery: ['01.svg', '02.svg'],
    description: 'Descripción pendiente. Explica aquí el reto, la idea y el resultado del proyecto.',
    credits: []
  },
  {
    folder: 'maraton-el-gallo',
    title: 'Maratón El Gallo',
    client: '',
    category: 'Imagen',
    color: 'lime',
    year: '2025',
    ratio: '1/1',
    cover: 'cover.svg',
    gallery: ['01.svg', '02.svg'],
    description: 'Descripción pendiente.',
    credits: []
  },
  {
    folder: 'exito-wow',
    title: 'Éxito wow!',
    client: 'Éxito',
    category: 'Estrategia',
    color: 'teal',
    year: '',
    ratio: '1/1',
    cover: 'cover.svg',
    gallery: ['01.svg', '02.svg'],
    description: 'Descripción pendiente.',
    credits: []
  },
  {
    folder: 'refisal-on-fire',
    title: 'Refisal On Fire',
    client: 'Refisal',
    category: 'Estrategia',
    color: 'orange',
    year: '',
    ratio: '4/5',
    cover: 'cover.svg',
    gallery: ['01.svg', '02.svg'],
    description: 'Descripción pendiente.',
    credits: []
  },
  {
    folder: 'proyecto-05',
    title: 'Proyecto 05 — Espacio disponible',
    client: '',
    category: 'Branding',
    color: 'pink',
    year: '',
    ratio: '3/4',
    cover: 'cover.svg',
    gallery: ['01.svg', '02.svg'],
    description: 'Espacio temporal para un proyecto real.',
    credits: []
  },
  {
    folder: 'proyecto-06',
    title: 'Proyecto 06 — Espacio disponible',
    client: '',
    category: 'Motion',
    color: 'green',
    year: '',
    ratio: '16/11',
    cover: 'cover.svg',
    gallery: ['01.svg', '02.svg'],
    description: 'Espacio temporal para un proyecto real.',
    credits: []
  }
];
