-- Data fix for wish pictures saved before the parser made them full https
-- addresses (server/api/wishlist/parse.post.ts). No schema change.

-- 25union puts its logo in og:image: give the two known wishes their real
-- product photos (found via <link itemprop="image">)
update public.wishlist_item
set picture = array[to_json('https://25union.com.ua/image/cache/wp/gj/tovar/327-suknja-z-aktsentnym-vyrizom-na-spyni-flow/014-999x999.webp'::text)]
where id = '60fbed23-18ff-4af5-b989-01ff32bce4b8'
  and picture[1] #>> '{}' = '/image/og-logo.jpg';

update public.wishlist_item
set picture = array[to_json('https://25union.com.ua/image/cache/wp/gj/tovar/412-plattja-zi-spidnytseju-trapetsija-stefania/temno-zelene/068-999x999.webp'::text)]
where id = '39e4b827-dada-4702-81b5-dcbc8f5233b9'
  and picture[1] #>> '{}' = '/image/og-logo.jpg';

-- Everything else: "http://…" → "https://…", "//cdn…" → "https://cdn…", and
-- drop bare paths ("/image/…"), which point at our own site and only 404.
-- A wish left with no picture shows its icon
update public.wishlist_item as item
set picture = (
  select coalesce(array_agg(fixed order by n), '{}')
  from (
    select
      n,
      case
        when json_typeof(p) <> 'string' then p
        when p #>> '{}' ilike 'http://%' then to_json('https://' || substr(p #>> '{}', 8))
        when p #>> '{}' like '//%' then to_json('https:' || (p #>> '{}'))
        else p
      end as fixed
    from unnest(item.picture) with ordinality as t(p, n)
    where not (json_typeof(p) = 'string' and p #>> '{}' ~ '^/[^/]')
  ) as cleaned
)
where exists (
  select 1
  from unnest(item.picture) as p
  where json_typeof(p) = 'string'
    and (p #>> '{}' ilike 'http://%' or p #>> '{}' like '/%')
);
