export const data = { permalink: "/robots.txt", eleventyExcludeFromCollections: true };
export function render() { return "User-agent: *\nDisallow: /admin/\n\nSitemap: https://beckmann-elektronik.de/sitemap.xml\n"; }
