// Distances are in km and signed angles are in degrees.
(function (api) {
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.Dip = api;
})((() => {
  const R = 6371, rad = Math.PI / 180, km = ft => ft * 0.0003048;
  function geometry(ft) {
    const h = km(ft);
    const d = Math.acos(R / (R + h));
    // Tangent point in a plane through the observer, relative to local level.
    return { h, dip: d / rad, span: R * Math.sin(d), drop: (R+h) * Math.sin(d)**2 };
  }

  // Invert the tangent triangle independently of the reference radius.
  // 1 - cos(d) = 2 sin²(d/2) avoids cancellation at small measured dips.
  function radiusFromDip(ft,dip) {
    if(!Number.isFinite(ft)||!Number.isFinite(dip)||ft<=0||dip<=0||dip>=90)return null;
    const d=dip*rad;
    const result=km(ft)*Math.cos(d)/(2*Math.sin(d/2)**2);
    return Number.isFinite(result)&&result>0?result:null;
  }

  // Each track is a sequence of changes. Hold each HUD value until the first
  // video frame that actually displays its replacement, including on seeks.
  function lookup(rows, tick) {
    let l=0, r=rows.length;
    while (r-l>1) {
      const i=(l+r)>>1;
      if (rows[i][0] <= tick) l=i;
      else r=i;
    }
    return rows[l];
  }
  function reading(track, time) {
    const t=Math.floor(Math.max(0, time)*track.timebase+0.1);
    const [,sec,ft,lat,lon]=lookup(track.fixes,t);
    const [,az,angle]=lookup(track.attitude,t);
    return {ft,lat,lon,az,el:angle/10,utc:'13:38:'+String(sec).padStart(2,'0')};
  }

  // Orthographic side view. Up = observer's radial, left = camera heading.
  // E, N and U form a right-handed local frame. The third axis is towards us.
  function basis({lat,lon,az}) {
    const a=lat*rad, b=lon*rad, t=az*rad;
    const {cos,sin}=Math;
    const E=[-sin(b),cos(b),0], N=[-sin(a)*cos(b),-sin(a)*sin(b),cos(a)];
    const Y=[cos(a)*cos(b),cos(a)*sin(b),sin(a)];
    const X=E.map((e,i)=>-sin(t)*e-cos(t)*N[i]);
    const Z=E.map((e,i)=>-cos(t)*e+sin(t)*N[i]);
    return [X,Y,Z];
  }

  // For a pinhole camera, elevation of a pixel depends on its horizontal
  // position too. Solve the horizon cone at that column. y is up in focal units.
  function horizonY(x, pitch, dip) {
    const p=pitch*rad, s=Math.sin(dip*rad);
    const t=-s*Math.sqrt((1+x*x)/(1-s*s));
    // Rotate the ray (x,y,1) about its horizontal axis. The following
    // closed form is the negative-elevation root of the squared equation.
    if (!pitch) return t;
    const c=Math.cos(p), a=Math.sin(p), k=c*c-s*s;
    return (-a*c - s*Math.sqrt(1-s*s+k*x*x))/k;
  }
  return {R,rad,km,geometry,radiusFromDip,reading,basis,horizonY};
})());
