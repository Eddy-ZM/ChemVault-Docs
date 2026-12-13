// Annotate ordinary public links at build time. The versioned suite script owns environment URLs.
export function markPublicLinks() {
  function visit(node) {
    const href=node.tagName==='a' && node.properties?.href;
    if (typeof href==='string' && href.startsWith('https://')) {
      const {hostname,pathname,search,hash}=new URL(href);
      const domain=hostname.match(/^(?:(docs|user|download|file|forms|lab|mail|model|notify)\.)?chemvault\.science$/);
      const host=hostname==='chemvault-zh.pages.dev'?'zh':domain?.[1] || (domain?'main':'');
      const landing=pathname==='/' || (host==='model' && pathname==='/molecule') ||
        (host==='main' && pathname==='/pages/public-data') || (host==='download' && pathname==='/help') ||
        (host==='main' && /^\/(?:molecules|knowledge|workbench|search|vault|help)(?:\/[a-z0-9-]+)*$/.test(pathname));
      if (host && landing && !search && !hash) {
        node.properties['data-cv-link']=host==='file'?'files':host;
        if (pathname!=='/') node.properties['data-cv-path']=pathname;
      }
    }
    node.children?.forEach(visit);
  }
  return visit;
}
