UPDATE "agency_settings"
SET
  "facebook_url" = CASE
    WHEN "facebook_url" IS NULL
      OR btrim("facebook_url") = ''
      OR lower(btrim("facebook_url")) ~ '^https?://(www\.)?facebook\.com/alramlahtravels/?$'
      OR lower(btrim("facebook_url")) ~ '^https?://www\.facebook\.com/1292243527316178/?$'
      THEN 'https://facebook.com/1292243527316178'
    ELSE "facebook_url"
  END,
  "instagram_url" = CASE
    WHEN "instagram_url" IS NULL
      OR btrim("instagram_url") = ''
      OR lower(btrim("instagram_url")) ~ '^https?://(www\.)?instagram\.com/alramlahtravels/?$'
      THEN 'https://www.instagram.com/al_ramlah_travels/'
    ELSE "instagram_url"
  END,
  "youtube_url" = CASE
    WHEN "youtube_url" IS NULL
      OR btrim("youtube_url") = ''
      OR lower(btrim("youtube_url")) ~ '^https?://www\.youtube\.com/@alramlahtravels/?$'
      THEN 'https://youtube.com/@alramlahtravels'
    ELSE "youtube_url"
  END,
  "tiktok_url" = CASE
    WHEN "tiktok_url" IS NULL
      OR btrim("tiktok_url") = ''
      OR lower(btrim("tiktok_url")) ~ '^https?://www\.tiktok\.com/@alramlahtravels/?$'
      THEN 'https://tiktok.com/@alramlahtravels'
    ELSE "tiktok_url"
  END,
  "maps_embed_url" = CASE
    WHEN "maps_embed_url" IS NULL
      OR btrim("maps_embed_url") = ''
      OR lower(btrim("maps_embed_url")) ~ '^https?://((www\.)?maps\.google\.com/(maps/?)?|(www\.)?google\.com/maps/?)\?q='
      THEN 'https://maps.google.com/maps?cid=3550691218750626388'
    ELSE "maps_embed_url"
  END
WHERE
  "facebook_url" IS NULL
  OR btrim("facebook_url") = ''
  OR lower(btrim("facebook_url")) ~ '^https?://(www\.)?facebook\.com/alramlahtravels/?$'
  OR lower(btrim("facebook_url")) ~ '^https?://www\.facebook\.com/1292243527316178/?$'
  OR "instagram_url" IS NULL
  OR btrim("instagram_url") = ''
  OR lower(btrim("instagram_url")) ~ '^https?://(www\.)?instagram\.com/alramlahtravels/?$'
  OR "youtube_url" IS NULL
  OR btrim("youtube_url") = ''
  OR lower(btrim("youtube_url")) ~ '^https?://www\.youtube\.com/@alramlahtravels/?$'
  OR "tiktok_url" IS NULL
  OR btrim("tiktok_url") = ''
  OR lower(btrim("tiktok_url")) ~ '^https?://www\.tiktok\.com/@alramlahtravels/?$'
  OR "maps_embed_url" IS NULL
  OR btrim("maps_embed_url") = ''
  OR lower(btrim("maps_embed_url")) ~ '^https?://((www\.)?maps\.google\.com/(maps/?)?|(www\.)?google\.com/maps/?)\?q=';
