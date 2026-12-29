// Native Valhalla JSON encodes latitude first, as signed deltas in millionths of a degree.
export function decodeShape(shape: string): [number, number][] {
  let index = 0;
  function delta() {
    let value = 0;
    for (let shift = 0; shift <= 30 && index < shape.length; shift += 5) {
      const chunk = shape.charCodeAt(index++) - 63;
      if (chunk < 0 || chunk > 63) break;
      value += (chunk & 31) * 2 ** shift;
      if (chunk < 32) return value % 2 ? -(value + 1) / 2 : value / 2;
    }
    throw new Error('Invalid polyline');
  }
  let lat = 0;
  let lon = 0;
  const coordinates: [number, number][] = [];
  while (index < shape.length) {
    lat += delta();
    lon += delta();
    if (Math.abs(lat) > 90e6 || Math.abs(lon) > 180e6) throw new Error('Invalid route coordinate');
    coordinates.push([lon / 1e6, lat / 1e6]);
  }
  if (coordinates.length < 2) throw new Error('Empty route leg');
  return coordinates;
}
