import type { InvitationContent } from './invitation-data';
import {
  DEFAULT_WELCOME_MESSAGE,
  type InvitationStyleConfig,
} from './templates';

interface DemoPhotos {
  cover: string;
  gallery: string[];
  closing: string | null;
}

type DemoContent = Omit<InvitationContent, 'photos' | 'videos'> & { photos: DemoPhotos };

export interface DemoDefinition {
  slug: string;
  eyebrow: string;
  kind: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  style: InvitationStyleConfig;
  content: DemoContent;
}

const sections = {
  hero: true,
  details: true,
  location: true,
  gallery: true,
  extras: true,
  rsvp: true,
};

const welcome_screen = {
  enabled: true,
  message: DEFAULT_WELCOME_MESSAGE,
};

export const DEMOS: DemoDefinition[] = [
  {
    slug: 'camila-y-mateo',
    eyebrow: 'Demo 01 · Casamiento',
    kind: 'Casamiento',
    title: 'Camila & Mateo',
    subtitle: 'Estancia La Soñada · Pilar',
    description:
      'Un clásico sereno con ceremonia, recepción, galería curada y confirmación online.',
    highlights: ['Ceremonia + recepción', 'Galería editorial', 'Paleta tierra'],
    style: {
      template_key: 'clasico-elegante',
      primary_color: '#7c5c3b',
      accent_color: '#b08968',
      font_preset: 'serif',
      animation: 'editorial',
      sections,
      welcome_screen,
    },
    content: {
      event_type: 'casamiento',
      event_type_other: '',
      title: 'Camila & Mateo',
      event_date: '2027-03-21T22:30:00.000Z',
      welcome_phrase:
        'Hay historias que se escriben de a dos. La nuestra empieza a celebrarse con vos.',
      venue_name: 'Estancia La Soñada',
      venue_address: 'Ruta 8, km 72 · Pilar, Buenos Aires',
      venue_maps_url: 'https://maps.google.com/?q=Estancia+La+Sonada+Pilar',
      ceremony_name: 'Capilla San Miguel',
      ceremony_address: 'Av. del Libertador 1200 · Pilar',
      ceremony_maps_url: 'https://maps.google.com/?q=Capilla+San+Miguel+Pilar',
      parents_or_hosts: 'Familias Cordeiro y Álvarez',
      godparents: 'Lucía y Santiago Fernández',
      age: '',
      baby_name: '',
      host_whatsapp: '',
      sheet_email: '',
      rsvp_deadline: '2027-03-01',
      gift_alias: 'camila.mateo.2027',
      dress_code: 'Formal · Paleta tierra',
      enable_countdown: true,
      schedule_text:
        '19:30 Ceremonia en la capilla · 20:30 Cóctel de bienvenida · 21:30 Cena bajo las estrellas · 00:00 Baile',
      lodging_text:
        'Hospedaje sugerido en Pilar Center, a 15 minutos de la estancia. Consultanos por tarifas especiales.',
      hashtag: '#CamilaYMateo',
      photos: {
        cover: '/demos/wedding-cover.jpg',
        gallery: [
          '/demos/wedding-couple.jpg',
          '/demos/wedding-table.jpg',
          '/demos/wedding-party.jpg',
          '/demos/wedding-rings.jpg',
        ],
        closing: '/demos/baby-cover.jpg',
      },
      music: {
        mode: 'none',
        trackId: null,
        trackTitle: '',
        trackUrl: '',
        youtubeUrl: '',
      },
    },
  },
  {
    slug: 'sofia-15',
    eyebrow: 'Demo 02 · 15 años',
    kind: '15 años',
    title: 'Sofía',
    subtitle: 'Salón Aurora · CABA',
    description:
      'Un diseño moderno y luminoso, con una noche soñada y toda la información en un solo link.',
    highlights: [
      'Diseño minimalista',
      'Cronograma curado',
      'Confirmación online',
    ],
    style: {
      template_key: 'minimalista-moderno',
      primary_color: '#9f1239',
      accent_color: '#e7b7c2',
      font_preset: 'sans',
      animation: 'subtle',
      sections,
      welcome_screen,
    },
    content: {
      event_type: 'quince',
      event_type_other: '',
      title: 'Sofía',
      event_date: '2027-01-17T23:30:00.000Z',
      welcome_phrase:
        'Hay una noche que soñé mil veces. Ahora solo falta que estés para hacerla inolvidable.',
      venue_name: 'Salón Aurora',
      venue_address: 'Av. Santa Fe 2450 · Recoleta, CABA',
      venue_maps_url: 'https://maps.google.com/?q=Av.+Santa+Fe+2450+CABA',
      ceremony_name: '',
      ceremony_address: '',
      ceremony_maps_url: '',
      parents_or_hosts: 'Mariana y Diego',
      godparents: 'Valentina y Martina',
      age: '15',
      baby_name: '',
      host_whatsapp: '',
      sheet_email: '',
      rsvp_deadline: '2027-01-05',
      gift_alias: 'sofia.15',
      dress_code: 'Elegante sport · Paleta nude',
      enable_countdown: true,
      schedule_text:
        '21:00 Recepción · 22:00 Cena · 23:00 Brindis · 00:00 Baile',
      lodging_text: '',
      hashtag: '#Sofi15',
      photos: {
        cover: '/demos/birthday-cover.jpg',
        gallery: [
          '/demos/wedding-rings.jpg',
          '/demos/birthday-party.jpg',
          '/demos/wedding-table.jpg',
        ],
        closing: null,
      },
      music: {
        mode: 'none',
        trackId: null,
        trackTitle: '',
        trackUrl: '',
        youtubeUrl: '',
      },
    },
  },
  {
    slug: 'mariano-40',
    eyebrow: 'Demo 03 · Cumpleaños',
    kind: 'Cumpleaños',
    title: 'Mariano',
    subtitle: 'Casa Bosque · Tigre',
    description:
      'Una celebración íntima con estilo cálido, una mesa larga y confirmación simple para invitados.',
    highlights: ['Estilo cálido', 'Detalles útiles', 'Link fácil de compartir'],
    style: {
      template_key: 'colorido-divertido',
      primary_color: '#b45309',
      accent_color: '#f59e0b',
      font_preset: 'humanist',
      animation: 'dynamic',
      sections,
      welcome_screen,
    },
    content: {
      event_type: 'cumple',
      event_type_other: '',
      title: 'Mariano',
      event_date: '2027-02-07T23:00:00.000Z',
      welcome_phrase:
        'Cuatro décadas, una mesa larga y las ganas intactas de brindar con la gente que quiero.',
      venue_name: 'Casa Bosque',
      venue_address: 'Los Sauces 780 · Tigre, Buenos Aires',
      venue_maps_url: 'https://maps.google.com/?q=Los+Sauces+780+Tigre',
      ceremony_name: '',
      ceremony_address: '',
      ceremony_maps_url: '',
      parents_or_hosts: 'Familia Álvarez',
      godparents: '',
      age: '40',
      baby_name: '',
      host_whatsapp: '',
      sheet_email: '',
      rsvp_deadline: '2027-01-25',
      gift_alias: 'mariano.40',
      dress_code: 'Casual elegante · Tonos cálidos',
      enable_countdown: true,
      schedule_text:
        '20:30 Brindis de bienvenida · 21:30 Cena · 23:30 Música · 01:00 Cierre',
      lodging_text: '',
      hashtag: '#Mariano40',
      photos: {
        cover: '/demos/birthday-party.jpg',
        gallery: [
          '/demos/birthday-cover.jpg',
          '/demos/wedding-table.jpg',
          '/demos/wedding-party.jpg',
        ],
        closing: null,
      },
      music: {
        mode: 'none',
        trackId: null,
        trackTitle: '',
        trackUrl: '',
        youtubeUrl: '',
      },
    },
  },
  {
    slug: 'olivia-bautismo',
    eyebrow: 'Demo 04 · Bautismo',
    kind: 'Bautismo',
    title: 'Olivia',
    subtitle: 'Jardín de los Olivos · San Isidro',
    description:
      'Un diseño floral y luminoso para una ceremonia íntima, con paleta suave y detalles botánicos.',
    highlights: [
      'Paleta floral',
      'Ceremonia al aire libre',
      'Confirmación online',
    ],
    style: {
      template_key: 'floral-romantico',
      primary_color: '#9f1239',
      accent_color: '#e8b4b8',
      font_preset: 'serif',
      animation: 'editorial',
      sections,
      welcome_screen,
    },
    content: {
      event_type: 'bautismo',
      event_type_other: '',
      title: 'Olivia',
      event_date: '2027-04-18T18:00:00.000Z',
      welcome_phrase:
        'Con mucha alegría queremos compartir con vos el bautismo de Olivia y celebrar juntos este nuevo comienzo.',
      venue_name: 'Jardín de los Olivos',
      venue_address: 'Albarellos 1540 · San Isidro, Buenos Aires',
      venue_maps_url: 'https://maps.google.com/?q=Albarellos+1540+San+Isidro',
      ceremony_name: 'Parroquia Nuestra Señora del Carmen',
      ceremony_address: 'Av. Centenario 1200 · San Isidro',
      ceremony_maps_url:
        'https://maps.google.com/?q=Parroquia+Nuestra+Senora+del+Carmen+San+Isidro',
      parents_or_hosts: 'Paula y Martín',
      godparents: 'Carolina y Nicolás',
      age: '',
      baby_name: 'Olivia',
      host_whatsapp: '',
      sheet_email: '',
      rsvp_deadline: '2027-04-05',
      gift_alias: '',
      dress_code: 'Ceremonia al aire libre · Tonos suaves',
      enable_countdown: true,
      schedule_text:
        '16:00 Ceremonia · 17:00 Merienda en el jardín · 18:30 Brindis',
      lodging_text: '',
      hashtag: '#BautismoOlivia',
      photos: {
        cover: '/demos/baby-cover.jpg',
        gallery: [
          '/demos/wedding-table.jpg',
          '/demos/wedding-rings.jpg',
          '/demos/birthday-party.jpg',
        ],
        closing: '/demos/wedding-couple.jpg',
      },
      music: {
        mode: 'none',
        trackId: null,
        trackTitle: '',
        trackUrl: '',
        youtubeUrl: '',
      },
    },
  },
  {
    slug: 'elena-y-roberto',
    eyebrow: 'Demo 05 · Casamiento',
    kind: 'Casamiento',
    title: 'Elena & Roberto',
    subtitle: 'Palacio Duhau · Recoleta',
    description:
      'Un diseño nocturno y premium con fondo profundo, acentos dorados y una ceremonia de etiqueta.',
    highlights: ['Estilo oscuro premium', 'Black tie', 'Confirmación online'],
    style: {
      template_key: 'oscuro-dorado',
      primary_color: '#b45309',
      accent_color: '#fbbf24',
      font_preset: 'display',
      animation: 'editorial',
      sections,
      welcome_screen,
    },
    content: {
      event_type: 'casamiento',
      event_type_other: '',
      title: 'Elena & Roberto',
      event_date: '2027-05-22T23:00:00.000Z',
      welcome_phrase:
        'Hay noches que merecen celebrarse dos veces. Elegimos esta para brindar con las personas que queremos.',
      venue_name: 'Palacio Duhau',
      venue_address: 'Av. Alvear 1661 · Recoleta, CABA',
      venue_maps_url: 'https://maps.google.com/?q=Palacio+Duhau+Alvear+1661',
      ceremony_name: 'Basílica del Santísimo Sacramento',
      ceremony_address: 'Av. Santa Fe 4300 · Palermo, CABA',
      ceremony_maps_url:
        'https://maps.google.com/?q=Basilica+del+Santisimo+Sacramento+CABA',
      parents_or_hosts: 'Familias Ferreyra y Duarte',
      godparents: 'Marta y Guillermo',
      age: '',
      baby_name: '',
      host_whatsapp: '',
      sheet_email: '',
      rsvp_deadline: '2027-05-05',
      gift_alias: 'elena.roberto.2027',
      dress_code: 'Black tie · Paleta oscura',
      enable_countdown: true,
      schedule_text:
        '19:30 Ceremonia · 21:00 Cóctel · 22:30 Cena de gala · 00:30 Baile',
      lodging_text:
        'Tarifas preferenciales en Alvear Palace Hotel para invitados que vienen de otra ciudad.',
      hashtag: '#ElenaYRoberto',
      photos: {
        cover: '/demos/wedding-cover.jpg',
        gallery: [
          '/demos/wedding-couple.jpg',
          '/demos/wedding-party.jpg',
          '/demos/wedding-rings.jpg',
          '/demos/wedding-table.jpg',
        ],
        closing: '/demos/wedding-table.jpg',
      },
      music: {
        mode: 'none',
        trackId: null,
        trackTitle: '',
        trackUrl: '',
        youtubeUrl: '',
      },
    },
  },
  {
    slug: 'valentina-y-agustin',
    eyebrow: 'Demo 06 · Casamiento editorial',
    kind: 'Casamiento',
    title: 'Valentina & Agustín',
    subtitle: 'Estancia La Arbolada · Lobos',
    description:
      'Una invitación full-bleed con portada fotográfica, relato de revista y cierre cinematográfico.',
    highlights: [
      'Portada full-bleed',
      'Relato editorial',
      'Fotos protagonistas',
    ],
    style: {
      template_key: 'editorial',
      primary_color: '#30443a',
      accent_color: '#c8cdb7',
      font_preset: 'display',
      animation: 'editorial',
      sections,
      welcome_screen,
    },
    content: {
      event_type: 'casamiento',
      event_type_other: '',
      title: 'Valentina & Agustín',
      event_date: '2027-11-13T22:00:00.000Z',
      welcome_phrase:
        'Nos conocimos en un invierno y elegimos el campo para celebrar todo lo que vino después.',
      venue_name: 'Estancia La Arbolada',
      venue_address: 'Ruta 41, km 8 · Lobos, Buenos Aires',
      venue_maps_url: 'https://maps.google.com/?q=Estancia+La+Arbolada+Lobos',
      ceremony_name: 'Capilla de los Álamos',
      ceremony_address: 'Camino de los Álamos 150 · Lobos',
      ceremony_maps_url:
        'https://maps.google.com/?q=Capilla+de+los+Alamos+Lobos',
      parents_or_hosts: 'Familias Rivas y Pereyra',
      godparents: 'Julieta y Facundo',
      age: '',
      baby_name: '',
      host_whatsapp: '',
      sheet_email: '',
      rsvp_deadline: '2027-10-28',
      gift_alias: 'vale.agustin.2027',
      dress_code: 'Campo formal · Tonos tierra',
      enable_countdown: true,
      schedule_text:
        '18:30 Ceremonia · 19:30 Cóctel en el parque · 21:00 Cena · 00:00 Baile · 03:00 After',
      lodging_text:
        'Bloque de habitaciones en Hotel de Campo La Arbolada. Mencioná “Valentina & Agustín” al reservar.',
      hashtag: '#ValeYAgus',
      photos: {
        cover: '/demos/wedding-cover.jpg',
        gallery: [
          '/demos/wedding-couple.jpg',
          '/demos/wedding-table.jpg',
          '/demos/wedding-party.jpg',
          '/demos/wedding-rings.jpg',
        ],
        closing: '/demos/wedding-table.jpg',
      },
      music: {
        mode: 'none',
        trackId: null,
        trackTitle: '',
        trackUrl: '',
        youtubeUrl: '',
      },
    },
  },
  {
    slug: 'lucia-y-tomas-civil',
    eyebrow: 'Demo 07 · Civil sobrio',
    kind: 'Casamiento civil',
    title: 'Lucía & Tomás',
    subtitle: 'Terraza Puerto · Dársena Norte',
    description:
      'Diseño arquitectónico y neutro para un civil íntimo, con información modular y confirmación directa.',
    highlights: [
      'Estética arquitectónica',
      'Grilla de datos',
      'Sin ornamentos',
    ],
    style: {
      template_key: 'corporativa',
      primary_color: '#1f2a37',
      accent_color: '#8b9aa8',
      font_preset: 'sans',
      animation: 'subtle',
      sections,
      welcome_screen,
    },
    content: {
      event_type: 'casamiento',
      event_type_other: '',
      title: 'Lucía & Tomás',
      event_date: '2027-09-04T21:30:00.000Z',
      welcome_phrase:
        'Elegimos celebrar nuestro civil con las personas que nos acompañan todos los días.',
      venue_name: 'Terraza Puerto',
      venue_address: 'Edificio Dársena Norte, piso 12 · CABA',
      venue_maps_url: 'https://maps.google.com/?q=Darsena+Norte+Buenos+Aires',
      ceremony_name: 'Registro Civil · Sede Central',
      ceremony_address: 'Uruguay 750 · CABA',
      ceremony_maps_url: 'https://maps.google.com/?q=Uruguay+750+CABA',
      parents_or_hosts: 'Familias Ferrer y Iriarte',
      godparents: '',
      age: '',
      baby_name: '',
      host_whatsapp: '',
      sheet_email: '',
      rsvp_deadline: '2027-08-25',
      gift_alias: '',
      dress_code: 'Formal urbano · Paleta neutra',
      enable_countdown: true,
      schedule_text:
        '19:00 Registro civil · 20:30 Recepción en Terraza Puerto · 21:30 Cena · 23:00 Brindis',
      lodging_text:
        'Estacionamiento con validación en Dársena Norte. Ingreso por acceso peatonal de la calle. Accesibilidad: ascensores y baños adaptados.',
      hashtag: '#LuciaYTomasCivil',
      photos: {
        cover: '/demos/wedding-table.jpg',
        gallery: [
          '/demos/wedding-rings.jpg',
          '/demos/wedding-couple.jpg',
          '/demos/wedding-cover.jpg',
        ],
        closing: '/demos/wedding-cover.jpg',
      },
      music: {
        mode: 'none',
        trackId: null,
        trackTitle: '',
        trackUrl: '',
        youtubeUrl: '',
      },
    },
  },
];

export function findDemo(slug: string): DemoDefinition | null {
  return DEMOS.find((demo) => demo.slug === slug) ?? null;
}

function toAbsoluteUrl(path: string, origin: string): string {
  try {
    return new URL(path, origin).href;
  } catch {
    return path;
  }
}

export function buildDemoContent(
  demo: DemoDefinition,
  origin: string
): InvitationContent {
  return {
    ...demo.content,
    photos: {
      cover: demo.content.photos.cover
        ? toAbsoluteUrl(demo.content.photos.cover, origin)
        : null,
      gallery: demo.content.photos.gallery.map((path) =>
        toAbsoluteUrl(path, origin)
      ),
      closing: demo.content.photos.closing
        ? toAbsoluteUrl(demo.content.photos.closing, origin)
        : null,
    },
    videos: {
      cover: null,
      gallery: [],
    },
  };
}
