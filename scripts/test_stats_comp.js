const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const envVars = {};
for (const line of env.split('\n')) {
  const parts = line.split('=');
  const k = parts[0]?.trim();
  const v = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
  if (k && !k.startsWith('#')) envVars[k] = v;
}

const { createClient } = require('@supabase/supabase-js');
const admin = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.SUPABASE_SECRET_KEY);

async function testStatsComputation() {
  const [
    { data: profiles },
    { data: wallets },
    { data: offers },
    { data: listings }
  ] = await Promise.all([
    admin.from('profiles').select('id, is_nin_verified, role'),
    admin.from('wallets').select('available_balance_kobo, escrow_locked_kobo, lifetime_settled_kobo'),
    admin.from('offers').select('amount_kobo, status'),
    admin.from('listings').select('id, category, status')
  ]);

  const totalUsers = profiles?.length || 0;
  const verifiedUsers = profiles?.filter(p => p.is_nin_verified)?.length || 0;

  const activeEscrowKobo = (offers?.filter(o => o.status === 'in_collection').reduce((sum, o) => sum + Number(o.amount_kobo || 0), 0) || 0)
    + (wallets?.reduce((sum, w) => sum + Number(w.escrow_locked_kobo || 0), 0) || 0);

  const completedGmvKobo = (offers?.filter(o => o.status === 'completed').reduce((sum, o) => sum + Number(o.amount_kobo || 0), 0) || 0)
    + (wallets?.reduce((sum, w) => sum + Number(w.lifetime_settled_kobo || 0), 0) || 0);

  const totalEscrowVolumeKobo = activeEscrowKobo + completedGmvKobo;
  const platformRevenueKobo = Math.round(completedGmvKobo * 0.10);

  const categoryCounts = {};
  listings?.filter(l => l.status === 'active')?.forEach(l => {
    categoryCounts[l.category] = (categoryCounts[l.category] || 0) + 1;
  });

  console.log({
    totalUsers,
    verifiedUsers,
    activeEscrowKobo,
    completedGmvKobo,
    totalEscrowVolumeKobo,
    platformRevenueKobo,
    activeEscrowNaira: activeEscrowKobo / 100,
    totalEscrowVolumeNaira: totalEscrowVolumeKobo / 100,
    categoryCounts,
    totalActiveListings: listings?.filter(l => l.status === 'active')?.length || 0
  });
}

testStatsComputation();

