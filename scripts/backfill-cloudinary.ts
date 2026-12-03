/**
 * One-time migration: upload base64 visitorPhotoUrl values to Cloudinary
 * and replace them with the returned secure_url.
 *
 * Run with:
 *   npx tsx scripts/backfill-cloudinary.ts
 */
import 'dotenv/config';
import { v2 as cloudinary } from 'cloudinary';
import { PrismaClient } from '@prisma/client';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const prisma = new PrismaClient();

async function main() {
  const permits = await prisma.permit.findMany({
    where: { visitorPhotoUrl: { startsWith: 'data:image' } },
    select: { id: true, visitorPhotoUrl: true },
  });

  console.log(`Found ${permits.length} permit(s) with base64 photos.`);
  if (permits.length === 0) return;

  let ok = 0;
  let fail = 0;

  for (const permit of permits) {
    try {
      const result = await cloudinary.uploader.upload(permit.visitorPhotoUrl!, {
        folder: 'naf-base-access/visitors',
        transformation: [{ width: 400, height: 400, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
      });
      await prisma.permit.update({
        where: { id: permit.id },
        data: { visitorPhotoUrl: result.secure_url },
      });
      console.log(`  ✓ ${permit.id} → ${result.secure_url}`);
      ok++;
    } catch (err) {
      console.error(`  ✗ ${permit.id}:`, err);
      fail++;
    }
  }

  console.log(`\nDone. ${ok} migrated, ${fail} failed.`);
}

main().finally(() => prisma.$disconnect());
