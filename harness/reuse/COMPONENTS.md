# Components for your game

Choose a component by reading its implementation and API. Use your host's file search, shell and browser to inspect these indexes. Each part is optional. The game owns its rules, visuals and outcomes.

| Need | Entry | What it provides |
| --- | --- | --- |
| Movable objects and bounded storage | [object-storage](components/storage/index.mjs) | One location per object, capacity checks, reversible moves, detached state snapshots |
| Divisible resources | [object-storage](components/storage/index.mjs) | Transfer quantities between reservoirs, preserve the total, stop at empty or full |
| Drag, tap and keyboard selection | [pointer-drag](components/pointer-drag/index.mjs) | Capture a pointer, cancel a drag or choose a target |
| Offline 3D scene | [scene](../cli/lib/creation/scene-runtime.mjs) | Three.js, renderer, camera, resize handling and picking |

## Start a 3D scene

Run `ga kit my-game scene` after `ga start`. This installs Three.js locally with its license and asset records. Put the following in a new `game/index.html` or integrate the module in an existing page. Set the entry in ga.json. The scene needs no code from another game.

```html
<canvas style="width:100%;height:65vh"></canvas>
<script type="module">
  import { createScene, THREE } from './ga-scene.mjs';
  const canvas = document.querySelector('canvas');
  const view = createScene(canvas);
  const box = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshNormalMaterial());
  view.scene.add(box);
  function draw() { view.render(); }
  canvas.onpointerdown = event => {
    if (view.ray(event).intersectObject(box).length) box.rotation.y += 0.4;
    draw();
  };
  new ResizeObserver(draw).observe(canvas);
  draw();
</script>
```

Click the cube to turn it. For a running game call `view.render()` after updating the scene. Dispose of geometry, materials and observers when removing the scene, then call `view.dispose()`.

## Move items between containers

Run `ga kit my-game object-storage` and `ga kit my-game pointer-drag` as needed. These commands preserve edited files. Import the modules from a script beside `game/index.html`.

```js
import { create as storage } from './vendor/object-storage/index.mjs';
import { create as dragging } from './vendor/pointer-drag/index.mjs';

const inventory = storage({
  containers: [{ id: 'platform', capacity: 3 }, { id: 'truck', capacity: 2 }],
  items: ['a', 'b', 'c'].map(id => ({ id, location: 'platform' })),
});

const board = document.querySelector('#board');
function render() {
  const state = inventory.snapshot();
  board.replaceChildren();
  for (const place of state.containers) {
    const area = document.createElement('section');
    const target = document.createElement('button');
    target.dataset.dropId = place.id;
    target.textContent = `${place.id} ${place.used}/${place.capacity}`;
    area.append(target);
    for (const item of state.items.filter(item => item.location === place.id)) {
      const button = document.createElement('button');
      button.dataset.dragId = item.id;
      button.textContent = `Parcel ${item.id}`;
      button.style.touchAction = 'none';
      area.append(button);
    }
    board.append(area);
  }
}
const controls = dragging({
  root: board,
  onDrop({ id, target }) {
    const result = inventory.move(id, target);
    render();
    document.querySelector('#feedback').textContent = result.reason === 'full'
      ? 'The truck is full. Unload a parcel to make room.' : '';
  },
});
render();
// On scene teardown call controls.dispose().
```

Provide `<div id="board"></div><p id="feedback" aria-live="polite"></p>` in your page and style its buttons and areas. Dragging chooses a destination. The move updates object location and the render snaps it into that location. A full destination preserves the previous state. The same buttons support tap or keyboard activation of the object and destination. Use onPreview to show a drag ghost or highlight a target, and onCancel to remove it. Keep the root element stable across redraws.

For a quantity-based interaction, use reservoirs with consistent units. Derive every fill level from the returned state.

```js
import { createReservoirs } from './vendor/object-storage/index.mjs';
const tanks = createReservoirs([
  { id: 'supply', capacity: 8, amount: 8 },
  { id: 'receiver', capacity: 3 },
]);
tanks.transfer('supply', 'receiver', 2);
console.log(tanks.snapshot()); // amounts 6 and 2
tanks.transfer('receiver', 'supply'); // move all that fits
```

For a standalone copy, copy components/storage/ to game/vendor/object-storage/ and components/pointer-drag/ to game/vendor/pointer-drag/. Include each LICENSE. These modules have no external imports. They work in an ordinary browser ES module and the storage module also works in Node.

Test a successful move, a full destination, a drop outside any target and a retry. Observe the scene and the data after each. Play on the requested input device. If you change a local copy, rerun the affected interaction. Component reuse by itself does not establish game quality.
