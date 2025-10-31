// Visimos V3 - Smooth presence & intention (warm gold glow)
const video=document.getElementById("cam");
const orbCanvas=document.getElementById("orb");
const octx=orbCanvas.getContext("2d");
let prevFrame=null;
let orbX=0.5,orbY=0.5,orbSize=0.22;
let speakCooldown=false;

function speak(t){
  if(speakCooldown)return;
  speakCooldown=true;
  const u=new SpeechSynthesisUtterance(t);
  u.pitch=1.1; u.rate=0.95; u.volume=1.0;
  speechSynthesis.speak(u);
  setTimeout(()=>{speakCooldown=false;},2000);
}

async function start(){
  orbCanvas.width=window.innerWidth;
  orbCanvas.height=window.innerHeight;
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user"}});
  video.srcObject=stream;
  requestAnimationFrame(loop);
}

function getGray(frame,w,h){
  const g=new Uint8ClampedArray(w*h);
  for(let i=0;i<w*h;i++){
    const r=frame[i*4],gg=frame[i*4+1],b=frame[i*4+2];
    g[i]=(r+gg+b)/3;
  }
  return g;
}

function detectMotion(g,pg,w,h){
  let sx=0,sy=0,c=0;
  for(let y=0;y<h;y+=3){
    for(let x=0;x<w;x+=3){
      const i=y*w+x;
      if(Math.abs(g[i]-pg[i])>35){
        sx+=x; sy+=y; c++;
      }
    }
  }
  if(c<150) return null;
  return {x:sx/c,y:sy/c};
}

function loop(){
  const w=orbCanvas.width, h=orbCanvas.height;
  const tw=video.videoWidth, th=video.videoHeight;
  if(tw&&th){
    const tmp=document.createElement("canvas");
    tmp.width=160; tmp.height=120;
    const tctx=tmp.getContext("2d");
    tctx.drawImage(video,0,0,160,120);
    const frame=tctx.getImageData(0,0,160,120);
    const g=getGray(frame.data,160,120);
    if(prevFrame){
      const m=detectMotion(g,prevFrame,160,120);
      if(m){
        // normalize
        const nx=m.x/160, ny=m.y/120;
        // detect stop gesture (hand stays still)
        // (simple: if centroid near center -> listening)
        if(Math.abs(nx-0.5)<0.12 && Math.abs(ny-0.5)<0.12){
          speak("I am listening.");
        } else {
          if(nx<0.45){ speak("Understood."); orbX-=0.02; }
          if(nx>0.55){ speak("Okay."); orbX+=0.02; }
          // depth: closer = bigger
          orbSize += ((0.5-ny)*0.01);
        }
      }
    }
    prevFrame=g;
  }

  // smooth clamp
  orbX=Math.max(0.1,Math.min(0.9,orbX));
  orbSize=Math.max(0.1,Math.min(0.35,orbSize));

  // draw orb (warm gold glow)
  octx.clearRect(0,0,orbCanvas.width,orbCanvas.height);
  const cx=orbX*w, cy=0.5*h;
  const r=orbSize*Math.min(w,h);
  const grd=octx.createRadialGradient(cx,cy,r*0.2,cx,cy,r);
  grd.addColorStop(0,"rgba(255,215,120,1)");
  grd.addColorStop(1,"rgba(255,180,60,0)");
  octx.fillStyle=grd;
  octx.beginPath();
  octx.arc(cx,cy,r,0,Math.PI*2);
  octx.fill();

  requestAnimationFrame(loop);
}

start();
