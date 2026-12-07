INSERT INTO products (slug, title, platform, region, genre, description, artwork, retail_cents, sales_rank)
SELECT slug, title, platform, region, genre, description, '/covers/' || app || '.jpg', retail, rank
FROM (VALUES
 ('elden-ring','ELDEN RING','Steam','Global','Action RPG','Explore the Lands Between, take on formidable foes, and forge your own path to the Elden Throne.',1245620,5999,1),
 ('cyberpunk-2077','Cyberpunk 2077','GOG','Global','Action RPG','Make a name for yourself in Night City, an open-world metropolis shaped by power, technology, and ambition.',1091500,5999,2),
 ('red-dead-redemption-2','Red Dead Redemption 2','Rockstar','Europe','Adventure','Ride with Arthur Morgan and the Van der Linde gang across the American frontier.',1174180,5999,3),
 ('hades','Hades','Steam','Global','Roguelike','Defy the god of the dead in a fast-paced escape from the Greek underworld.',1145360,2499,4),
 ('stardew-valley','Stardew Valley','Steam','Europe','Simulation','Turn an overgrown plot into a thriving farm and get to know the people of Pelican Town.',413150,1499,5),
 ('hollow-knight','Hollow Knight','Steam','Global','Metroidvania','Travel through the ruins of Hallownest and uncover the secrets beneath a forgotten kingdom.',367520,1499,6),
 ('sekiro','Sekiro: Shadows Die Twice','Steam','Europe','Action','Master precise swordplay as a shinobi in a reimagined Sengoku-era Japan.',814380,5999,7),
 ('doom-eternal','DOOM Eternal','Xbox','Europe','Shooter','Fight through a fast, aggressive campaign as the Doom Slayer.',782330,3999,8),
 ('portal-2','Portal 2','Steam','Global','Puzzle','Solve spatial puzzles in Aperture Science using a portal gun and inventive physics.',620,975,9),
 ('the-witcher-3','The Witcher 3: Wild Hunt','GOG','Global','Action RPG','Play as Geralt of Rivia and follow Ciri’s trail across war-torn kingdoms.',292030,2999,10),
 ('disco-elysium','Disco Elysium – The Final Cut','Steam','Europe','RPG','Investigate a murder in Revachol as a detective with an unusual set of skills.',632470,3999,11),
 ('baldurs-gate-3','Baldur’s Gate 3','GOG','Global','RPG','Gather a party and make choices that shape a journey through the Forgotten Realms.',1086940,5999,12),
 ('days-gone','Days Gone','Steam','Global','Action','Survive the Pacific Northwest as a drifter in a world overrun by Freakers.',1259420,3999,13),
 ('god-of-war','God of War','Steam','Europe','Action','Travel with Kratos and Atreus through the wilderness of the Norse realms.',1593500,4999,14),
 ('forza-horizon-5','Forza Horizon 5','Xbox','Europe','Racing','Race through a diverse open-world recreation of Mexico.',1551360,5999,15),
 ('hi-fi-rush','Hi-Fi RUSH','Xbox','North America','Action','Fight your way through a robot empire in time with the soundtrack.',1817230,2999,16),
 ('ori-will-of-wisps','Ori and the Will of the Wisps','Xbox','Europe','Metroidvania','Explore a hand-painted world and discover Ori’s true destiny.',1057090,2999,17),
 ('dead-cells','Dead Cells','Steam','Global','Roguelike','Battle through a changing island in an action platformer built around repeat runs.',588650,2499,18),
 ('celeste','Celeste','Steam','Global','Platformer','Help Madeline climb a mountain through challenging, carefully crafted platforming.',504230,1999,19),
 ('terraria','Terraria','Steam','North America','Sandbox','Dig, build, and battle across a procedurally generated world.',105600,975,20),
 ('subnautica','Subnautica','Steam','Global','Survival','Dive into an alien ocean, build a habitat, and find out what brought you there.',264710,2999,21),
 ('outer-wilds','Outer Wilds','Steam','Europe','Adventure','Investigate a tiny solar system whose mysteries unfold over a repeating time loop.',753640,2299,22),
 ('slay-the-spire','Slay the Spire','Steam','Global','Strategy','Build a deck and climb a shifting tower full of enemies and events.',646570,2499,23),
 ('risk-of-rain-2','Risk of Rain 2','Steam','North America','Roguelike','Survive escalating waves of enemies on an alien planet.',632360,2499,24),
 ('dave-the-diver','DAVE THE DIVER','Steam','Global','Adventure','Explore the Blue Hole by day and run a sushi restaurant by night.',1868140,1999,25),
 ('balatro','Balatro','Steam','Europe','Strategy','Build unusual poker hands and combine Jokers to beat each blind.',2379780,1499,26),
 ('deaths-door','Death’s Door','Xbox','Europe','Adventure','Reap souls as a crow and investigate a strange world beyond the office.',894020,1999,27),
 ('control','Control Ultimate Edition','GOG','Global','Action','Explore a shifting government building and master supernatural abilities.',870780,3999,28),
 ('resident-evil-4','Resident Evil 4','Steam','Europe','Survival','Follow Leon Kennedy into a remote village on a rescue mission.',2050650,3999,29),
 ('monster-hunter-world','Monster Hunter: World','Steam','Global','Action RPG','Track huge monsters across vibrant ecosystems and craft gear from your hunts.',582010,2999,30),
 ('cult-of-the-lamb','Cult of the Lamb','Steam','Europe','Roguelike','Build a community and venture into strange lands as a possessed lamb.',1313140,2499,31),
 ('ultrakill','ULTRAKILL','Steam','Global','Shooter','Dash through a fast-paced retro shooter built around movement and combo scoring.',1229490,2499,32),
 ('euro-truck-simulator-2','Euro Truck Simulator 2','Steam','Global','Simulation','Build a trucking business and deliver cargo across Europe.',227300,1999,128),
 ('cities-skylines','Cities: Skylines','Steam','Europe','Simulation','Plan neighborhoods, transit, and services for a growing city.',255710,2799,129),
 ('civilization-v','Sid Meier’s Civilization V','Steam','Global','Strategy','Guide a civilization through diplomacy, discovery, and expansion.',8930,2999,131),
 ('homefront','Homefront','Steam','Global','Shooter','Follow the resistance through the story campaign of this first-person shooter.',55100,999,132),
 ('witcher-enhanced','The Witcher: Enhanced Edition Director’s Cut','Steam','Global','Action RPG','Play the original story of Geralt of Rivia.',20900,999,133),
 ('dark-souls-remastered-xbox','Dark Souls: Remastered','Xbox','Global','Action RPG','Return to Lordran in the remastered original Dark Souls for Xbox One. The Global region is illustrative for this demo.',570940,3999,136),
 ('fallout-76-xbox','Fallout 76','Xbox','Global','Action RPG','Explore Appalachia with other vault dwellers in this online RPG for Xbox One. The Global region is illustrative for this demo.',1151340,3999,137),
 ('sonic-mania-xbox','Sonic Mania','Xbox','Global','Platformer','Race through new and familiar levels as Sonic, Tails, or Knuckles on Xbox One. The Global region is illustrative for this demo.',584400,1999,138),
 ('halo-master-chief-collection-xbox','Halo: The Master Chief Collection','Xbox','Global','Shooter','Play six Halo campaigns and their multiplayer modes in one collection for Xbox One. The Global region is illustrative for this demo.',976730,3999,139),
 ('among-us-switch','Among Us','Nintendo','North America','Social deduction','Finish your tasks or find the impostors in the Nintendo Switch edition.',945360,499,140),
 ('wall-world-switch','Wall World','Nintendo','North America','Survival','Mine resources and defend your moving base on Nintendo Switch.',2187290,699,141),
 ('a-short-hike-switch','A Short Hike','Nintendo','North America','Adventure','Climb, glide, and explore Hawk Peak on Nintendo Switch.',1055540,799,142),
 ('downwell-switch','Downwell','Nintendo','North America','Action','Descend a well and time your Gunboots shots in this action game for Nintendo Switch.',360740,299,143),
 ('vampire-survivors-switch','Vampire Survivors','Nintendo','North America','Roguelike','Build a loadout and outlast enemy waves in the Nintendo Switch edition.',1794680,499,144)
) AS catalog(slug,title,platform,region,genre,description,app,retail,rank)
ON CONFLICT (slug) DO UPDATE SET description = EXCLUDED.description
WHERE products.slug IN ('dark-souls-remastered-xbox', 'fallout-76-xbox', 'sonic-mania-xbox', 'halo-master-chief-collection-xbox')
  AND products.description IS DISTINCT FROM EXCLUDED.description;

