import { createHash } from 'node:crypto';

// The Docs edge cached the previous build under the general release key during
// propagation. Give Docs its own key, shared by the preload and shadow root.
// design/sync.mjs continues to supply the release digest in both templates.
export function designUrl(reference) {
  const [path, release] = reference.split('?v=');
  if (!/^[a-f0-9]{12}$/.test(release)) throw new Error('Missing design release');
  const key = createHash('sha256').update('chemvault-docs:' + release).digest('hex').slice(0, 12);
  return path + '?v=' + key;
}
