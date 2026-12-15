-- Arabic text for car features ({ "ar": { "title": "...", "tags": [...] } }).
ALTER TABLE "CarFeature" ADD COLUMN "translations" JSONB NOT NULL DEFAULT '{}';
