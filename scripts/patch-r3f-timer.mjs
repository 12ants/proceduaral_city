import { readFile, writeFile } from 'node:fs/promises';

const timerClockHelper = `
function createR3FTimerClock(THREERef) {
  const timer = new THREERef.Timer();
  if (typeof document !== 'undefined') {
    timer.connect(document);
  }

  let running = true;

  return {
    elapsedTime: 0,
    oldTime: 0,
    start() {
      running = true;
      timer.reset();
      this.elapsedTime = 0;
      this.oldTime = 0;
    },
    stop() {
      running = false;
    },
    getDelta() {
      if (!running) {
        return 0;
      }

      timer.update();
      this.oldTime = this.elapsedTime;
      this.elapsedTime += timer.getDelta();
      return timer.getDelta();
    },
    getElapsedTime() {
      if (running) {
        this.getDelta();
      }

      return this.elapsedTime;
    }
  };
}
`;

const files = [
  {
    path: new URL('../node_modules/@react-three/fiber/dist/events-5a94e5eb.esm.js', import.meta.url),
    insertAfter: "var threeTypes = /*#__PURE__*/Object.freeze({\n  __proto__: null\n});\n",
    originalClock: "clock: new THREE.Clock(),",
    replacementClock: "clock: createR3FTimerClock(THREE),",
  },
  {
    path: new URL('../node_modules/@react-three/fiber/dist/events-358c3764.cjs.dev.js', import.meta.url),
    insertAfter: "var threeTypes = /*#__PURE__*/Object.freeze({\n  __proto__: null\n});\n",
    originalClock: "clock: new THREE__namespace.Clock(),",
    replacementClock: "clock: createR3FTimerClock(THREE__namespace),",
  },
  {
    path: new URL('../node_modules/@react-three/fiber/dist/events-238e0986.cjs.prod.js', import.meta.url),
    insertAfter: "var threeTypes = /*#__PURE__*/Object.freeze({\n  __proto__: null\n});\n",
    originalClock: "clock: new THREE__namespace.Clock(),",
    replacementClock: "clock: createR3FTimerClock(THREE__namespace),",
  },
];

function replaceOnce(source, searchValue, replacement) {
  if (source.includes(replacement)) {
    return source;
  }

  if (!source.includes(searchValue)) {
    throw new Error(`Could not find expected snippet: ${searchValue}`);
  }

  return source.replace(searchValue, replacement);
}

for (const file of files) {
  const source = await readFile(file.path, 'utf8');

  let nextSource = source;
  if (!nextSource.includes('function createR3FTimerClock(')) {
    nextSource = replaceOnce(nextSource, file.insertAfter, `${file.insertAfter}${timerClockHelper}\n`);
  }

  nextSource = replaceOnce(nextSource, file.originalClock, file.replacementClock);

  if (nextSource !== source) {
    await writeFile(file.path, nextSource);
  }
}
