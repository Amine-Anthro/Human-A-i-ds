-- Seed minimal pour tester les 3 mini-jeux en local.
-- Idempotent : on nettoie les tables de contenu avant d'insérer.

-- Windows/PowerShell lit les .sql en WIN1252 par défaut, ce qui casse les
-- accents et caractères spéciaux (ᵉ, é, etc.). On force UTF-8 côté client.
SET client_encoding TO 'UTF8';

BEGIN;

DELETE FROM "Contributions";
DELETE FROM "UserDailyProgresses";
DELETE FROM "QuizSessions";
DELETE FROM "UserPreferences";
DELETE FROM "Questions";
DELETE FROM "QuizThemes";
DELETE FROM "DailyWords";
DELETE FROM "MemoryCardSets";
DELETE FROM "Causes";
DELETE FROM "Ongs";

-- ── ONG partenaires ─────────────────────────────────────────────────────────
-- 5 ONG internationales parmi les plus reconnues et fiables.
-- Chaque ONG a SA métaphore (visible à l'onboarding) : rend l'impact concret,
-- dans l'esprit FreeRice.
INSERT INTO "Ongs" (
  "Name", "ShortName", "LogoUrl", "Description", "Website", "DonationUrl",
  "MetaphorType", "MetaphorLabelSingular", "MetaphorLabelPlural", "UnitsPerMillicent"
) VALUES
  ('Médecins Sans Frontières', 'MSF',
   NULL,
   'Assistance médicale d''urgence dans les zones de conflit, épidémies et catastrophes naturelles. Présent dans 75+ pays.',
   'https://www.msf.org', 'https://www.msf.org/donate',
   'pills', 'comprimé', 'comprimés', 0.08),

  ('UNICEF', 'UNICEF',
   NULL,
   'Droits et survie des enfants : santé, nutrition, éducation, eau potable. Agence de l''ONU présente dans 190+ pays.',
   'https://www.unicef.org', 'https://www.unicef.org/donate',
   'water', 'ml d''eau', 'ml d''eau', 2.0),

  ('Comité International de la Croix-Rouge', 'CICR',
   NULL,
   'Protection des victimes de conflits armés et rétablissement des liens familiaux entre proches séparés par la guerre.',
   'https://www.icrc.org', 'https://www.icrc.org/en/donate',
   'letters', 'lettre', 'lettres', 0.01),

  ('Programme Alimentaire Mondial', 'PAM',
   NULL,
   'Plus grande organisation humanitaire mondiale contre la faim. Prix Nobel de la Paix 2020. Active dans 120+ pays.',
   'https://www.wfp.org', 'https://donate.wfp.org',
   'rice', 'grain de riz', 'grains de riz', 5.0),

  ('Haut Commissariat des Nations Unies pour les Réfugiés', 'HCR',
   NULL,
   'Protection et assistance aux personnes déplacées et réfugiées. Présent dans 135+ pays.',
   'https://www.unhcr.org', 'https://www.unhcr.org/donate',
   'shelter', 'm² d''abri', 'm² d''abri', 0.005);

-- ── Causes actives (2 par ONG, déclinaison géographique / crise) ────────────
INSERT INTO "Causes" ("Name", "Description", "IsActive", "OngId") VALUES
  -- MSF
  ('Soudan — urgence médicale',
   'Soins aux populations déplacées par le conflit au Soudan.', true,
   (SELECT "Id" FROM "Ongs" WHERE "ShortName" = 'MSF')),
  ('Gaza — urgence médicale',
   'Cliniques mobiles et hôpitaux de campagne à Gaza.', true,
   (SELECT "Id" FROM "Ongs" WHERE "ShortName" = 'MSF')),

  -- UNICEF
  ('Yémen — enfants en crise',
   'Nutrition, vaccination et accès à l''eau pour les enfants yéménites.', true,
   (SELECT "Id" FROM "Ongs" WHERE "ShortName" = 'UNICEF')),
  ('Sahel — eau & éducation',
   'Forages, écoles et protection des enfants au Mali, Niger et Burkina Faso.', true,
   (SELECT "Id" FROM "Ongs" WHERE "ShortName" = 'UNICEF')),

  -- CICR
  ('Ukraine — familles séparées',
   'Rétablissement des liens familiaux entre proches séparés par la guerre.', true,
   (SELECT "Id" FROM "Ongs" WHERE "ShortName" = 'CICR')),
  ('Syrie — détenus & disparus',
   'Visites aux détenus et transmission de messages aux familles.', true,
   (SELECT "Id" FROM "Ongs" WHERE "ShortName" = 'CICR')),

  -- PAM
  ('Corne de l''Afrique — famine',
   'Rations d''urgence pour l''Éthiopie, la Somalie et le Soudan du Sud.', true,
   (SELECT "Id" FROM "Ongs" WHERE "ShortName" = 'PAM')),
  ('Afghanistan — insécurité alimentaire',
   'Distribution de vivres aux familles afghanes touchées par la crise.', true,
   (SELECT "Id" FROM "Ongs" WHERE "ShortName" = 'PAM')),

  -- HCR
  ('Rohingyas — Bangladesh',
   'Abris et protection dans les camps de réfugiés de Cox''s Bazar.', true,
   (SELECT "Id" FROM "Ongs" WHERE "ShortName" = 'HCR')),
  ('Tchad — réfugiés soudanais',
   'Camps d''urgence pour les familles fuyant le conflit soudanais.', true,
   (SELECT "Id" FROM "Ongs" WHERE "ShortName" = 'HCR'));

-- ── Thèmes Quiz + questions ─────────────────────────────────────────────────
INSERT INTO "QuizThemes" ("Name", "Icon") VALUES
  ('Culture générale', '🌍'),
  ('Géographie', '🗺️');

INSERT INTO "Questions" ("ThemeId", "Text", "Answers", "Explanation", "Difficulty")
SELECT t."Id", q."Text", q."Answers"::jsonb, q."Explanation", q."Difficulty"
FROM "QuizThemes" t
CROSS JOIN LATERAL (VALUES
  ('Culture générale', 'Quelle est la capitale de la France ?',
    '[{"Text":"Paris","IsCorrect":true},{"Text":"Lyon","IsCorrect":false},{"Text":"Marseille","IsCorrect":false},{"Text":"Toulouse","IsCorrect":false}]',
    'Paris est la capitale de la France depuis le VIᵉ siècle.', 1),
  ('Culture générale', 'Qui a peint la Joconde ?',
    '[{"Text":"Léonard de Vinci","IsCorrect":true},{"Text":"Michel-Ange","IsCorrect":false},{"Text":"Raphaël","IsCorrect":false},{"Text":"Botticelli","IsCorrect":false}]',
    'Œuvre peinte entre 1503 et 1519 par Léonard de Vinci.', 1),
  ('Culture générale', 'Combien de continents compte la Terre ?',
    '[{"Text":"5","IsCorrect":false},{"Text":"6","IsCorrect":false},{"Text":"7","IsCorrect":true},{"Text":"8","IsCorrect":false}]',
    'Afrique, Amérique du Nord, Amérique du Sud, Antarctique, Asie, Europe, Océanie.', 1),
  ('Culture générale', 'En quelle année l''homme a-t-il marché sur la Lune ?',
    '[{"Text":"1959","IsCorrect":false},{"Text":"1969","IsCorrect":true},{"Text":"1975","IsCorrect":false},{"Text":"1981","IsCorrect":false}]',
    'Neil Armstrong, mission Apollo 11, 20 juillet 1969.', 2),
  ('Culture générale', 'Quelle planète est la plus proche du Soleil ?',
    '[{"Text":"Vénus","IsCorrect":false},{"Text":"Mars","IsCorrect":false},{"Text":"Mercure","IsCorrect":true},{"Text":"Terre","IsCorrect":false}]',
    'Mercure orbite à environ 58 millions de km du Soleil.', 1),
  ('Culture générale', 'Qui a écrit « Les Misérables » ?',
    '[{"Text":"Émile Zola","IsCorrect":false},{"Text":"Victor Hugo","IsCorrect":true},{"Text":"Gustave Flaubert","IsCorrect":false},{"Text":"Alexandre Dumas","IsCorrect":false}]',
    'Victor Hugo a publié ce roman en 1862.', 2),
  ('Géographie', 'Quel est le plus long fleuve du monde ?',
    '[{"Text":"Amazone","IsCorrect":false},{"Text":"Nil","IsCorrect":true},{"Text":"Yangzi Jiang","IsCorrect":false},{"Text":"Mississippi","IsCorrect":false}]',
    'Le Nil fait environ 6 650 km (certaines sources placent l''Amazone devant).', 2),
  ('Géographie', 'Quelle est la capitale de l''Australie ?',
    '[{"Text":"Sydney","IsCorrect":false},{"Text":"Melbourne","IsCorrect":false},{"Text":"Canberra","IsCorrect":true},{"Text":"Perth","IsCorrect":false}]',
    'Canberra a été choisie comme capitale en 1908.', 2),
  ('Géographie', 'Combien d''États composent les États-Unis ?',
    '[{"Text":"48","IsCorrect":false},{"Text":"50","IsCorrect":true},{"Text":"51","IsCorrect":false},{"Text":"52","IsCorrect":false}]',
    'Hawaï et l''Alaska sont les 49ᵉ et 50ᵉ États (1959).', 1),
  ('Géographie', 'Dans quel pays se trouve le Machu Picchu ?',
    '[{"Text":"Pérou","IsCorrect":true},{"Text":"Bolivie","IsCorrect":false},{"Text":"Mexique","IsCorrect":false},{"Text":"Équateur","IsCorrect":false}]',
    'Cité inca construite au XVᵉ siècle dans les Andes péruviennes.', 1),
  ('Géographie', 'Quel océan est le plus grand ?',
    '[{"Text":"Atlantique","IsCorrect":false},{"Text":"Indien","IsCorrect":false},{"Text":"Pacifique","IsCorrect":true},{"Text":"Arctique","IsCorrect":false}]',
    'Le Pacifique couvre environ un tiers de la surface de la Terre.', 1),
  ('Géographie', 'Quel pays a pour capitale Tokyo ?',
    '[{"Text":"Chine","IsCorrect":false},{"Text":"Corée du Sud","IsCorrect":false},{"Text":"Japon","IsCorrect":true},{"Text":"Thaïlande","IsCorrect":false}]',
    'Tokyo est la capitale du Japon depuis 1868.', 1)
) AS q("Theme", "Text", "Answers", "Explanation", "Difficulty")
WHERE t."Name" = q."Theme";

-- Wordle — un mot par jour, en rotation (5 lettres, sans accent)
INSERT INTO "DailyWords" ("Word", "Hint") VALUES
  ('PARIS', 'Capitale européenne'),
  ('MONDE', 'Tout ce qui nous entoure'),
  ('TENTE', 'Abri de toile'),
  ('PUITS', 'On y tire de l’eau'),
  ('GRAIN', 'De riz ou de blé'),
  ('SAHEL', 'Bande de terre au sud du Sahara'),
  ('NIGER', 'Pays et fleuve d’Afrique'),
  ('YEMEN', 'Pays du sud de la péninsule Arabique'),
  ('SYRIE', 'Pays du Proche-Orient'),
  ('KENYA', 'Pays d’Afrique de l’Est'),
  ('HAITI', 'Pays des Caraïbes'),
  ('CONGO', 'Fleuve d’Afrique centrale'),
  ('TCHAD', 'Pays et lac d’Afrique'),
  ('LIBAN', 'Pays du cèdre'),
  ('DROIT', 'Le DIH en est un, humanitaire'),
  ('SANTE', 'Le bien le plus précieux'),
  ('SOINS', 'Ce que donne une infirmière'),
  ('ECOLE', 'On y apprend à lire'),
  ('REPAS', 'Moment où l’on mange'),
  ('AIDER', 'Porter secours'),
  ('UNION', 'Elle fait la force');

-- Memory — un set de 8 paires par jour, en rotation
INSERT INTO "MemoryCardSets" ("Name", "Cards") VALUES
  ('Solidarité internationale',
   '[
     {"Label":"Santé","Emoji":"🏥"},
     {"Label":"Eau","Emoji":"💧"},
     {"Label":"Éducation","Emoji":"📚"},
     {"Label":"Alimentation","Emoji":"🍽️"},
     {"Label":"Abri","Emoji":"🏠"},
     {"Label":"Énergie","Emoji":"⚡"},
     {"Label":"Paix","Emoji":"🕊️"},
     {"Label":"Climat","Emoji":"🌱"}
   ]'::jsonb),
  ('Sur le terrain',
   '[
     {"Label":"Ambulance","Emoji":"🚑"},
     {"Label":"Avion","Emoji":"✈️"},
     {"Label":"Camion","Emoji":"🚚"},
     {"Label":"Tente","Emoji":"⛺"},
     {"Label":"Médecin","Emoji":"🧑‍⚕️"},
     {"Label":"Radio","Emoji":"📻"},
     {"Label":"Carte","Emoji":"🗺️"},
     {"Label":"Colis","Emoji":"📦"}
   ]'::jsonb),
  ('Premiers besoins',
   '[
     {"Label":"Riz","Emoji":"🍚"},
     {"Label":"Pain","Emoji":"🍞"},
     {"Label":"Lait","Emoji":"🥛"},
     {"Label":"Savon","Emoji":"🧼"},
     {"Label":"Lit","Emoji":"🛏️"},
     {"Label":"Lampe","Emoji":"🔦"},
     {"Label":"Vêtements","Emoji":"🧥"},
     {"Label":"Médicament","Emoji":"💊"}
   ]'::jsonb);

COMMIT;
