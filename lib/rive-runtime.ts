import { RuntimeLoader } from "@rive-app/react-canvas";

// The animation engine is served by our own site rather than by a public CDN (the library's
// default): one less server to reach, and a network that blocks that CDN no longer loses Koji.
// The address carries the version; next.config checks that the matching file is there.
RuntimeLoader.setWasmUrl(process.env.RIVE_WASM_URL as string);
