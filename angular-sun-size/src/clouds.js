// The sky panorama covers 180 degrees of bearing and 60 of elevation.
// Estimate cloud relief once in panorama coordinates. The original photograph
// remains untouched and is still the source for the fixed-lighting view.
const CLOUD_W=2048, CLOUD_H=384, CLOUD_SPAN=3*CLOUD_H/CLOUD_W;
const CLOUD_BOTTOM=.7652;

// Separable box filter with an edge extension. Two passes at each radius
// give a tent kernel without a radius-dependent inner loop.
function blurClouds(src, tmp, out, w, h, radius) {
  const n=2*radius+1;
  for(let y=0;y<h;y++){
    const a=y*w;
    let sum=src[a]*(radius+1);
    for(let i=1;i<=radius;i++)sum+=src[a+i];
    for(let x=0;x<w;x++){
      tmp[a+x]=sum/n;
      sum+=src[a+Math.min(w-1,x+radius+1)]-src[a+Math.max(0,x-radius)];
    }
  }
  for(let x=0;x<w;x++){
    let sum=tmp[x]*(radius+1);
    for(let i=1;i<=radius;i++)sum+=tmp[x+i*w];
    for(let y=0;y<h;y++){
      out[y*w+x]=sum/n;
      sum+=tmp[Math.min(h-1,y+radius+1)*w+x]-tmp[Math.max(0,y-radius)*w+x];
    }
  }
}

function cloudField(photo) {
  const w=CLOUD_W,h=CLOUD_H;
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(photo,0,(CLOUD_BOTTOM-CLOUD_SPAN)*photo.naturalHeight,
    photo.naturalWidth,CLOUD_SPAN*photo.naturalHeight,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h).data;
  const density=new Float32Array(w*h), detail=new Float32Array(w*h);
  const field=new Uint8ClampedArray(4*w*h);
  for(let y=0;y<h;y++){
    // A strip of open sky in the middle of the panorama provides a baseline
    // at every elevation. Both white tops and blue-gray bases count as cloud.
    const row=y*w;
    let sr=0,sg=0,sb=0;
    for(let x=w/2-20;x<w/2+20;x++){
      const i=(row+x)*4;
      sr+=pixels[i]/40;sg+=pixels[i+1]/40;sb+=pixels[i+2]/40;
    }
    const elevation=(h-y)*180/w;
    const cumulus=1-smooth(12,17,elevation);
    const band=smooth(1.2,4.5,elevation)*(1-smooth(29,33,elevation));
    for(let x=0;x<w;x++){
      const j=row+x,i=j*4;
      const r=pixels[i], g=pixels[i+1], b=pixels[i+2];
      const white=clamp((r-sr)/Math.max(60,255-sr),0,1);
      const base=smooth(11,23,sb-b)*smooth(1,15,sg-g+5);
      const mask=Math.max(smooth(.09,.56,white),base);
      const opacity=band*(cumulus*mask+(1-cumulus)*white*.65);
      density[j]=opacity;
      // Keep fine texture but suppress the photograph's broad baked-in shading.
      detail[j]=opacity*(.29+.71*white);
    }
  }
  const temp=new Float32Array(w*h), blurred=new Float32Array(w*h);
  const depth=new Float32Array(w*h);
  // Soften subpixel mask changes in the blue-gray transition at the cloud base.
  blurClouds(density,temp,blurred,w,h,1);
  for(let i=0;i<density.length;i++)field[4*i+3]=255*(.5*density[i]+.5*blurred[i]);
  // Nested scales round the silhouette into a bank of overlapping billows.
  for(const [source,radius,weight] of [[detail,1,4.2],[detail,4,7],[detail,11,9],
                                       [density,8,6],[density,25,23],[density,53,18]]){
    blurClouds(source,temp,blurred,w,h,radius);
    blurClouds(blurred,temp,blurred,w,h,radius);
    for(let i=0;i<depth.length;i++)depth[i]+=weight*blurred[i];
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const i=y*w+x;
    // Visible surface normal expressed in the local right/up/viewer basis.
    const dx=(depth[x?i-1:i]-depth[x<w-1?i+1:i])*1.12;
    const dy=(depth[y<h-1?i+w:i]-depth[y?i-w:i])*1.12;
    const norm=1/Math.sqrt(1+dx*dx+dy*dy);
    field[4*i]=127.5*(1+dx*norm);
    field[4*i+1]=127.5*(1+dy*norm);
    field[4*i+2]=255*depth[i]/76;
  }
  return new Uint8Array(field.buffer);
}

// Software equivalents of the shader's tangent-frame and visibility calculations.
function cloudIllumination(field, i, u, v, x, y, z, sun) {
  const horizontal=Math.hypot(x,z);
  const flip=z+Math.sqrt(3)*x<0?-1:1;
  const sx=flip*(sun[0]*z-sun[2]*x)/horizontal;
  const sy=sun[1]*horizontal-y*(sun[0]*x+sun[2]*z)/horizontal;
  const sz=-(sun[0]*x+sun[1]*y+sun[2]*z);
  const nx=field[i]/127.5-1, ny=field[i+1]/127.5-1;
  const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny)),depth=field[i+2]*76/255;
  let shadow=0, cover=0;
  for(let k=0;k<4;k++) {
    const length=CLOUD_SAMPLES[k], weight=CLOUD_WEIGHTS[k];
    const a=1-Math.abs(wrap(u+sx*length/CLOUD_W,2)-1);
    const b=v-sy*length/CLOUD_H;
    const j=cloudIndex(a,b);
    const gap=field[j+2]*76/255-(depth+sz*length);
    const opacity=field[j+3]*weight/255;
    shadow+=opacity*smooth(-1-.19*length,2+.19*length,gap);
    cover+=opacity;
  }
  const incidence=smooth(-.32,1,nx*sx+ny*sy+nz*sz);
  const side=smooth(-.22,.78,nx*sx+ny*sy);
  const rim=(1-cover)*(.4+.6*side)*Math.max(0,-sz);
  return (1-.82*shadow)*(.73*incidence+.66*side)+1.4*rim;
}
const CLOUD_SAMPLES=[5,15,34,65],CLOUD_WEIGHTS=[.36,.31,.22,.11];
function cloudIndex(u,v) {
  return 4*(Math.min(CLOUD_W-1,Math.floor(u*CLOUD_W))+
    CLOUD_W*clamp(Math.floor(v*CLOUD_H),0,CLOUD_H-1));
}
