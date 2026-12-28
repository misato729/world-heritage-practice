export function useHeritageSeo(path: string, label: string, title: string, description: string) {
  const url = publicOrigin + path
  useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogUrl: url,
    twitterTitle: title, twitterDescription: description })
  useHead({
    link: [{ rel: 'canonical', href: url }],
    script: [{
      key: 'heritage-breadcrumbs', type: 'application/ld+json',
      textContent: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE.name, item: publicOrigin + '/' },
          { '@type': 'ListItem', position: 2, name: label, item: url },
        ],
      }).replaceAll('<', '\\u003c'),
    }],
  })
}
