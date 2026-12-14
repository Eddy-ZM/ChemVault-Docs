// Annotate ordinary public links at build time. The versioned suite script owns environment URLs.
export function markPublicLinks() {
  function visit(node) {
    const href=node.tagName==='a' && node.properties?.href;
    if (typeof href==='string' && href.startsWith('https://')) {
      const {hostname,pathname,search,hash,port,username,password}=new URL(href);
      const domain=hostname.match(/^(?:(docs|user|download|file|forms|lab|mail|model|notify)\.)?chemvault\.science$/);
      const host=hostname==='chemvault-zh.pages.dev'?'zh':domain?.[1] || (domain?'main':'');
      const landing=pathname==='/' || (host==='model' && /^\/molecules?\/?$/.test(pathname)) ||
        (host==='main' && pathname==='/pages/public-data') ||
        (host==='download' && ['/help', '/apps/chemvault-molecular-model/'].includes(pathname)) ||
        (host==='main' && /^\/(?:molecules|knowledge|workbench|search|vault|help)(?:\/[a-z0-9-]+)*$/.test(pathname));
      // Only mark documented public actions. Do not rewrite sign-in, return
      // destinations, private share links or user-supplied query parameters.
      const action=(host==='model' && pathname==='/molecule/' && /^\?mode=(search|smiles|draw|upload|pdb)$/.test(search)) ||
        (host==='main' && ['/workbench?open=file', '/pages/feedback?type=account'].includes(pathname+search));
      if (host && !hash && !port && !username && !password && ((landing && !search) || action)) {
        node.properties['data-cv-link']=host==='file'?'files':host;
        if (pathname!=='/') node.properties['data-cv-path']=pathname+search;
      }
    }
    node.children?.forEach(visit);
  }
  return visit;
}
