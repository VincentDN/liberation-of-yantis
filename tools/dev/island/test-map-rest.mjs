// W75: a hidden branch of the island's scene costs no matrix work, and is right again in the frame that shows it. No page, no browser.
// Usage: node tools/dev/island/test-map-rest.mjs
import './pp.mjs';
import assert from 'node:assert/strict';
const T = await import('three');
const {restHidden} = await import('pp/map/render-budget.js');

const scene = new T.Scene(), parties = new T.Group(), party = new T.Group(), bone = new T.Object3D();
scene.add(parties); parties.add(party); party.add(bone);
let worked = 0;
const was = bone.updateMatrixWorld;
bone.updateMatrixWorld = function (f) { worked++; return was.call(this, f); };
const frame = () => { restHidden(scene); scene.updateMatrixWorld(); };

party.position.set(5, 0, 0); frame();
assert.equal(worked, 1, 'a shown party is worked out');
assert.equal(bone.getWorldPosition(new T.Vector3()).x, 5);

party.visible = false; party.position.set(9, 0, 0); frame(); frame();
assert.equal(worked, 1, 'a hidden party costs nothing');

party.visible = true; frame();
assert.equal(worked, 2, 'shown again, it is worked out in that frame');
assert.equal(bone.matrixWorld.elements[12], 9, 'and stands where it was moved to while hidden');
assert.ok(!Object.hasOwn(party, 'updateMatrixWorld'), "three's own function is back");
console.log('ok: hidden branches rest, and are right in the frame that shows them');
