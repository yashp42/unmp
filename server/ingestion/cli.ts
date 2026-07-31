#!/usr/bin/env node
import dotenv from 'dotenv';
import { musicIngestionPipeline } from './ingestionPipeline.js';
import { initFirestore } from '../firestoreService.js';

dotenv.config();

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.log(`
===================================================
🎵 Unmapped Music Ingestion Pipeline CLI
===================================================
Usage:
  npx tsx server/ingestion/cli.ts "<QUERY_OR_URL>" [--overwrite] [--limit=20]

Examples:
  npx tsx server/ingestion/cli.ts "MF DOOM"
  npx tsx server/ingestion/cli.ts "Madvillainy"
  npx tsx server/ingestion/cli.ts "https://open.spotify.com/album/0Et23S3eO34PGsMz2A32vh"
  npx tsx server/ingestion/cli.ts "Radiohead" --overwrite --limit=10
===================================================
`);
    process.exit(0);
  }

  const query = args[0];
  const overwrite = args.includes('--overwrite');
  const limitArg = args.find((a) => a.startsWith('--limit='));
  const limitTracks = limitArg ? parseInt(limitArg.split('=')[1], 10) : 20;

  console.log(`🚀 Ingesting: "${query}"...`);

  // Initialize Firestore
  initFirestore();

  const result = await musicIngestionPipeline.run({
    query,
    overwrite,
    limitTracks
  });

  console.log('\n===================================================');
  console.log('✅ INGESTION COMPLETED');
  console.log('===================================================');
  console.log(`Status:      ${result.success ? 'SUCCESS' : 'FAILED'}`);
  console.log(`Input:       ${result.input}`);
  console.log(`Type:        ${result.resolved_type}`);
  console.log(`Duration:    ${result.duration_ms} ms`);
  console.log('\n📊 Summary:');
  console.log(`  Artists -> Created: ${result.summary.artists_created}, Updated: ${result.summary.artists_updated}, Skipped: ${result.summary.artists_skipped}`);
  console.log(`  Albums  -> Created: ${result.summary.albums_created}, Updated: ${result.summary.albums_updated}, Skipped: ${result.summary.albums_skipped}`);
  console.log(`  Tracks  -> Created: ${result.summary.tracks_created}, Updated: ${result.summary.tracks_updated}, Skipped: ${result.summary.tracks_skipped}`);

  if (result.details.artists.length > 0) {
    console.log('\n👤 Ingested Artist:');
    console.log(`  - ID: ${result.details.artists[0].id} (${result.details.artists[0].name})`);
  }

  if (result.details.albums.length > 0) {
    console.log('\n💿 Ingested Album:');
    console.log(`  - ID: ${result.details.albums[0].id} ("${result.details.albums[0].title}")`);
  }

  if (result.details.tracks.length > 0) {
    console.log(`\n🎵 Ingested Tracks (${result.details.tracks.length}):`);
    result.details.tracks.slice(0, 5).forEach((t) => {
      console.log(`  - ${t.id} -> "${t.title}" (${t.duration})`);
    });
    if (result.details.tracks.length > 5) {
      console.log(`  ... and ${result.details.tracks.length - 5} more tracks.`);
    }
  }

  if (result.errors.length > 0) {
    console.log('\n⚠️ Warnings / Errors:');
    result.errors.forEach((e) => console.log(`  - ${e}`));
  }

  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal CLI Error:', err);
  process.exit(1);
});
