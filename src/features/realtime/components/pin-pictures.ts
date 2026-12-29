import type { StaticImageData } from 'next/image';
import type { PinKind } from '../live-view';
import free from './pins/driver-free.svg';
import busy from './pins/driver-on-ride.svg';
import unsure from './pins/flooded-road-unsure.svg';
import flood from './pins/flooded-road.svg';
import sos from './pins/sos.svg';
import rider from './pins/waiting-rider.svg';

/** The same pictures on the map and in its legend. */
export const PIN_PICTURE: Record<PinKind, StaticImageData> = { free, busy, rider, flood, unsure, sos };
