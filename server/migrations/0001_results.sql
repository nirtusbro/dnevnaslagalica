-- A player is whoever holds a key. Only a hash of the key is kept, as the id.
CREATE TABLE players (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  joined INTEGER NOT NULL
);

-- One row for each player on each day: the first result they posted.
-- `scores` is the points of the five games as JSON, `share` the code of the link to this result.
CREATE TABLE results (
  day INTEGER NOT NULL,
  player TEXT NOT NULL REFERENCES players (id),
  points INTEGER NOT NULL,
  scores TEXT NOT NULL,
  share TEXT NOT NULL UNIQUE,
  at INTEGER NOT NULL,
  PRIMARY KEY (day, player)
);
CREATE INDEX results_by_points ON results (day, points DESC, at);

-- How many players have each number of points on a day. A place on the list is worked out from
-- these few rows, so opening it costs the same with ten players as with ten thousand.
CREATE TABLE tallies (
  day INTEGER NOT NULL,
  points INTEGER NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, points)
);
