(() => {
  const canvas = document.createElement('canvas');
  canvas.id = 'optics';
  canvas.setAttribute('aria-hidden', 'true');
  document.querySelector('.loungeBackdrop').after(canvas);
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
  const img = document.querySelector('.loungeBackdrop img');
  if (!gl) return;
  const vertex = 'attribute vec2 point; void main(){gl_Position=vec4(point,0.,1.);}';
  const fragment = `
    precision mediump float;
    uniform sampler2D photo;
    uniform vec2 view, imageSize, origin, pointer;
    uniform vec4 lens;
    uniform float radius, strength, density, tension;

    float shape(vec2 p) {
      // The leading edge rounds out and the trailing edge narrows as the lens moves.
      float side = clamp(p.x / (lens.z*.5), -1., 1.);
      float crown = 1. + side * tension * .13 - abs(tension) * .08;
      p.y /= crown;
      p.x -= tension * (1.-abs(p.y)/max(1.,lens.w*.5))*4.*density;
      vec2 q = abs(p) - (lens.zw * .5 - radius);
      return length(max(q, 0.)) + min(max(q.x,q.y), 0.) - radius;
    }
    vec3 scene(vec2 p) {
      return texture2D(photo, clamp((p-origin)/imageSize, 0., 1.)).rgb;
    }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, view.y-gl_FragCoord.y);
      vec2 center = lens.xy + lens.zw*.5;
      vec2 rel = p-center;
      float distance = shape(rel);
      if (distance > .5) discard;
      vec2 normal = normalize(vec2(shape(rel+vec2(1.,0.))-shape(rel-vec2(1.,0.)),
        shape(rel+vec2(0.,1.))-shape(rel-vec2(0.,1.))) + vec2(.0001)) * step(-21.*density,distance);
      float rim = 1.-smoothstep(0.,18.*density,abs(distance));
      float bend = pow(rim,.65)*strength;
      float curve = sqrt(max(0., 1.-pow(clamp(1.-rim,0.,1.), 2.)));
      vec2 sampleAt = center + rel*(.93-.025*abs(tension)) - normal*bend*(.62+.38*curve);
      float blurRadius = mix(6.,1.35,rim)*density;
      vec2 blurX = vec2(blurRadius,0.);
      vec2 blurY = vec2(0.,blurRadius);
      vec3 rgb = scene(sampleAt)*.32 + (scene(sampleAt+blurX)+scene(sampleAt-blurX)
        +scene(sampleAt+blurY)+scene(sampleAt-blurY))*.17;
      vec3 split = vec3(scene(sampleAt+normal*bend*.13).r,rgb.g,scene(sampleAt-normal*bend*.13).b);
      vec3 tint = mix(mix(rgb,split,rim*.8)*.94,vec3(.043,.115,.094),.28);
      float shine = pow(max(0.,dot(normal,vec2(-.46,-.88))),3.);
      vec2 towardTouch = normalize(pointer-center+vec2(.001));
      float glint = exp(-length(p-pointer)/(82.*density)) *
        (.2+.8*pow(max(0.,dot(normal,towardTouch)),2.));
      float line = 1.-smoothstep(.35*density,1.85*density,abs(distance+1.25*density));
      tint += vec3(.69,.84,.72)*line*(.19+.43*shine+.32*glint);
      tint += vec3(.22,.33,.27)*pow(rim,2.)*(.15+.5*shine);
      tint += vec3(.24,.13,.035)*pow(rim,3.)*max(0.,dot(normal,vec2(.68,.72)));
      gl_FragColor=vec4(tint,1.-smoothstep(-.75,.5,distance));
    }`;
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const program = gl.createProgram();
  try {
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  } catch { return; }
  gl.useProgram(program);
  const keys = ['view','imageSize','origin','pointer','lens','radius','strength','density','tension'];
  const u = Object.fromEntries(keys.map(key => [key, gl.getUniformLocation(program,key)]));
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program,'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const targets = [...document.querySelectorAll('#screenTabs,#tableControls,#actions,.tabLens')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let x = -500, y = -500, until = 0, frame = 0;
  let lastTime=0, lastCenter, stretch=0, velocity=0;
  const slider=document.querySelector('#screenTabs');
  function invalidate(ms = 0) {
    until = Math.max(until,performance.now()+ms);
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(time) {
    frame = 0;
    const dt=Math.min(.024,Math.max(.001,(time-(lastTime || time-16))/1000));
    if(time-lastTime>100) lastCenter=undefined;
    lastTime=time;
    const {width,height} = canvas.getBoundingClientRect();
    const d = Math.min(devicePixelRatio,1.25);
    const w = Math.round(width*d), h = Math.round(height*d);
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w;canvas.height=h; }
    gl.viewport(0,0,w,h);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const image = img.getBoundingClientRect();
    const cover = Math.max(image.width/img.naturalWidth,image.height/img.naturalHeight);
    const iw = img.naturalWidth*cover, ih = img.naturalHeight*cover;
    gl.uniform2f(u.view,w,h);
    gl.uniform2f(u.imageSize,iw*d,ih*d);
    gl.uniform2f(u.origin,(image.left+(image.width-iw)/2)*d,
      (image.top+(image.height-ih)*(width>=900?.58:.43))*d);
    gl.uniform2f(u.pointer,x*d,y*d);
    gl.uniform1f(u.density,d);
    gl.enable(gl.SCISSOR_TEST);
    for (const el of targets) {
      const r=el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom<0 || r.top>height) continue;
      const tab=el.classList.contains('tabLens');
      const appClip=el.closest('#workspacePanel')?.getBoundingClientRect();
      let left=r.left, right=r.right, lensTop=r.top, lensHeight=r.height;
      let tension=0;
      const pad=tab?10:0;
      if(tab && !reduce.matches){
        const center=r.left+r.width/2;
        const speed=(center-(lastCenter??center))/dt;
        lastCenter=center;
        const desired=Math.max(-1,Math.min(1,speed/570));
        velocity+=(280*(desired-stretch)-23*velocity)*dt;
        stretch=Math.max(-1.25,Math.min(1.25,stretch+velocity*dt));
        tension=stretch;
        const flow=Math.abs(stretch);
        if(stretch>0){left-=16*flow;right+=4*flow;}
        else{left-=4*flow;right+=16*flow;}
        lensHeight*=1-.1*flow;
        lensTop+=(r.height-lensHeight)/2;
      }
      const top=Math.max(0,r.top-pad,appClip?.top??0), bottom=Math.min(height,r.bottom+pad,appClip?.bottom??height);
      if (bottom<=top) continue;
      const clipLeft=Math.max(slider.getBoundingClientRect().left,left-pad);
      const clipRight=Math.min(slider.getBoundingClientRect().right,right+pad);
      const start=tab?clipLeft:left;
      const end=tab?clipRight:right;
      gl.scissor(Math.max(0,Math.floor(start*d)),Math.max(0,Math.floor(h-bottom*d)),
        Math.max(0,Math.ceil((end-start)*d)),Math.ceil((bottom-top)*d));
      gl.uniform4f(u.lens,left*d,lensTop*d,(right-left)*d,lensHeight*d);
      gl.uniform1f(u.radius,Math.min(lensHeight/2,tab || el.tagName==='NAV'?40:22)*d);
      gl.uniform1f(u.strength,(tab?24:15)*d);
      gl.uniform1f(u.tension,tension);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    gl.disable(gl.SCISSOR_TEST);
    if ((time<until || Math.abs(stretch)>.004 || Math.abs(velocity)>.025) && !reduce.matches) frame=requestAnimationFrame(draw);
  }
  function ready() {
    if (!img.naturalWidth) return;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    document.body.classList.add('optical-ready');
    const ro=new ResizeObserver(()=>invalidate());
    targets.forEach(el=>ro.observe(el));
    const mo=new MutationObserver(()=>invalidate(550));
    for (const el of [document.querySelector('#app'),...targets]) {
      mo.observe(el,{attributes:true,attributeFilter:['style','class','data-view','hidden']});
    }
    addEventListener('scroll',()=>invalidate(),{capture:true,passive:true});
    addEventListener('resize',()=>invalidate(),{passive:true});
    addEventListener('pointermove',event=>{
      if(reduce.matches)return;
      x=event.clientX;y=event.clientY;invalidate();
    },{passive:true});
    canvas.addEventListener('webglcontextlost',()=>{
      document.body.classList.remove('optical-ready');
      cancelAnimationFrame(frame);
    },{once:true});
    invalidate();
  }
  if (img.complete) ready(); else img.addEventListener('load',ready,{once:true});
})();
