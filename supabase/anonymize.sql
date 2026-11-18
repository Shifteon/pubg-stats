UPDATE players
SET name = 'George'
WHERE id = '22067390-4772-4890-a7ff-10841ee4d89a';

UPDATE players
SET name = 'Bob'
WHERE id = '5eb29665-7280-4589-99e8-9fe9e47dbff8';

UPDATE players
SET name = 'Trey'
WHERE id = 'fddc3a0c-d270-43d4-882d-c4ece9edd5c7';

UPDATE players
SET name = 'Beck'
WHERE id = '5bd62cec-2358-47ad-a971-b4825753aec7';

UPDATE teams
SET name = 'Bob, George'
WHERE id = '7968ea2b-417e-47de-87e0-afcfac51e3c2';

UPDATE teams
SET name = 'Bob, Trey'
WHERE id = 'f6e7407e-b01a-4d77-8d5d-661a09fea559';

UPDATE teams
SET name = 'Bob, Beck'
WHERE id = '5130b01b-a307-4939-9d7a-7abd6932f140';

UPDATE teams
SET name = 'Bob, George, Trey, Beck'
WHERE id = '5f4ae0a7-e30b-4f90-9b29-b65697b8416b';

UPDATE teams
SET name = 'Bob, Trey, Beck'
WHERE id = '6f5fd345-ecd6-463f-92eb-df2c597d8943';

UPDATE teams
SET name = 'Bob, George, Beck'
WHERE id = '189647f4-2f08-4353-8b43-14a8f69d7edf';

UPDATE teams
SET name = 'George, Trey, Beck'
WHERE id = 'dab1aaef-67c4-4cb0-9e25-70d27486ec1d';

UPDATE teams
SET name = 'Bob, George, Trey'
WHERE id = '79fb75c1-4188-49b7-8955-05051db9da9b';

UPDATE "auth"."users"
SET email = 'dev@pubg.com'
WHERE id = 'a2085980-5236-4425-a9bb-3afbd572b3fe';
