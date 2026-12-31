CREATE EXTENSION IF NOT EXISTS postgis;
--> statement-breakpoint
-- Overview only. 0.00009 degrees is about 10 m north/south, less east/west.
-- Keep short lines and simplify each recording leg without joining pauses.
CREATE FUNCTION simplify_route(track geometry) RETURNS geometry
LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT ST_Collect(
    CASE WHEN ST_XMax(geom) - ST_XMin(geom) > 180
      -- Shift a date-line crossing into a continuous longitude range and back.
      THEN ST_ShiftLongitude(ST_Simplify(ST_ShiftLongitude(geom), 0.00009, true))
      ELSE ST_Simplify(geom, 0.00009, true)
    END ORDER BY path
  )
  FROM ST_Dump(track)
$$;
--> statement-breakpoint
CREATE TABLE "completed_activities" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "completed_activities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"garmin_activity_id" bigint,
	"file_sha256" text,
	"activity_type" text NOT NULL,
	"activity_name" text NOT NULL,
	"average_speed" double precision,
	"max_speed" double precision,
	"avg_heart_rate" integer,
	"max_heart_rate" integer,
	"device_manufacturer" text,
	"device_name" text,
	"avg_elevation" double precision,
	"elevation_gain" double precision,
	"begin_timestamp" bigint,
	"calories" double precision,
	"distance" double precision,
	"duration" double precision,
	"location_name" text NOT NULL,
	"moving_duration" double precision,
	"import_source" text NOT NULL,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL,
	"hide_activity" boolean DEFAULT false NOT NULL,
	"route" geometry(MultiLineString,4326),
	"preview" geometry(MultiLineString,4326) GENERATED ALWAYS AS (simplify_route(route)) STORED,
	"measurements" jsonb,
	CONSTRAINT "completed_activities_garmin_activity_id_unique" UNIQUE("garmin_activity_id"),
	CONSTRAINT "completed_activities_file_sha256_unique" UNIQUE("file_sha256")
);
--> statement-breakpoint
-- A whole route can span a city. Index short stretches so a 25 m lookup
-- only needs to check nearby edges, even when many routes overlap.
CREATE TABLE completed_activity_route_parts (
  activity_id integer NOT NULL,
  path geography(LineString,4326) NOT NULL,
  CONSTRAINT completed_activity_route_parts_activity_fk FOREIGN KEY (activity_id) REFERENCES completed_activities(id) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX completed_activity_route_parts_activity_idx ON completed_activity_route_parts (activity_id);
--> statement-breakpoint
CREATE INDEX completed_activity_route_parts_gist ON completed_activity_route_parts USING gist (path);
--> statement-breakpoint
CREATE FUNCTION index_completed_activity_route_parts() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    DELETE FROM completed_activity_route_parts WHERE activity_id = NEW.id;
  END IF;

  -- Group consecutive edges in batches of 64 within each recording leg.
  -- Each batch shares its endpoint with the next, so no distance is lost.
  INSERT INTO completed_activity_route_parts (activity_id, path)
  SELECT NEW.id, ST_MakeLine(edge.geom ORDER BY edge.path[2])::geography
  FROM ST_DumpSegments(NEW.route) AS edge
  GROUP BY edge.path[1], (edge.path[2] - 1) / 64;
  RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE TRIGGER index_completed_activity_route_parts AFTER INSERT OR UPDATE OF route ON completed_activities
FOR EACH ROW EXECUTE FUNCTION index_completed_activity_route_parts();
--> statement-breakpoint
-- Split long edges into pieces of at most 10 m, keeping pauses separate.
CREATE FUNCTION sample_route(track geometry)
RETURNS TABLE (
  leg integer, sample_no bigint, leg_size bigint, metres numeric,
  midpoint geography, piece geometry
)
LANGUAGE sql IMMUTABLE STRICT AS $$
  WITH pieces AS (
    SELECT path[1] AS leg, path[2] AS position, geom AS piece
    FROM ST_DumpSegments(ST_Segmentize(track::geography, 10)::geometry)
    WHERE NOT ST_IsClosed(geom)  -- skip repeated GPS points
  )
  SELECT leg,
         row_number() OVER (PARTITION BY leg ORDER BY position),
         count(*) OVER (PARTITION BY leg),
         ST_Length(piece::geography, false)::numeric,
         ST_LineInterpolatePoint(piece::geography, 0.5, false),
         piece
  FROM pieces
$$;
--> statement-breakpoint
-- Return the unshared parts of a route and their percentage of its GPS distance.
CREATE FUNCTION unique_sections(selected_id integer)
RETURNS TABLE (geometry json, percentage integer)
LANGUAGE sql STABLE AS $$
  WITH samples AS (
    SELECT * FROM sample_route((SELECT route FROM completed_activities WHERE id = selected_id))
  ), unmatched AS (
    -- Any other track within 25 m counts, including crossings and hidden activities.
    SELECT * FROM samples AS sample
    WHERE NOT EXISTS (
      SELECT FROM completed_activity_route_parts AS other
      WHERE other.activity_id <> selected_id
        AND ST_DWithin(other.path, sample.midpoint, 25, false)
    )
  ), runs AS (
    -- Number gaps within each leg. Samples 1, 2, 5, 6 give section IDs 0, 0, 2, 2.
    SELECT *, sample_no - row_number() OVER (PARTITION BY leg ORDER BY sample_no) AS section_id
    FROM unmatched
  ), sections AS (
    SELECT leg, section_id, ST_MakeLine(piece ORDER BY sample_no) AS line, sum(metres) AS metres
    FROM runs
    GROUP BY leg, section_id
    -- Keep short legs only if the entire leg is unique.
    HAVING sum(metres) >= 30 OR count(*) = max(leg_size)
  )
  SELECT ST_AsGeoJSON(coalesce(ST_Collect(line ORDER BY leg, section_id), 'MULTILINESTRING EMPTY'::geometry), 15)::json,
         round(100 * coalesce(sum(metres), 0) / (SELECT sum(metres) FROM samples))::integer
  FROM sections
$$;

--> statement-breakpoint
CREATE TABLE "planned_activities" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "planned_activities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"creator" text DEFAULT 'Waypoints' NOT NULL,
	"location_name" text,
	"meters" double precision NOT NULL,
	"speed" double precision NOT NULL,
	"elevation_gain" integer,
	"plan" jsonb NOT NULL,
	"drive_params" jsonb,
	"drive" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
