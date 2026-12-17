#!/usr/bin/env node
import { prisma } from '../src/config/prisma.js';
import { getES } from '../src/search/elasticsearch.js';
import { config } from '../src/config/index.js';
import { toListingSearchDocument } from '../src/search/listingDocument.js';

async function reindex() {
  if (!config.elastic.enabled) {
    console.log('Skipping listings reindex because Elasticsearch is disabled.');
    process.exit(0);
  }
  const client = getES();
  const index = config.elastic.index;
  const pageSize = 500;
  console.log('Starting reindex to', index);
  let page = 0;
  while (true) {
    const listings = await prisma.listing.findMany({ skip: page * pageSize, take: pageSize, include: { category: true } });
    if (!listings || listings.length === 0) break;
    const body = [];
    for (const l of listings) {
      body.push({ index: { _index: index, _id: String(l.id) } });
      body.push(toListingSearchDocument(l));
    }
    const resp = await client.bulk({ refresh: true, body });
    if (resp.errors) {
      console.error('Bulk indexing errors:', resp.items.filter(i => i.index && i.index.error));
      process.exit(1);
    }
    console.log(`Indexed ${listings.length} listings (page ${page + 1})`);
    page += 1;
  }
  console.log('Reindex complete');
  process.exit(0);
}

reindex().catch(e => {
  console.error('Reindex failed', e);
  process.exit(2);
});
