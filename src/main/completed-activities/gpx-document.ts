import { DOMParser, onWarningStopParsing, type Document, type Element } from '@xmldom/xmldom';
import { ActivityFileError } from './activity-file-error.ts';
import { validCoordinates } from './route-builder.ts';

// toGeoJSON matches GPX tags by their unprefixed names. Leave vendor namespaces intact.
function removePrefix(document: Document, element: Element) {
  if (!element.prefix || !element.localName) return element;
  const replacement = document.createElementNS(element.namespaceURI, element.localName);
  for (const attr of Array.from(element.attributes)) replacement.setAttributeNS(attr.namespaceURI, attr.name, attr.value);
  while (element.firstChild) replacement.appendChild(element.firstChild);
  element.parentNode?.replaceChild(replacement, element);
  return replacement;
}

function normalizeTrackPoint(document: Document, point: Element) {
  // Reject invalid positions before conversion can silently omit them and join the gap.
  const latitude = Number(point.getAttribute('lat')?.trim() || NaN);
  const longitude = Number(point.getAttribute('lon')?.trim() || NaN);
  if (!validCoordinates(longitude, latitude)) throw new ActivityFileError('invalid-gpx');

  // GPX 1.0 allowed speed directly on a point. toGeoJSON reads it from extensions.
  const speed = Array.from(point.children).find((child) => child.localName === 'speed' && child.namespaceURI === point.namespaceURI);
  if (speed) {
    const extensions = point.getElementsByTagNameNS(point.namespaceURI, 'extensions')[0] ?? point.appendChild(document.createElement('extensions'));
    extensions.appendChild(speed);
  }
}

export function parseGpxDocument(data: Buffer) {
  const xml = data.toString('utf8');
  if (xml.includes('<!DOCTYPE')) throw new ActivityFileError('invalid-gpx');
  let document: Document;
  try {
    document = new DOMParser({ onError: onWarningStopParsing, locator: false }).parseFromString(xml, 'application/xml');
  } catch {
    throw new ActivityFileError('invalid-gpx');
  }
  const root = document.documentElement;
  if (root?.localName !== 'gpx') throw new ActivityFileError('invalid-gpx');

  for (const element of Array.from(document.getElementsByTagNameNS(root.namespaceURI, '*'))) {
    const node = removePrefix(document, element);
    if (node.tagName === 'trkpt') normalizeTrackPoint(document, node);
  }

  const children = Array.from(document.documentElement!.children);
  const metadata = children.find((child) => child.tagName === 'metadata');
  const name = (metadata ? Array.from(metadata.children) : children).find((child) => child.tagName === 'name')?.textContent?.trim();
  return { document, name };
}
