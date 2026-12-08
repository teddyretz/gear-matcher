import { NextResponse } from 'next/server';
import { getAllFoils } from '@/lib/foil/getFoils';

export async function GET() {
  const foils = await getAllFoils();
  return NextResponse.json(foils, {
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
