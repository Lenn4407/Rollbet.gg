-- Catalogue from the live site: same names, prices and drop odds.
insert into public.items(id, name, price, art)
select i - 1, v->>0, (v->>1)::numeric, 'im' || (i - 1) from jsonb_array_elements('[["Doge Santa",40000],["Spec Zeta Biograft Energy Sword",40000],["Undead Prince Robot",40000],["Monstars Visor",40000],["General Protection Fault",40000],["Knight of the Violet Abyss",40000],["Sapphire Starstone of the Federation",40000],["Crybaby",40000],["Metal Horus",40000],["Glaurung the Greedy",40000],["Rock N'' Roll Necktie",40000],["Platinum and Sapphire Circle of..",39609],["Enchanted Ruler",38617],["Dr. Shamrock",38000],["Rusty Spoon",150],["Wooden Buckler",320],["Plain Cap",480],["Tin Crown",700],["Pixel Sword",950],["Lucky Socks",1200],["Neon Visor",1650],["Coder Hoodie",2100],["Bubble Wand",2800],["Retro Boombox",3500],["Jade Mask",4300],["Frost Katana",5200],["Solar Halo",6400],["Candy Cane Axe",7800],["Ghost Lantern",9300],["Ninja Hood",11500],["Magma Gauntlets",13800],["Starlight Wings",16500],["Cyber Katana",19800],["Royal Scepter",24000],["Void Walker",28500],["Phoenix Feather",32000],["Dragon Helm",46000],["Gilded Fedora",52000],["Storm Hammer",60000],["Shadow Cloak",69000],["Crystal Dominus",78000],["Plasma Rifle",89000],["Tesla Wings",99000],["Obsidian Crown",115000],["Celestial Blade",135000],["Golden Antlers",155000],["Eternal Flame",180000],["Warlord Armor",210000],["Galaxy Fedora",245000],["Mythic Aegis",285000],["Titan Gauntlet",330000],["Lunar Scythe",380000],["Emperor Halo",430000],["Infinity Gauntlet",500000]]'::jsonb) with ordinality x(v, i);

insert into public.cases(id, name, price, art)
select i - 1, v->>0, (v->>1)::numeric, 'ch' || (i - 1) from jsonb_array_elements('[["Underworld Case",37520],["Doge Apocalypse",36482],["Hat Heaven",35039],["Layer''s Of Gold",25219],["Deadly Beasts",24432],["Emerald City",23739],["The Bucketeers",19962],["Adurite''s Mystery",19956],["Elemental Horns",19336],["Egg Festival",17616],["Pocket Change",500],["Starter Crate",1200],["Lucky Penny",2500],["Rookie Box",4900],["Pixel Pack",7500],["Neon Nights",11000],["Royal Vault",52000],["Dragon Hoard",68000],["Mythic Relics",85000],["Diamond Dynasty",120000],["Galaxy Elite",175000],["Emperor’s Fortune",250000],["Penny Pouch",250],["Bronze Bucket",800],["Mini Mystery",1500],["Tiny Treasure",3000],["Lucky Clover",6000],["Cyber Crate",15000],["Arctic Cache",22000],["Volcano Vault",33000],["Platinum Prestige",95000],["Oblivion Box",140000],["Celestial Chest",200000],["Titan’s Trove",320000],["Black Market",450000],["Infinity Vault",700000],["God Tier Crate",1000000],["Dust Bin",50],["Spare Change",100],["Sock Drawer",150],["Penny Jar",350],["Rusty Chest",650],["Garage Sale",900],["Lunch Money",1800],["Pocket Lint",2200],["Bargain Bin",3500],["Loose Coins",4200],["Thrift Haul",5500],["Coin Toss",6800],["Mystery Sack",8500],["Gift Wrap",9500],["Daily Drop",12500],["Gilded Vault",150000],["Obsidian Cache",185000],["Solar Flare",225000],["Midas Touch",275000],["Whale Watch",350000],["Dragon Emperor",400000],["Crown Jewels",525000],["Quantum Crate",650000],["Black Hole",800000],["Zeus Armory",950000],["Pharaoh Tomb",1250000],["Atlantis",1600000],["Kraken’s Hoard",2000000],["Infinity War Chest",3000000],["Mythic Mega Box",5000000]]'::jsonb) with ordinality x(v, i);

-- Same small generator the page uses to choose each case's five items, so the tables match what players see.
do $$
declare c record; s bigint; pool int[]; k int; j int; it int; u1 numeric; u2 numeric;
  odds numeric[] := array[0.5, 1.5, 18, 20, 60]; mul numeric[] := array[22, 7, 1.6, 0.95, 0.42];
begin
  for c in select * from public.cases order by id loop
    s := c.id * 7919 + 13; pool := array(select id from public.items order by id);
    for k in 1..5 loop
      s := (s * 1664525 + 1013904223) % 4294967296; u1 := s / 4294967296.0;
      s := (s * 1664525 + 1013904223) % 4294967296; u2 := s / 4294967296.0;
      j := 1 + floor(u1 * cardinality(pool))::int; it := pool[j]; pool := pool[:j-1] || pool[j+1:];
      insert into public.case_drops(case_id, tier, item_id, chance, value)
        values (c.id, k - 1, it, odds[k], greatest(1, round(c.price * mul[k] * (0.97 + u2 * 0.06))));
    end loop;
  end loop;
end $$;
