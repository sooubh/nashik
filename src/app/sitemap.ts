import { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/config/site';
import { DESTINATIONS_DATA } from '@/data/destinationsData';
import { ALL_CATEGORIES } from '@/data/categoriesData';
import { ALL_REGIONAL_CITIES } from '@/data/regionalCities';
import { GUIDES_DATA } from '@/data/guidesData';
import { BLOG_POSTS_DATA } from '@/data/blogData';
import { getIndexedTags } from '@/lib/tags';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_CONFIG.canonicalUrl;

  // Static platform & directory hub pages
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${baseUrl}/places`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${baseUrl}/destinations`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${baseUrl}/guides`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/blog`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/kumbh`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${baseUrl}/trivio`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${baseUrl}/contact`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/delete-account`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/data-safety`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/privacy-policy`, changeFrequency: 'yearly', priority: 0.6 },
    { url: `${baseUrl}/terms-of-use`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${baseUrl}/cookies-policy`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${baseUrl}/disclaimer`, changeFrequency: 'yearly', priority: 0.5 },
  ];

  // Category & Regional City routes (en, mr, hi)
  const destinationSlugs = [...ALL_CATEGORIES, ...ALL_REGIONAL_CITIES];
  const destinationRoutes: MetadataRoute.Sitemap = destinationSlugs.flatMap((slug) => [
    {
      url: `${baseUrl}/destinations/${slug}`,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/mr/destinations/${slug}`,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/hi/destinations/${slug}`,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
  ]);

  // Destination / Place routes (en, mr, hi)
  const placeRoutes: MetadataRoute.Sitemap = DESTINATIONS_DATA.flatMap((place) => [
    {
      url: `${baseUrl}/places/${place.slug}`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/mr/places/${place.slug}`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/hi/places/${place.slug}`,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
  ]);

  // Guide routes (en, mr, hi) with accurate lastModified from content
  const guideRoutes: MetadataRoute.Sitemap = GUIDES_DATA.flatMap((guide) => {
    const guideLastMod = guide.lastUpdated;
    return [
      {
        url: `${baseUrl}/guides/${guide.slug}`,
        ...(guideLastMod ? { lastModified: guideLastMod } : {}),
        changeFrequency: 'weekly',
        priority: 0.8,
      },
      {
        url: `${baseUrl}/mr/guides/${guide.slug}`,
        ...(guideLastMod ? { lastModified: guideLastMod } : {}),
        changeFrequency: 'weekly',
        priority: 0.8,
      },
      {
        url: `${baseUrl}/hi/guides/${guide.slug}`,
        ...(guideLastMod ? { lastModified: guideLastMod } : {}),
        changeFrequency: 'weekly',
        priority: 0.8,
      },
    ];
  });

  // Blog routes: omit lastModified until an editorial update date is available.
  const blogRoutes: MetadataRoute.Sitemap = BLOG_POSTS_DATA.flatMap((post) => {
    return [
      {
        url: `${baseUrl}/blog/${post.slug}`,
        changeFrequency: 'weekly',
        priority: 0.8,
      },
      {
        url: `${baseUrl}/mr/blog/${post.slug}`,
        changeFrequency: 'weekly',
        priority: 0.8,
      },
      {
        url: `${baseUrl}/hi/blog/${post.slug}`,
        changeFrequency: 'weekly',
        priority: 0.8,
      },
    ];
  });

  const tagRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/tags` },
    ...getIndexedTags().map(tag => ({ url: `${baseUrl}/tags/${tag.slug}` })),
  ];
  return [...staticRoutes, ...destinationRoutes, ...placeRoutes, ...guideRoutes, ...blogRoutes, ...tagRoutes];
}