INSERT INTO sellers (name, rating) VALUES
    ('Pixel Vault', 99), ('Key Arcade', 98), ('Game Harbor', 97), ('Level Up Keys', 96)
ON CONFLICT (name) DO NOTHING;

INSERT INTO categories (type, label, shelf_title, artwork, display_order) VALUES
    ('game', 'Games', 'Top games', '/covers/1245620.jpg', 1),
    ('gift-card', 'Gift cards', 'Best selling gift cards', '/category-covers/playstation-store.jpg', 2),
    ('dlc', 'DLCs', 'Popular DLCs', '/category-covers/shadow-of-the-erdtree.jpg', 3),
    ('top-up', 'Top Ups', 'Direct Top Ups', '/category-covers/fortnite-vbucks.jpg', 4),
    ('software', 'Software', 'Popular software', '/category-covers/wallpaper-engine.jpg', 5)
ON CONFLICT (type) DO UPDATE SET label = EXCLUDED.label, shelf_title = EXCLUDED.shelf_title
WHERE categories.label IS DISTINCT FROM EXCLUDED.label OR categories.shelf_title IS DISTINCT FROM EXCLUDED.shelf_title;

-- Artwork from the publishers' public storefronts and Steam/Xbox catalog CDNs.
INSERT INTO products (slug, type, title, platform, region, genre, description, artwork, retail_cents, sales_rank)
SELECT slug, type, title, platform, region, genre, description, '/category-covers/' || cover, retail, rank
FROM (VALUES
     ('playstation-store-25-usd', 'gift-card', 'PlayStation Store Gift Card $25', 'PlayStation', 'United States', 'Wallet credit',
     'Add $25 to a U.S. PlayStation Store wallet to pick up games, add-ons, and more.', 'playstation-store.jpg', 2500, 101),
    ('steam-wallet-10-usd', 'gift-card', 'Steam Wallet Gift Card $10', 'Steam', 'North America', 'Wallet credit',
     'Add $10 to a U.S. Steam Wallet for purchases in the Steam store.', 'steam-wallet.jpg', 1000, 102),
     ('xbox-gift-card-25-usd', 'gift-card', 'Xbox Gift Card $25', 'Xbox', 'United States', 'Wallet credit',
     'Add $25 to a U.S. Microsoft account for Xbox games, add-ons, and other eligible purchases.', 'xbox-gift-card.jpg', 2500, 103),
    ('nintendo-eshop-20-usd', 'gift-card', 'Nintendo eShop Gift Card $20', 'Nintendo', 'North America', 'Wallet credit',
     'Add $20 to a U.S. Nintendo eShop account for digital games and add-ons.', 'nintendo-eshop.jpg', 2000, 104),
     ('apple-gift-card-25-usd', 'gift-card', 'Apple Gift Card $25', 'Apple', 'North America', 'Wallet credit',
      'Add $25 to a U.S. Apple Account balance for eligible Apple purchases and subscriptions.', 'apple-gift-card.jpg', 2500, 105),
     ('playstation-store-50-usd', 'gift-card', 'PlayStation Store Gift Card $50', 'PlayStation', 'United States', 'Wallet credit',
      'Sample $50 credit for a U.S. PlayStation Store wallet.', 'playstation-store.jpg', 5000, 145),
     ('playstation-store-100-usd', 'gift-card', 'PlayStation Store Gift Card $100', 'PlayStation', 'United States', 'Wallet credit',
      'Sample $100 credit for a U.S. PlayStation Store wallet.', 'playstation-store.jpg', 10000, 146),
     ('xbox-gift-card-50-usd', 'gift-card', 'Xbox Gift Card $50', 'Xbox', 'United States', 'Wallet credit',
      'Sample $50 credit for a U.S. Microsoft account.', 'xbox-gift-card.jpg', 5000, 147),
     ('xbox-gift-card-100-usd', 'gift-card', 'Xbox Gift Card $100', 'Xbox', 'United States', 'Wallet credit',
      'Sample $100 credit for a U.S. Microsoft account.', 'xbox-gift-card.jpg', 10000, 148),
    ('shadow-of-the-erdtree', 'dlc', 'ELDEN RING: Shadow of the Erdtree', 'Steam', 'Global', 'Expansion',
     'Journey to the Land of Shadow and uncover Miquella’s story. Requires the ELDEN RING base game.', 'shadow-of-the-erdtree.jpg', 3999, 106),
    ('phantom-liberty', 'dlc', 'Cyberpunk 2077: Phantom Liberty', 'Steam', 'Global', 'Expansion',
     'Enter Dogtown in a spy thriller starring V and Solomon Reed. Requires the Cyberpunk 2077 base game.', 'phantom-liberty.jpg', 2999, 107),
    ('blood-and-wine', 'dlc', 'The Witcher 3: Blood and Wine', 'Steam', 'Global', 'Expansion',
     'Travel to Toussaint to hunt the beast threatening the duchy. Requires The Witcher 3 base game.', 'blood-and-wine.jpg', 1999, 108),
    ('survivors-of-the-void', 'dlc', 'Risk of Rain 2: Survivors of the Void', 'Steam', 'Global', 'Expansion',
     'Unlock new survivors and enter Void-infested stages. Requires the Risk of Rain 2 base game.', 'survivors-of-the-void.jpg', 1499, 109),
    ('hearts-of-stone', 'dlc', 'The Witcher 3: Hearts of Stone', 'Steam', 'Europe', 'Expansion',
     'Take on Olgierd von Everec’s contract in a new adventure. Requires The Witcher 3 base game.', 'hearts-of-stone.jpg', 999, 110),
    ('fortnite-1000-vbucks', 'top-up', 'Fortnite: 1,000 V-Bucks', 'Xbox', 'Europe', 'In-game currency',
     'Add 1,000 V-Bucks to Fortnite to spend on eligible outfits, emotes, and other in-game items.', 'fortnite-vbucks.jpg', 899, 111),
    ('warframe-75-platinum', 'top-up', 'Warframe: 75 Platinum', 'Warframe', 'Global', 'In-game currency',
     'Add 75 Platinum to use in the Warframe Market for equipment, cosmetics, and other extras.', 'warframe-75-platinum.png', 499, 112),
    ('destiny-triumphant-silver', 'top-up', 'Destiny 2: Triumphant Silver Bundle', 'Steam', 'Global', 'In-game currency',
     'Get 1,700 Silver and the Top Rock Legendary emote. Requires Destiny 2.', 'destiny-silver.jpg', 1499, 113),
    ('warframe-175-platinum', 'top-up', 'Warframe: 175 Platinum', 'Warframe', 'Global', 'In-game currency',
     'Add 175 Platinum to use in the Warframe Market for equipment, cosmetics, and other extras.', 'warframe-175-platinum.png', 999, 114),
    ('destiny-rewards-silver', 'top-up', 'Destiny 2: Triumphant Rewards Silver Bundle', 'Steam', 'Global', 'In-game currency',
     'Get 1,700 Silver and the Cheesy Cha-Cha Legendary emote. Requires Destiny 2.', 'destiny-rewards-silver.jpg', 1499, 115),
    ('wallpaper-engine', 'software', 'Wallpaper Engine', 'Steam', 'Global', 'Desktop customization',
     'Browse, customize, or create animated and interactive desktop wallpapers for Windows.', 'wallpaper-engine.jpg', 499, 116),
    ('rpg-maker-mv', 'software', 'RPG Maker MV', 'Steam', 'Global', 'Game creation',
     'Create and publish role-playing games with a map editor, event system, and built-in assets.', 'rpg-maker-mv.jpg', 7999, 117),
    ('lossless-scaling', 'software', 'Lossless Scaling', 'Steam', 'Global', 'Graphics utility',
     'Upscale windowed games and experiment with frame generation on Windows.', 'lossless-scaling.jpg', 699, 118),
    ('displayfusion', 'software', 'DisplayFusion', 'Steam', 'Global', 'Desktop customization',
     'Manage a multi-monitor Windows desktop with monitor profiles, taskbars, and window shortcuts.', 'displayfusion.jpg', 3999, 119),
     ('rpg-maker-vx-ace', 'software', 'RPG Maker VX Ace', 'Steam', 'Global', 'Game creation',
      'Build classic role-playing games with a tile-based map editor and a scripting system.', 'rpg-maker-vx-ace.jpg', 6999, 120),
     ('free-fire-diamonds', 'top-up', 'Free Fire Diamonds', 'Garena', 'Global', 'In-game currency',
      'Explore a sample Diamonds denomination for Free Fire.', 'free-fire-top-up.jpg', 599, 97),
     ('wuthering-waves-lunites', 'top-up', 'Wuthering Waves Lunites', 'Kuro Games', 'Global', 'In-game currency',
      'Compare a sample Lunites pack for Wuthering Waves.', 'wuthering-waves-top-up.jpg', 599, 98),
      ('mobile-legends-diamonds', 'top-up', 'Mobile Legends Diamonds', 'Moonton', 'Global', 'In-game currency',
       'Browse a sample Diamonds pack for Mobile Legends: Bang Bang.', 'mobile-legends-top-up.jpg', 499, 99),
      ('pubg-mobile-60-uc', 'top-up', 'PUBG Mobile: 60 UC', 'PUBG Mobile', 'Global', 'In-game currency',
       'Compare sample offers for 60 UC in PUBG Mobile. No game account is required.', 'pubg-mobile-uc.jpg', 199, 100),
      ('roblox-400-robux', 'top-up', 'Roblox: 400 Robux', 'Roblox', 'Global', 'In-game currency',
       'The 400 Robux denomination and Global region are illustrative demo values. The demo does not credit a Roblox account.', 'roblox-robux.jpg', 599, 101),
     ('eneba-gift-card-5-eur', 'gift-card', 'Eneba Gift Card €5', 'Eneba', 'Global', 'Wallet credit',
      'A €5 example of Eneba Wallet credit. The demo supplies a sample code only.', 'eneba-gift-5.png', 500, 121),
     ('eneba-gift-card-10-eur', 'gift-card', 'Eneba Gift Card €10', 'Eneba', 'Global', 'Wallet credit',
      'A €10 example of Eneba Wallet credit. The demo supplies a sample code only.', 'eneba-gift-10.png', 1000, 122),
     ('eneba-gift-card-20-eur', 'gift-card', 'Eneba Gift Card €20', 'Eneba', 'Global', 'Wallet credit',
      'A €20 example of Eneba Wallet credit. The demo supplies a sample code only.', 'eneba-gift-20.png', 2000, 123),
     ('eneba-gift-card-25-eur', 'gift-card', 'Eneba Gift Card €25', 'Eneba', 'Global', 'Wallet credit',
      'A €25 example of Eneba Wallet credit. The demo supplies a sample code only.', 'eneba-gift-25.png', 2500, 124),
     ('eneba-gift-card-50-eur', 'gift-card', 'Eneba Gift Card €50', 'Eneba', 'Global', 'Wallet credit',
      'A €50 example of Eneba Wallet credit. The demo supplies a sample code only.', 'eneba-gift-50.png', 5000, 125),
     ('gta-vi-ps5-europe', 'game', 'Grand Theft Auto VI (PS5) PSN Key EUROPE', 'PlayStation', 'Europe', 'Adventure',
      'Compare sample European PS5 offers for Grand Theft Auto VI. Demo keys are not redeemable.', 'gta-vi-ps5.jpg', 7999, 126),
     ('gta-vi-ps5-north-america', 'game', 'Grand Theft Auto VI (PS5) PSN Key NORTH AMERICA', 'PlayStation', 'North America', 'Adventure',
      'Compare sample North American PS5 offers for Grand Theft Auto VI. Demo keys are not redeemable.', 'gta-vi-ps5.jpg', 7999, 127),
     ('dawn-of-war-iv-steam', 'game', 'Warhammer 40,000: Dawn of War IV', 'Steam', 'Global', 'Strategy',
      'Compare sample Global Steam offers for Dawn of War IV. Demo keys are not redeemable.', 'dawn-of-war-iv-steam.jpg', 5999, 134),
     ('dawn-of-war-iv-steam-europe', 'game', 'Warhammer 40,000: Dawn of War IV – Europe', 'Steam', 'Europe', 'Strategy',
      'Compare sample European Steam offers for Dawn of War IV. Demo keys are not redeemable.', 'dawn-of-war-iv-steam.jpg', 5999, 135)
) AS catalog(slug,type,title,platform,region,genre,description,cover,retail,rank)
ON CONFLICT (slug) DO UPDATE SET region = EXCLUDED.region, description = EXCLUDED.description
WHERE products.slug IN ('playstation-store-25-usd', 'playstation-store-50-usd', 'playstation-store-100-usd',
                       'xbox-gift-card-25-usd', 'xbox-gift-card-50-usd', 'xbox-gift-card-100-usd', 'roblox-400-robux')
  AND (products.region, products.description) IS DISTINCT FROM (EXCLUDED.region, EXCLUDED.description);

