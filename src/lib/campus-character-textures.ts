// The showroom uses these same UV atlases as all seventeen campus models.
const variants: Record<string, string> = {
  'color-original.jpg': '/art/entry-uniforms.webp',
  'orm-original.jpg': '/models/cadet-showroom/surface-mobile.webp',
  'normal-original.png': '/models/cadet-showroom/normal-mobile.webp',
};

export function compactCharacterTexture(url: string, fullColor = false): string {
  const name = url.slice(url.lastIndexOf('/') + 1);
  if (fullColor && name === 'color-original.jpg') return url;
  return Object.hasOwn(variants, name) ? variants[name] : url;
}
