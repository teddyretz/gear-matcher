import type { Foil } from './types';
import { DISCIPLINE_BY_KEY, brandSlug } from './types';
import { primaryDisciplineForFoil } from './matcher';
import { SITES } from '../shared/sites';

export const SITE_URL = SITES.foil.url;

export function foilJsonLd(foil: Foil) {
  const primaryDisc = DISCIPLINE_BY_KEY[primaryDisciplineForFoil(foil)].label;
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${foil.brand} ${foil.model} (${foil.year})`,
    brand: {
      '@type': 'Brand',
      name: foil.brand,
    },
    category: `Hydrofoils > ${primaryDisc}`,
    description: foil.summary,
    url: `${SITE_URL}/foil/${foil.slug}`,
    ...(foil.media?.photo_url ? { image: `${SITE_URL}${foil.media.photo_url}` } : {}),
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'USD',
      lowPrice: foil.price_front_wing,
      highPrice: foil.price_complete,
      offerCount: Math.max(1, foil.buy_links.length),
      availability: 'https://schema.org/InStock',
    },
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'Front Wing Area', value: `${foil.area_cm2} cm²` },
      { '@type': 'PropertyValue', name: 'Wingspan', value: `${foil.wingspan_cm} cm` },
      { '@type': 'PropertyValue', name: 'Aspect Ratio', value: String(foil.aspect_ratio) },
      { '@type': 'PropertyValue', name: 'Ecosystem', value: foil.ecosystem },
    ],
  };
}

export function foilFaqJsonLd(foil: Foil) {
  const primary = DISCIPLINE_BY_KEY[primaryDisciplineForFoil(foil)].label;
  const mastNote =
    foil.mast_stiffness_requirement === 'hm-carbon-required'
      ? 'a high-modulus carbon mast to minimize flex across its wide wingspan'
      : foil.mast_stiffness_requirement === 'carbon-recommended'
        ? 'a standard carbon or stiff alloy mast'
        : 'either an aluminum or carbon mast';

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `What disciplines is the ${foil.brand} ${foil.model} best suited for?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `The ${foil.brand} ${foil.model} (${foil.area_cm2} cm², AR ${foil.aspect_ratio}) is primarily built for ${primary} (${foil.ideal_for}).`,
        },
      },
      {
        '@type': 'Question',
        name: `What rider weight works best on the ${foil.brand} ${foil.model}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `The ${foil.area_cm2} cm² size fits riders around ${foil.rider_weight_range_kg.min} to ${foil.rider_weight_range_kg.max} kg (${Math.round(foil.rider_weight_range_kg.min * 2.20462)} to ${Math.round(foil.rider_weight_range_kg.max * 2.20462)} lbs) depending on wind, wave size, and skill level.`,
        },
      },
      {
        '@type': 'Question',
        name: `What mast length and ecosystem does the ${foil.brand} ${foil.model} use?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `It mounts to the ${foil.ecosystem} fuselage/mast ecosystem. Recommended mast length is ${foil.recommended_mast_cm.min} to ${foil.recommended_mast_cm.max} cm (${foil.recommended_mast_cm.ideal} cm ideal), paired with ${mastNote}.`,
        },
      },
      {
        '@type': 'Question',
        name: `What other sizes are available in the ${foil.brand} ${foil.series} range?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `The ${foil.series} series spans ${foil.available_sizes_cm2.join(', ')} cm², paired typically with a ~${foil.stabilizer_area_cm2} cm² stabilizer on this size.`,
        },
      },
    ],
  };
}

export function brandCollectionJsonLd(brand: string, foils: Foil[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${brand} Hydrofoils: Specs, Sizing & Ecosystem Guide`,
    url: `${SITE_URL}/brand/${brandSlug(brand)}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: foils.length,
      itemListElement: foils.map((foil, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: `${foil.brand} ${foil.model}`,
        url: `${SITE_URL}/foil/${foil.slug}`,
      })),
    },
  };
}
