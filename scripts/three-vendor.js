// Three.js para el juego: se empaqueta en un solo archivo clásico (lib/three-r188b.min.js) que deja todo en window.THREE,
// igual que hacía la versión r128, para que game.js no tenga que cambiar de forma de cargarse.
// Se rehace con: npm run vendor:three
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

window.THREE = Object.assign({}, T, { GLTFLoader, MeshoptDecoder, SkeletonUtils });
