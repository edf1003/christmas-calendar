/**
 * Paradas del paseo del día 20. Fotos reales con licencia libre (Wikimedia Commons),
 * cargadas desde su servidor y citadas como piden sus licencias.
 */
export type Parada = {
  id: string;
  nombre: string;
  cuando: string;
  texto: string;
  /** `alt`: foto de reserva por si la principal no carga. */
  foto: { src: string; alt?: string; focusX: number; focusY?: number; autor: string; licencia: string; pagina: string };
  /** Vuestra foto, que aparece como polaroid en esa parada. */
  nuestra?: { src: string; pie: string };
};

export const PARADAS: Parada[] = [
  {
    id: 'fortnum',
    nombre: 'Fortnum & Mason',
    cuando: 'Viernes · Piccadilly',
    texto: 'Desde 1707 vendiendo té. En Navidad su fachada entera se convierte en un calendario de Adviento.',
    foto: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Fortnum_and_Mason_Piccadilly_Exterior_Nov_2020.jpg/3840px-Fortnum_and_Mason_Piccadilly_Exterior_Nov_2020.jpg', alt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/Fortnum_%26_Mason_Christmas_lights_2025-11-07.jpg/3840px-Fortnum_%26_Mason_Christmas_lights_2025-11-07.jpg', focusX: 0.5, autor: 'Kwh1050', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Fortnum_and_Mason_Piccadilly_Exterior_Nov_2020.jpg' },
  },
  {
    id: 'burlington',
    nombre: 'Burlington Arcade',
    cuando: 'Viernes · Mayfair',
    texto: 'Una galería cubierta de 1819, con guirnaldas por Navidad. Aún la vigilan señores con sombrero de copa.',
    foto: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Burlington_Arcade%2C_London_02.jpg/3840px-Burlington_Arcade%2C_London_02.jpg', alt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/View_along_Burlington_Arcade_towards_Burlington_Gardens_-_geograph.org.uk_-_6353407.jpg/3840px-View_along_Burlington_Arcade_towards_Burlington_Gardens_-_geograph.org.uk_-_6353407.jpg', focusX: 0.42, autor: 'Edwardx', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Burlington_Arcade,_London_02.jpg' },
  },
  {
    id: 'oxford',
    nombre: 'Oxford Street',
    cuando: 'Viernes · Oxford Circus',
    texto: 'Cortinas de estrellas sobre la calle, autobuses rojos y gente con bolsas por todas partes.',
    foto: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/Christmas_lights%2C_Oxford_Circus.jpg/3840px-Christmas_lights%2C_Oxford_Circus.jpg', alt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/View_of_the_Oxford_Street_Christmas_lights_from_Oxford_Street_-_geograph.org.uk_-_7679573.jpg/3840px-View_of_the_Oxford_Street_Christmas_lights_from_Oxford_Street_-_geograph.org.uk_-_7679573.jpg', focusX: 0.44, autor: 'Simon Burchell', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Christmas_lights,_Oxford_Circus.jpg' },
  },
  {
    id: 'regent',
    nombre: 'Regent Street',
    cuando: 'Viernes · los ángeles',
    texto: 'Los ángeles de luz sobre la calle curva. Aquí.',
    foto: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Christmas_Angel_Regent_Street.jpg/3840px-Christmas_Angel_Regent_Street.jpg', alt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/72/Regent_Street_Christmas_Lights_2016_-_geograph.org.uk_-_5233956.jpg/3840px-Regent_Street_Christmas_Lights_2016_-_geograph.org.uk_-_5233956.jpg', focusX: 0.47, autor: 'Drew de F Fawkes', licencia: 'CC BY 2.0', pagina: 'https://commons.wikimedia.org/wiki/File:Christmas_Angel_Regent_Street.jpg' },
    nuestra: { src: '/media/20-oxford-street.jpg', pie: '20 · 11 · 2026' },
  },
  {
    id: 'carnaby',
    nombre: 'Carnaby Street',
    cuando: 'Viernes · el Londres de los 60',
    texto: 'Calle estrecha, tiendas pequeñas y las decoraciones de colores más locas de Londres colgando encima.',
    foto: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/Christmas_lights_in_Carnaby_Street%2C_London%2C_2022.jpg/3840px-Christmas_lights_in_Carnaby_Street%2C_London%2C_2022.jpg', alt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Carnaby_Street_Christmas_Decorations_2019_-_geograph.org.uk_-_6344186.jpg/3840px-Carnaby_Street_Christmas_Decorations_2019_-_geograph.org.uk_-_6344186.jpg', focusX: 0.5, autor: 'The wub', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Christmas_lights_in_Carnaby_Street,_London,_2022.jpg' },
  },
  {
    id: 'piccadilly',
    nombre: 'Piccadilly Circus',
    cuando: 'Viernes · fin de la ruta de luces',
    texto: 'Las pantallas gigantes y la fuente de Eros. Aquí terminó el paseo de luces del viernes.',
    foto: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Piccadilly_Circus_at_night_-_2023-10-26.jpg/3840px-Piccadilly_Circus_at_night_-_2023-10-26.jpg', alt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Piccadilly_Circus_at_night%2C_2023.jpg/3840px-Piccadilly_Circus_at_night%2C_2023.jpg', focusX: 0.49, autor: "Capt' Gorgeous", licencia: 'CC BY 2.0', pagina: 'https://commons.wikimedia.org/wiki/File:Piccadilly_Circus_at_night_-_2023-10-26.jpg' },
  },
  {
    id: 'trafalgar',
    nombre: 'Trafalgar Square',
    cuando: 'Sábado · el árbol de Noruega',
    texto: 'La columna de Nelson y el árbol que Noruega regala a Londres cada Navidad.',
    foto: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/PXL_20231219_184318658.LONG_EXPOSURE-05.COVER_Trafalgar_Square_Nelson%27s_Column_Christmas_Festival.jpg/3840px-PXL_20231219_184318658.LONG_EXPOSURE-05.COVER_Trafalgar_Square_Nelson%27s_Column_Christmas_Festival.jpg', alt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e2/Trafalgar_Square_at_Christmas_-_geograph.org.uk_-_6397344.jpg/3840px-Trafalgar_Square_at_Christmas_-_geograph.org.uk_-_6397344.jpg', focusX: 0.59, autor: 'Sourabh.biswas003', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:PXL_20231219_184318658.LONG_EXPOSURE-05.COVER_Trafalgar_Square_Nelson%27s_Column_Christmas_Festival.jpg' },
  },
  {
    id: 'bigben',
    nombre: 'Big Ben',
    cuando: 'Sábado · Westminster',
    texto: 'El sábado cruzamos este puente con el Big Ben delante. De noche, el reloj se enciende.',
    foto: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cb/Big_Ben_and_Westminster_Bridge_at_night.jpg/3840px-Big_Ben_and_Westminster_Bridge_at_night.jpg', alt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/PXL_20231219_165520620_Westminster_Bridge_Big_Ben_Palace_of_Westminster_Parliamentary_Estate_30.jpg/3840px-PXL_20231219_165520620_Westminster_Bridge_Big_Ben_Palace_of_Westminster_Parliamentary_Estate_30.jpg', focusX: 0.67, autor: 'raduranga', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Big_Ben_and_Westminster_Bridge_at_night.jpg' },
  },
  {
    id: 'stpauls',
    nombre: "St Paul's",
    cuando: 'Sábado · de camino al río',
    texto: 'St Paul’s iluminada en Navidad, con su árbol bajo el pórtico.',
    foto: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/St_Paul%27s_by_night_-_geograph.org.uk_-_3765284.jpg/3840px-St_Paul%27s_by_night_-_geograph.org.uk_-_3765284.jpg', alt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/St_Paul%27s_Cathedral_West_Facade_Night_2020.jpg/3840px-St_Paul%27s_Cathedral_West_Facade_Night_2020.jpg', focusX: 0.54, autor: "Anthony O'Neil", licencia: 'CC BY-SA 2.0', pagina: 'https://commons.wikimedia.org/wiki/File:St_Paul%27s_by_night_-_geograph.org.uk_-_3765284.jpg' },
  },
  {
    id: 'tower',
    nombre: 'Tower Bridge',
    cuando: 'Sábado · la foto',
    texto: 'Y aquí, la foto.',
    foto: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Tower_Bridge_at_night_from_South_Bank.jpg/3840px-Tower_Bridge_at_night_from_South_Bank.jpg', alt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Tower_Bridge_at_night_2015-04-11.jpg/3840px-Tower_Bridge_at_night_2015-04-11.jpg', focusX: 0.51, autor: 'Helen Ilus', licencia: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:Tower_Bridge_at_night_from_South_Bank.jpg' },
    nuestra: { src: '/media/londres-1.jpg', pie: 'Tower Bridge' },
  },
];
