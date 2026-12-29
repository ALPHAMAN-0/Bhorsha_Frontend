import { preconnect } from 'react-dom';

/** OpenStreetMap for Leaflet. It is free and needs no key, but its name and the link have to stay on the map. */
export const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_OPTIONS = {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19,
};

/** Call it where a map will be shown: the browser opens the connection while it is still loading the code of the map. */
export const expectMap = () => preconnect('https://tile.openstreetmap.org');
