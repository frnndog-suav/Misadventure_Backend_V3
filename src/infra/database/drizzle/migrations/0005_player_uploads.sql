CREATE TABLE "player_uploads" (
	"id" text PRIMARY KEY NOT NULL,
	"seq" bigint GENERATED ALWAYS AS IDENTITY (sequence name "player_uploads_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"kind" text NOT NULL,
	"asset_id" text NOT NULL,
	"owner_id" text,
	"created_at" timestamp with time zone NOT NULL
);
