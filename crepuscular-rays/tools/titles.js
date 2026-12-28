// Caption layer only for the self-contained presentation movie.
const titlesTrack=[
 [0,4.4,'NASA   /   ISS029-E-31270   /   18 OCT 2011','India from orbit','Tall clouds cast parallel shadows through haze.'],
 [4.4,13.9,'3D RECONSTRUCTION   /   ORBIT','Parallel bands','Light passes through gaps in the clouds, illuminating the air between their shadows.'],
 [14,23.5,'3D RECONSTRUCTION   /   DESCENT','Changing perspective','Watch the same cloud towers as we move toward the far end of their shadows.'],
 [24,31.7,'3D RECONSTRUCTION   /   APPROACH','Toward the Sun','Scattered sunlight makes the beams visible in the haze.'],
 [31.8,37.6,'FACING THE SUN   /   256°','Crepuscular rays','The parallel bands appear to fan out from the Sun.'],
 [38,46.5,'TURNING 180°','Follow the bands','The observer stays in one place as the camera turns.'],
 [46.7,54.6,'OPPOSITE THE SUN   /   076°','Anticrepuscular rays','The same bands appear to converge toward the opposite horizon.']
];
window.titles=(ctx,t,w,h)=>{
  const line=titlesTrack.find(([a,b])=>t>=a&&t<b);
  ctx.save();
  ctx.scale(w/1920,h/1080);
  const gradient=ctx.createLinearGradient(0,1080,0,688);
  gradient.addColorStop(0,'rgba(3,12,23,.77)');
  gradient.addColorStop(1,'rgba(3,12,23,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,688,1920,392);
  if(line){
    const [a,b,phase,title,caption]=line;
    ctx.globalAlpha=ease((t-a+.02)/.55)*ease((b-t)/.58);
    ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=9;
    ctx.fillStyle='#ffda96';ctx.font='600 20px "Segoe UI", sans-serif';
    ctx.letterSpacing='3px';
    ctx.fillText(phase,87,863);
    ctx.fillStyle='#fffef9';ctx.font='64px Georgia, serif';ctx.letterSpacing='-1.9px';
    ctx.fillText(title,84,941);
    ctx.font='28px "Segoe UI", sans-serif';ctx.letterSpacing='0px';
    ctx.fillText(caption,87,998);
  }
  ctx.restore();
};
