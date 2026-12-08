ALTER TABLE "Upload" ADD COLUMN "contentHash" TEXT
  GENERATED ALWAYS AS (encode(sha256("audio"), 'hex')) STORED NOT NULL;
