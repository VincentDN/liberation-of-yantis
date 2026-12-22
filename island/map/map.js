// Default campaign entry: sprite characters, HD-2D presentation and the shared 3-D convoy vehicles.
import {mountMap} from './map-runtime.js';
import {createSpriteLayer} from 'pp/loya/soldier-parties.js'; // LoYa: Claudov soldier bodies, not Partisan's sprite cards
import {createHD2D} from './hd2d.js';
import {mountAhead} from 'pp/loya/ahead.js'; // LoYa (W96)

await mountMap({HD2D: true, createSpriteLayer, createHD2D});
mountAhead();
