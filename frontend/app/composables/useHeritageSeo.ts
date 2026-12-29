export function useHeritageSeo(path: string, label: string, title: string, description: string) {
  const detail = path.startsWith('/heritage/')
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
          ...(detail ? [{ '@type': 'ListItem', position: 2, name: '日本の世界遺産一覧', item: publicOrigin + '/heritage-japan' }] : []),
          { '@type': 'ListItem', position: detail ? 3 : 2, name: label, item: url },
        ],
      }).replaceAll('<', '\\u003c'),
    }],
  })
}
