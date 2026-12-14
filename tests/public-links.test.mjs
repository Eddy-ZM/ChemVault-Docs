import test from 'node:test';
import assert from 'node:assert/strict';
import { markPublicLinks } from '../src/public-links.mjs';

function annotate(href) {
  const properties = { href };
  markPublicLinks()({ children: [{ tagName: 'a', properties }] });
  return properties;
}

test('documented public actions preserve paths, modes and the original production URL', () => {
  const paths = {
    main: ['/', '/workbench', '/workbench?open=file', '/pages/feedback?type=account', '/vault'],
    model: ['/molecule', '/molecule/', '/molecules/', ...['draw','smiles','upload','search','pdb'].map(m => '/molecule/?mode=' + m)],
    download: ['/apps/chemvault-molecular-model/'],
  };
  for (const [site, routes] of Object.entries(paths)) {
    for (const path of routes) {
      const href = 'https://' + (site === 'main' ? '' : site + '.') + 'chemvault.science' + path;
      const props = annotate(href);
      assert.equal(props.href, href);
      assert.equal(props['data-cv-link'], site);
      assert.equal(props['data-cv-path'] ?? '/', path);
    }
  }
});

test('other origins, account flows and unknown parameters are left alone', () => {
  for (const href of [
    'https://chemvault.science.invalid/workbench',
    'https://chemvault.science:1234/workbench',
    'https://example@chemvault.science/workbench',
    'https://user.chemvault.science/login?returnTo=/',
    'https://file.chemvault.science/share/example',
    'https://model.chemvault.science/molecule/?mode=draw&extra=1',
    'https://model.chemvault.science/molecule/?mode=unknown',
    'https://chemvault.science/workbench#workspace=example',
    'https://chemvault.science/pages/feedback?type=unrelated',
  ]) assert.deepEqual(annotate(href), { href });
});
