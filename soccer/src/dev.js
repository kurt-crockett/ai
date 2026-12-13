// Development only (not in the built soccer.html): put every module's exports on window
// so the console and smoke tests can call them, as they can in the one-file build.
import * as constants_ from './constants.js';
import * as util_ from './util.js';
import * as data_ from './data.js';
import * as storage_ from './storage.js';
import * as state_ from './state.js';
import * as geometry_ from './geometry.js';
import * as markup_ from './markup.js';
import * as render_ from './render.js';
import * as edit_ from './edit.js';
import * as input_ from './input.js';
import * as anim_ from './anim.js';
import * as files_ from './files.js';
import * as video_ from './video.js';
import * as run_ from './run.js';
import * as people_ from './people.js';
import * as history_ from './history.js';
import * as library_ from './library.js';
import * as share_ from './share.js';
import * as menu_ from './menu.js';
import * as sync_ from './sync.js';
import * as actions_ from './actions.js';
for (const m of [constants_, util_, data_, storage_, state_, geometry_, markup_, render_, edit_, input_, anim_, files_, video_, run_, people_, history_, library_, share_, menu_, sync_, actions_]) Object.assign(window, m);
