import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/site';
import { Locale } from '@/types/content';
import { normalizeSeoPath, getLocalizedPaths } from '@/lib/localized-routes';

export interface SeoMetadataOptions {
  title: string;
  description: string;
  path: string;
  ogType?: 'website' | 'article';
  ogImage?: string;
  ogImageAlt?: string;
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  locale?: Locale;
  noindex?: boolean;
  follow?: boolean;
}

/** Preserve editorial copy without artificial keyword padding. */
export function formatSeoTitle(rawTitle: string): string {
  const clean = rawTitle.replace(/\s*\|\s*Trivio\s*$/i, '').trim();
  return /\bTrivio\b/i.test(clean) ? clean : `${clean} | Trivio`;
}
export function formatSeoDescription(rawDesc: string): string {
  return rawDesc.replace(/\s+/g, ' ').trim();
}

/**
 * Reusable Next.js App Router Metadata Generator.
 * Generates absolute canonical URLs, strict OpenGraph, Twitter Cards,
 * and multi-language hreflang alternates without deprecated tags.
 */
export function constructMetadata({
  title,
  description,
  path,
  ogType = 'website',
  ogImage = '/images/destinations/sula-vineyards.webp',
  ogImageAlt,
  publishedTime,
  modifiedTime,
  author = SITE_CONFIG.name,
  locale = 'en',
  noindex = false,
  follow,
}: SeoMetadataOptions): Metadata {
  const cleanPath = normalizeSeoPath(path);
  const canonicalUrl = `${SITE_CONFIG.canonicalUrl}${cleanPath}`;
  const absoluteImageUrl = ogImage.startsWith('http')
    ? ogImage
    : `${SITE_CONFIG.canonicalUrl}${ogImage.startsWith('/') ? ogImage : `/${ogImage}`}`;

  // Ensure formatted title & description
  const formattedTitle = formatSeoTitle(title);
  const formattedDescription = formatSeoDescription(description);

  const localizedPaths = getLocalizedPaths(cleanPath);
  const languages = localizedPaths
    ? Object.fromEntries(Object.entries(localizedPaths).map(([lang, route]) => [lang, `${SITE_CONFIG.canonicalUrl}${route}`]))
    : undefined;

  const ogLocaleMap: Record<Locale, string> = {
    en: 'en_IN',
    mr: 'mr_IN',
    hi: 'hi_IN',
  };

  const metadata: Metadata = {
    title: { absolute: formattedTitle },
    description: formattedDescription,
    alternates: {
      canonical: canonicalUrl,
      ...(languages ? { languages } : {}),
    },
    robots: {
      index: !noindex,
      follow: follow !== undefined ? follow : !noindex,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
      googleBot: {
        index: !noindex,
        follow: follow !== undefined ? follow : !noindex,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      type: ogType,
      locale: ogLocaleMap[locale] || 'en_IN',
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      title: formattedTitle,
      description: formattedDescription,
      images: [
        {
          url: absoluteImageUrl,
          width: 1200,
          height: 630,
          alt: ogImageAlt || formattedTitle,
        },
      ],
      ...(ogType === 'article'
        ? {
            ...(publishedTime ? { publishedTime } : {}),
            ...(modifiedTime ? { modifiedTime } : {}),
            authors: [author],
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: formattedTitle,
      description: formattedDescription,
      images: [absoluteImageUrl],
      creator: '@sooubh',
    },
  };

  return metadata;
}
