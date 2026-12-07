import { NextResponse } from 'next/server'
import { getAllKites } from '@/lib/kite/getKites'
import { toKiteSummary } from '@/lib/kite/publicKites'

export async function GET() {
  const kites = await getAllKites()
  return NextResponse.json(kites.map(toKiteSummary), {
    headers: {
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
    },
  })
}
