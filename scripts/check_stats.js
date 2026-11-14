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

async function checkStats() {
  // 1. Profiles
  const { data: profiles, count: profileCount } = await admin.from('profiles').select('id, role, is_nin_verified', { count: 'exact' });
  const verifiedCount = profiles?.filter(p => p.is_nin_verified)?.length || 0;
  console.log('Total profiles:', profiles?.length, 'Verified profiles:', verifiedCount);

  // 2. Wallets
  const { data: wallets } = await admin.from('wallets').select('available_balance_kobo, escrow_locked_kobo, lifetime_settled_kobo');
  const totalEscrowKobo = wallets?.reduce((acc, w) => acc + (w.escrow_locked_kobo || 0) + (w.lifetime_settled_kobo || 0), 0) || 0;
  const totalBalanceKobo = wallets?.reduce((acc, w) => acc + (w.available_balance_kobo || 0), 0) || 0;
  console.log('Total escrow locked/settled kobo:', totalEscrowKobo, 'In Naira:', totalEscrowKobo / 100);
  console.log('Total wallet balance kobo:', totalBalanceKobo, 'In Naira:', totalBalanceKobo / 100);

  // 3. Offers
  const { data: offers } = await admin.from('offers').select('amount_kobo, status');
  console.log('Total offers:', offers?.length, offers);

  // 4. Listings by category
  const { data: listings } = await admin.from('listings').select('category, status');
  const catCounts = {};
  listings?.forEach(l => {
    catCounts[l.category] = (catCounts[l.category] || 0) + 1;
  });
  console.log('Listings by category:', catCounts);
}

checkStats();

