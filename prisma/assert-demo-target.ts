const productionProjectRef = "fswjooupaprwqumgkfpv";

export function assertDemoTarget() {
  const targets = [
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.DIRECT_URL,
    process.env.DATABASE_URL,
  ];

  if (targets.some(target => target?.includes(productionProjectRef))) {
    throw new Error("Gunakan Supabase pengembangan untuk seed demo atau reset. LostAndFound adalah proyek produksi.");
  }
}
