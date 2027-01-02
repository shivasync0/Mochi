// Called only on the client, before importing Three.js or requesting a model.
export function preferPortrait() {
  const device = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return (
    (device.deviceMemory ?? 8) <= 2 ||
    (device.hardwareConcurrency || 8) <= 2 ||
    device.connection?.saveData ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
