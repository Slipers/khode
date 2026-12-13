-- Géographie simplifiée : vraies villes, valeurs arrondies pour les exercices.
CREATE TABLE regions (
  id INTEGER PRIMARY KEY,
  nom TEXT,
  superficie INTEGER
);
CREATE TABLE departements (
  code INTEGER PRIMARY KEY,
  nom TEXT,
  region_id INTEGER,
  prefecture_id INTEGER,
  FOREIGN KEY (region_id) REFERENCES regions (id),
  FOREIGN KEY (prefecture_id) REFERENCES communes (id)
);
CREATE TABLE communes (
  id INTEGER PRIMARY KEY,
  nom TEXT,
  dep INTEGER,
  population INTEGER,
  altitude INTEGER,
  superficie REAL,
  FOREIGN KEY (dep) REFERENCES departements (code)
);
INSERT INTO regions VALUES
(11, 'Île-de-France', 12011),
(53, 'Bretagne', 27208),
(75, 'Nouvelle-Aquitaine', 84036),
(76, 'Occitanie', 72724),
(84, 'Auvergne-Rhône-Alpes', 69711),
(94, 'Corse', 8680);
INSERT INTO departements VALUES
(23, 'Creuse', 75, 14),
(29, 'Finistère', 53, 25),
(30, 'Gard', 76, 7),
(31, 'Haute-Garonne', 76, 5),
(33, 'Gironde', 75, 11),
(34, 'Hérault', 76, 1),
(35, 'Ille-et-Vilaine', 53, 27),
(48, 'Lozère', 76, 9),
(63, 'Puy-de-Dôme', 84, 23),
(64, 'Pyrénées-Atlantiques', 75, 16),
(69, 'Rhône', 84, 21),
(73, 'Savoie', 84, 18),
(75, 'Paris', 11, 29),
(78, 'Yvelines', 11, 30);
INSERT INTO communes VALUES
(1, 'Montpellier', 34, 302000, 27, 56.9),
(2, 'Béziers', 34, 79000, 70, 95.5),
(3, 'Sète', 34, 44000, 4, 24.2),
(4, 'Lattes', 34, 17000, 3, 27.8),
(5, 'Toulouse', 31, 504000, 146, 118.3),
(6, 'Muret', 31, 25000, 169, 57.8),
(7, 'Nîmes', 30, 148000, 40, 161.9),
(8, 'Alès', 30, 44000, 135, 23.2),
(9, 'Mende', 48, 12000, 731, 36.6),
(10, 'Langogne', 48, 3000, 912, 33.0),
(11, 'Bordeaux', 33, 261000, 8, 49.4),
(12, 'Arcachon', 33, 12000, 5, 7.6),
(13, 'Mérignac', 33, 74000, 35, 48.2),
(14, 'Guéret', 23, 13000, 436, 26.2),
(15, 'Aubusson', 23, 3000, 450, 19.2),
(16, 'Pau', 64, 77000, 207, 31.5),
(17, 'Bayonne', 64, 52000, 4, 21.7),
(18, 'Chambéry', 73, 59000, 270, 21.0),
(19, 'Val-d''Isère', 73, 2000, 1850, 94.4),
(20, 'Tignes', 73, 2000, 2100, 81.6),
(21, 'Lyon', 69, 522000, 173, 47.9),
(22, 'Villeurbanne', 69, 157000, 170, 14.5),
(23, 'Clermont-Ferrand', 63, 147000, 358, 42.7),
(24, 'Mont-Dore', 63, 1000, 1050, 35.1),
(25, 'Quimper', 29, 64000, 41, 84.5),
(26, 'Brest', 29, 140000, 34, 49.5),
(27, 'Rennes', 35, 222000, 30, 50.4),
(28, 'Saint-Malo', 35, 47000, 8, 36.6),
(29, 'Paris', 75, 2133000, 35, 105.4),
(30, 'Versailles', 78, 84000, 132, 26.2),
(31, 'Saint-Germain-en-Laye', 78, 45000, 78, 51.9);
