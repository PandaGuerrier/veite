// A .zip opened with "Open with Moviess" (the Letterboxd export) arrives as a file URL:
// send it to the import screen instead of letting the router look for a matching route.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (/^(file|content):\/\//i.test(path)) {
      return `/letterboxd-import?file=${encodeURIComponent(path)}`;
    }
  } catch {
    // Never crash on an incoming link: fall back to the default routing.
  }
  return path;
}
