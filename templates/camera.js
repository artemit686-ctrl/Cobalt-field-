// spawn6 native template "camera"
export const camera = {
  behavior: ["scripts/camera.js"],
  kind: "custom",
  orientation: { source: "look" },
  sensitivity: 3,
  fov: 70,
  clip: { near: 0.05, far: 250 },
  state: { pitch: 0, yaw: 0 },
};