-- Sample campaign editions use the same near-retail pricing as non-game products.
WITH xbox_campaign_prices(slug, base_price) AS (
    VALUES ('dark-souls-remastered-xbox', 899), ('fallout-76-xbox', 749),
           ('sonic-mania-xbox', 599), ('halo-master-chief-collection-xbox', 849)
), priced_products AS (
    SELECT products.id, retail_cents, sales_rank, base_price,
           type <> 'game' OR slug LIKE 'gta-vi-ps5-%' OR slug LIKE 'dawn-of-war-iv-%' AS near_retail
    FROM products LEFT JOIN xbox_campaign_prices USING (slug)
)
INSERT INTO offers (product_id, seller_id, price_cents)
SELECT p.id, s.id,
       CASE WHEN p.base_price IS NOT NULL THEN p.base_price + ((s.id + p.sales_rank) % 4) * 25
            WHEN p.near_retail THEN p.retail_cents * (90 + (p.sales_rank + s.id) % 10) / 100
            ELSE greatest(199, p.retail_cents * (25 + (p.sales_rank * 17 % 54)) / 100) + ((s.id + p.sales_rank) % 4) * 125
       END
FROM priced_products p CROSS JOIN sellers s
WHERE s.name <> 'Level Up Keys' OR p.sales_rank % 2 = 0
ORDER BY p.near_retail, s.id, p.id
ON CONFLICT (product_id, seller_id) DO NOTHING;

