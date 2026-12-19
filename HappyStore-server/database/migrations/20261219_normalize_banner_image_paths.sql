USE happystore;

UPDATE banners
SET image_url = CASE slug
  WHEN 'featured-racing-car' THEN '/images/banners/hot-wheels-bmw-m4-gt3.png'
  WHEN 'featured-playdoh-icecream' THEN '/images/banners/play-doh-ice-cream.png'
  WHEN 'featured-pokemon-chaos-rising' THEN '/images/banners/pokemon-chaos-rising.png'
  WHEN 'featured-rastar-ferrari' THEN '/images/banners/rastar-ferrari.png'
  ELSE image_url
END
WHERE slug IN (
  'featured-racing-car',
  'featured-playdoh-icecream',
  'featured-pokemon-chaos-rising',
  'featured-rastar-ferrari'
);
