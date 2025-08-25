export async function onRequestGet(ctx) {
  const url = new URL(ctx.request.url);
  const { lat, lon, tilt="35", loss="14", kwp="1" } = Object.fromEntries(url.searchParams);

  if (!lat || !lon) {
    return Response.json({ ok:false, error:"lat/lon required" }, { status:400 });
  }

  const u = new URL("https://re.jrc.ec.europa.eu/api/v5_3/PVcalc");
  u.searchParams.set("lat", lat);
  u.searchParams.set("lon", lon);
  u.searchParams.set("peakpower", "1.0"); // расчёт на 1 кВтp
  u.searchParams.set("loss", loss);
  u.searchParams.set("angle", tilt);
  u.searchParams.set("aspect", "0");      // юг
  u.searchParams.set("outputformat", "json");

  try {
    const r = await fetch(u);
    if (!r.ok) return Response.json({ ok:false, error:"PVGIS error" }, { status:502 });
    const j = await r.json();
    const monthly = (j?.outputs?.monthly || []).map(m => (m?.E_m || 0) * parseFloat(kwp));
    const yearly = monthly.reduce((a,b)=>a+b,0);
    return Response.json({ ok:true, monthly_kwh: monthly, yearly_kwh: yearly });
  } catch(e) {
    return Response.json({ ok:false, error:String(e) }, { status:500 });
  }
}
