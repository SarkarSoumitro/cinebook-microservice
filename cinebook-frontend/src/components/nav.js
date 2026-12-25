// Shared navbar targets + click handling.
//
// Links like Showtimes point at a *section* inside a page
// (e.g. /movie/<id>#showtimes), not just a page. If the user is
// already on that page, React Router navigation is a no-op — the click
// appears dead. stayOnPageScroll() fixes that: when the link target is
// the current page, scroll manually (to the section, or to the top).
export const SHOWTIMES_TO = '/showtimes';
export const COMING_SOON_TO = '/#soon';

export function stayOnPageScroll(currentPathname, to) {
  return (e) => {
    const [targetPath, hash] = to.split('#');
    const path = targetPath || currentPathname; // hash-only link, e.g. "#showtimes"
    if (currentPathname === path) {
      e.preventDefault();
      if (hash) document.getElementById(hash)?.scrollIntoView();
      else window.scrollTo(0, 0);
    }
  };
}