INSERT INTO promotions (id, eyebrow, headline, description, artwork, preview_artwork, action_label, action_url)
OVERRIDING SYSTEM VALUE
VALUES (1, 'SURFSHARK', 'Surfshark VPN offer', 'See the official offer on Eneba.',
        '/eneba-home/hero-surfshark.jpg', '/eneba-home/hero-surfshark-preview.jpg', 'Get Surfshark',
        'https://www.eneba.com/surfshark-promo-surfshark-vpn-unlimited-devices-2-month-trial-key-global'),
       (2, 'ENEBA', '24 Days of Deals', 'Browse the sample advent calendar.',
        '/eneba-home/hero-advent-calendar.jpg', '/eneba-home/hero-advent-calendar-preview.jpg', 'Open now',
        'https://www.eneba.com/promo/eneba-advent-calendar'),
       (3, 'GTA VI', 'Grand Theft Auto VI', 'Compare sample Grand Theft Auto VI offers.',
        '/eneba-home/hero-gta-vi.jpg', '/eneba-home/hero-gta-vi-preview.jpg', 'See the promotion',
        '/promo/gta-6-keys'),
       (4, 'PRICE HACK GAMES', 'Cheap games', 'See the official Eneba offers.',
        '/eneba-home/hero-cheap-games.jpg', '/eneba-home/hero-cheap-games-preview.jpg', 'Browse the promotion',
        '/promo/cheap-games')
ON CONFLICT (id) DO UPDATE SET
  eyebrow = EXCLUDED.eyebrow, headline = EXCLUDED.headline, description = EXCLUDED.description,
  artwork = EXCLUDED.artwork, preview_artwork = EXCLUDED.preview_artwork,
  action_label = EXCLUDED.action_label, action_url = EXCLUDED.action_url
WHERE promotions.preview_artwork = '' OR (promotions.id IN (2, 3, 4) AND promotions.action_url IS DISTINCT FROM EXCLUDED.action_url);
