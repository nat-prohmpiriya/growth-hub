/**
 * Seed product keys. These are the products growth-hub markets.
 * The list is a convenience for seeding/labels — the source of truth is the DB
 * (products collection). Adding a product in the dashboard is enough; this const
 * only pre-fills the first two.
 */

export const SEED_PRODUCTS = [
  {
    key: "mubazi",
    name: "MuBazi",
    domain: "mubazi.com",
    siteUrl: "sc-domain:mubazi.com",
  },
  {
    key: "talelingo",
    name: "TaleLingo",
    domain: "talelingo.app",
    siteUrl: "sc-domain:talelingo.app",
  },
] as const;
