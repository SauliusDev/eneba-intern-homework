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
 ('ultrakill','ULTRAKILL','Steam','Global','Shooter','Dash through a fast-paced retro shooter built around movement and combo scoring.',1229490,2499,32)
) AS catalog(slug,title,platform,region,genre,description,app,retail,rank)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO sellers (name, rating) VALUES
    ('Pixel Vault', 99), ('Key Arcade', 98), ('Game Harbor', 97), ('Level Up Keys', 96)
ON CONFLICT (name) DO NOTHING;

INSERT INTO offers (product_id, seller_id, price_cents)
SELECT p.id, s.id, greatest(199, p.retail_cents * (25 + (p.sales_rank * 17 % 54)) / 100) + ((s.id + p.sales_rank) % 4) * 125
FROM products p CROSS JOIN sellers s
WHERE s.name <> 'Level Up Keys' OR p.sales_rank % 2 = 0
ON CONFLICT (product_id, seller_id) DO NOTHING;

INSERT INTO promotions (id, eyebrow, headline, description, artwork, action_label, action_url)
OVERRIDING SYSTEM VALUE
VALUES (1, 'THE WEEKEND DROP', 'Big worlds. Smaller prices.',
        'From Night City to the Lands Between. Discover game keys from multiple sellers and find your next favorite.',
        '/covers/night-city.jpg', 'Shop the deals', '/store?sort=deals'),
       (2, 'EXPLORE THE LANDS BETWEEN', 'Your next adventure awaits.',
        'Explore dungeons, challenge formidable bosses, and forge your own path to the Elden Throne.',
        '/covers/lands-between.jpg', 'Explore Elden Ring', '/game/elden-ring'),
       (3, 'INDIE PICKS', 'One more run.',
        'Escape the Underworld in Hades and find more games worth getting lost in.',
        '/covers/hades-hero.jpg', 'Explore Hades', '/game/hades')
ON CONFLICT (id) DO NOTHING;
