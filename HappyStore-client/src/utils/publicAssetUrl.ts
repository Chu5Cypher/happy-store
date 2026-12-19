export function resolvePublicAssetUrl(assetUrl: string) {
  const url = assetUrl.trim();
  if (/^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(url)) return url;

  const baseUrl = import.meta.env.BASE_URL.replace(/\/+$/, '');
  return `${baseUrl}/${url.replace(/^\/+/, '')}`;
}
