const categoryAliases = new Map([
  ['hair-braids-barber', 'hair-braiding'],
  ['makeup-nails-lashes', 'makeup-nails'],
  ['photography-media', 'photography-video'],
  ['tech-repairs', 'phone-laptop-repair'],
  ['tutoring-academic', 'tutoring'],
  ['design-printing', 'graphic-design-printing'],
]);

export function canonicalCategorySlug(slug: string) {
  return categoryAliases.get(slug) ?? slug;
}
