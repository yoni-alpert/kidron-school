// Recent donations on a JGive page – the same public list JGive shows on its own page.
// GET /api/jgive-donors?id=179470 -> {"donations":[{"name":"...","amount":"₪180","at":"...","comment":"..."}]}
// Donors who chose to stay anonymous on JGive come back with name:null. Cached 5 minutes.
export default async function handler(req, res) {
  const id = String((req.query && req.query.id) || '');
  if (!/^\d{1,9}$/.test(id)) return res.status(400).json({ error: 'bad id' });
  try {
    const r = await fetch('https://www.jgive.com/graphql', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'user-agent': 'kidronschool.org.il donor wall' },
      body: JSON.stringify({
        query: 'query($f:RecentDonationsFilter){getRecentDonations(filter:$f,perPage:60){recentDonations{id name humanizedAmount completedAt comment}}}',
        variables: { f: { donationTargetId: id } }
      })
    });
    const j = await r.json();
    const list = j && j.data && j.data.getRecentDonations && j.data.getRecentDonations.recentDonations;
    if (!Array.isArray(list)) throw new Error('no data');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    return res.status(200).json({
      donations: list.map(d => ({
        name: d.name ? String(d.name).replace(/\s+/g, ' ').trim().slice(0, 80) : null,
        amount: d.humanizedAmount || '',
        at: d.completedAt || null,
        comment: d.comment ? String(d.comment).slice(0, 200) : ''
      }))
    });
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    return res.status(502).json({ error: 'jgive unavailable' });
  }
}
