/* Sky scenes: light painted from its real optics, in two layers.
   Underneath, WebGL for what is truly soft: air, glow, fluid, the sheets of an aurora.
   On top, a vector layer at the screen's full resolution for everything that has an edge:
   stars, gleaming contour hairlines, celestial arcs, wings, shooting stars. Nothing with an edge is ever stretched or blurred.

   One palette throughout: FFADD3, FCF6BD, D0F4DE, A9DEF9, E4C1F9, harmonized with starlight pearl and celestial ice.

   dawn    a pastel pearl aurora on luminous air: three folded ribbons with braided gleaming line work & celestial arcs
   edge    the limb of a world: marbled fluid under differential rotation, a hot rim, dipole field loops
   bow     Descartes' triple rainbow: primary red-outside, secondary reversed across Alexander's band, tertiary outer whisper
   aurora  a silk celestial curtain: three layered folds rising along the field with gleaming contour filigree, planetary arcs & diagonal star-streaks */
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ---- Shared shader code ---- */
  var HEAD = [
    'precision highp float;uniform vec2 R,M,C,S;uniform float T,P,RP;',
    'float h21(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}',
    'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}',
    'const mat2 ROT=mat2(.8,.6,-.6,.8);',
    'float fbm(vec2 p){float v=0.,a=.52;for(int i=0;i<4;i++){v+=a*n2(p);p=ROT*p*2.03+vec2(3.1,1.7);a*=.5;}return v;}',
    'float fb3(vec2 p){float v=0.,a=.56;for(int i=0;i<3;i++){v+=a*n2(p);p=ROT*p*2.03+vec2(3.1,1.7);a*=.5;}return v;}',
    'float fb2(vec2 p){return .64*n2(p)+.36*n2(ROT*p*2.03+vec2(3.1,1.7));}',
    /* w: 0 is 400 nm, 1 is 700 nm */
    'float sq(float x){return x*x;}float q4(float x){x*=x;return x*x;}',
    'vec3 spectrum(float w){return vec3(exp(-sq((w-.74)/.2))+.3*exp(-sq((w-.05)/.08)),exp(-sq((w-.47)/.17)),exp(-sq((w-.2)/.14)));}',
    'vec3 pal(float x){x=fract(x);vec3 c=vec3(1.,.678,.827);c=mix(c,vec3(.988,.965,.741),smoothstep(0.,.2,x));c=mix(c,vec3(.816,.957,.871),smoothstep(.2,.4,x));c=mix(c,vec3(.663,.871,.976),smoothstep(.4,.6,x));c=mix(c,vec3(.894,.757,.976),smoothstep(.6,.8,x));c=mix(c,vec3(1.,.678,.827),smoothstep(.8,1.,x));return c;}',
    'vec3 auroraPal(float x){x=fract(x);vec3 c=vec3(.60,.89,1.);c=mix(c,vec3(.68,.98,.92),smoothstep(0.,.22,x));c=mix(c,vec3(.78,.76,1.),smoothstep(.22,.48,x));c=mix(c,vec3(.96,.78,.95),smoothstep(.48,.70,x));c=mix(c,vec3(1.,.94,.82),smoothstep(.70,.85,x));c=mix(c,vec3(.60,.89,1.),smoothstep(.85,1.,x));return c;}',
    'vec4 done(vec3 c,float a){c+=(h21(gl_FragCoord.xy+fract(T)*97.)-.5)/170.;return vec4(clamp(c,0.,1.)*a,a);}'
  ].join('\n');

  var EDGE = HEAD + [
    'void main(){float A=R.x/R.y;vec2 uv=gl_FragCoord.xy/R,p=(uv-.5)*vec2(A,1.);',
    'vec2 v=p-C;float d=length(v)-RP,th=atan(v.x,v.y),t0=atan(S.x-C.x,S.y-C.y),dt=th-t0,sd=length(p-S);',
    /* deep space, and the thin air above the world */
    'float nb=fb3(p*2.3+vec2(T*.006,-T*.004));vec3 col=mix(vec3(.022,.03,.11),vec3(.08,.07,.22),smoothstep(.34,.82,nb));',
    'float glowArc=.32+.68*exp(-dt*dt*6.);',
    'col+=vec3(.17,.10,.38)*exp(-max(d,0.)*5.2)*(.4+.6*exp(-dt*dt*5.));',
    'if(d<.012){float z=max(-d,0.),vv=sqrt(z*2./RP);vec2 s=vec2(dt*RP*1.25,vv*RP*1.25);',
    /* the fluid winds up around the bright point and is sheared by rotation: energy circulating */
    'float sw=2.1*exp(-sd*2.4)+T*.03,cs=cos(sw),sn=sin(sw);vec2 q=mat2(cs,-sn,sn,cs)*s;q.x+=T*.012*(1.+.5*sin(vv*3.));q*=1.9;',
    'vec2 w1=vec2(fb2(q+vec2(0.,T*.02)),fb2(q+vec2(5.2,1.3)-T*.016));',
    'vec2 w2=vec2(fb2(q+3.5*w1+vec2(1.7,9.2)),fb2(q+3.5*w1+vec2(8.3,2.8)));',
    'float f=fbm(q+3.7*w2),rd=1.-abs(2.*w2.x-1.);',
    'vec3 m=mix(vec3(.20,.22,.62),vec3(.44,.52,.92),smoothstep(.18,.44,f));m=mix(m,vec3(.96,.68,.88),smoothstep(.40,.58,f));m=mix(m,vec3(1.,.94,.98),smoothstep(.54,.72,f));',
    /* hot filaments & pearlescent ice-specular reflection along the cloud bands */
    'm+=vec3(1.,.74,.62)*pow(rd,9.)*.52+vec3(.78,.92,1.)*pow(rd,16.)*.44;m=mix(m,vec3(1.),pow(rd,26.)*.88);',
    'float pale=smoothstep(0.,.48,vv),fres=pow(1.-pale,2.2);m=mix(m*vec3(.56,.54,.92),m+.16,pale);m+=vec3(.68,.90,1.)*fres*.46*(.5+.5*glowArc);m*=.58+.42*exp(-dt*dt*3.)+pale*.26;',
    'col=mix(col,m,smoothstep(.003,-.003,d));}',
    /* the gleaming reflective rim itself */
    'col+=vec3(.58,.78,1.)*exp(-abs(d)*34.)*glowArc*.92+vec3(1.,.92,.98)*exp(-d*d*1.8e4)*(.55+.65*glowArc);',
    /* corona: streamers that rise from the rim */
    'if(d>0.){float c=pow(fb3(vec2(dt*92.,d*5.-T*.14)),4.)*exp(-d*16.);col+=mix(vec3(1.,.58,.46),vec3(.76,.54,1.),smoothstep(0.,.12,d))*c*2.6*glowArc;}',
    'col+=vec3(1.,.94,.97)*exp(-sd*sd*150.)*.9+vec3(.86,.6,1.)*exp(-sd*4.6)*(.34+P*.3);',
    'col=1.-exp(-col*1.3);float e=smoothstep(0.,.13,uv.y)*smoothstep(1.,.86,uv.y);gl_FragColor=done(col,e);}'
  ].join('\n');

  var BOW = HEAD + [
    'uniform vec3 K;',
    'float top(float x){return .16+.13*exp(-sq((x+.62)/.36))+.21*exp(-sq((x-.05)/.3))+.11*exp(-sq((x-.72)/.38));}',
    /* inner to outer: mauve, uranian blue, nyanza, lemon, lavender pink */
    'vec3 band(float w){vec3 c=vec3(.894,.757,.976);c=mix(c,vec3(.663,.871,.976),smoothstep(.1,.3,w));c=mix(c,vec3(.816,.957,.871),smoothstep(.3,.5,w));c=mix(c,vec3(.988,.965,.741),smoothstep(.5,.7,w));c=mix(c,vec3(1.,.678,.827),smoothstep(.7,.92,w));return c;}',
    /* cloud as a height above the plane; billows are low-contrast so shading stays airbrushed */
    'float dens(vec2 p){float b=0.,a=.55;vec2 q=p*vec2(3.1,4.1);for(int i=0;i<3;i++){b+=a*(1.-abs(2.*n2(q)-1.));q=ROT*q*2.02+1.7;a*=.5;}return top(p.x)+.2*(b-.46)-p.y;}',
    'void main(){float A=R.x/R.y;vec2 uv=gl_FragCoord.xy/R,p=vec2((uv.x-.5)*A,uv.y);',
    /* periwinkle above, lilac, then blush at the horizon */
    'vec3 sky=mix(vec3(.74,.88,.975),vec3(.89,.83,.98),smoothstep(.78,.46,uv.y));sky=mix(sky,vec3(1.,.90,.945),smoothstep(.52,.22,uv.y));',
    'float r0=mix(.56,1.38,smoothstep(.5,2.3,A)),bw=mix(.041,.062,smoothstep(.5,2.3,A)),cy=.525-r0;vec2 v=p-vec2(.05*A,cy);float rho=length(v),th=atan(v.x,v.y);',
    /* brighter inside the primary bow; Alexander\'s dark band between primary and secondary; three bows rising into the sky */
    'float r2=r0+bw*2.75,r3=r2+bw*2.35;sky+=.045*K.x*smoothstep(r0-bw*12.,r0-bw*1.4,rho)*smoothstep(r0,r0-bw*1.2,rho);sky*=1.-.032*min(K.x,K.y)*smoothstep(r0+bw,r0+bw*1.7,rho)*smoothstep(r2-bw*1.7,r2-bw,rho);',
    'float streak=.93+.14*n2(vec2(th*640.,rho*3.));',
    'float s1=(rho-r0)/bw,a1=exp(-q4(s1/1.16))*streak;sky=mix(sky,band(clamp(s1*.5+.5,0.,1.)),a1*.92*K.x);',
    'float s2=(rho-r2)/(bw*.86),a2=exp(-q4(s2/1.16))*streak;sky=mix(sky,band(clamp(.5-s2*.5,0.,1.)),a2*.55*K.y);',
    'float s3=(rho-r3)/(bw*.74),a3=exp(-q4(s3/1.16))*streak;sky=mix(sky,band(clamp(s3*.5+.5,0.,1.)),a3*.37*K.z);',
    'if(p.y<top(p.x)+.26){vec2 q=p+vec2(T*.005,0.);float e0=.022,D=dens(q),dx=(dens(q+vec2(e0,0.))-dens(q-vec2(e0,0.)))/(2.*e0),dy=(dens(q+vec2(0.,e0))-dens(q-vec2(0.,e0)))/(2.*e0);',
    'float m=smoothstep(-.012,.06,D+.02*(fb3(p*16.+T*.01)-.5));vec3 n=normalize(vec3(-dx*.62,-dy*.62,1.)),L=normalize(vec3(-.4,.74,.55));float lam=clamp(dot(n,L),0.,1.),dep=clamp(D/.34,0.,1.);',
    'vec3 cc=mix(vec3(.87,.78,.975),vec3(1.,.83,.91),smoothstep(.2,.62,lam));cc=mix(cc,vec3(1.,.99,.985),smoothstep(.56,.94,lam));cc=mix(cc,vec3(.86,.80,.98),dep*dep*.55);',
    'sky=mix(sky,cc,m);}float e=smoothstep(1.,.80,uv.y);gl_FragColor=done(sky,e);}'
  ].join('\n');

  /* Ethereal pale ice-blue & champagne-pearl atmospheric veil behind the Day aurora */
  var DAWN_SKY = HEAD + [
    'void main(){float A=R.x/R.y;vec2 uv=gl_FragCoord.xy/R,p=vec2((uv.x-.5)*A,uv.y);',
    'float h=fb3(p*1.6+vec2(T*.008,-T*.005));',
    'vec3 col=mix(vec3(.92,.96,1.),vec3(.995,.972,.94),smoothstep(.15,.85,uv.x*.65+uv.y*.35));',
    'col=mix(col,vec3(.94,.92,1.),smoothstep(.3,.78,h)*.52);',
    /* subtle champagne horizon radiance and pointer sheen */
    'float dM=length((uv-M)*vec2(A,1.));col+=vec3(.03,.024,.04)*exp(-dM*dM*5.5);',
    'float vMask=smoothstep(0.,.18,uv.y)*smoothstep(1.,.80,uv.y);',
    'float alpha=vMask*(.32+.16*smoothstep(.2,.8,h));',
    'gl_FragColor=done(col,alpha);}'
  ].join('\n');

  /* Celestial sapphire-indigo & opalescent twilight veil behind the Night aurora */
  var AURORA = HEAD + [
    'void main(){float A=R.x/R.y;vec2 uv=gl_FragCoord.xy/R,p=vec2((uv.x-.5)*A,uv.y);',
    'vec3 c=mix(vec3(.20,.30,.58),vec3(.075,.15,.40),smoothstep(0.,.52,uv.y));',
    'c=mix(c,vec3(.032,.052,.175),smoothstep(.46,1.,uv.y));',
    /* drifting atmospheric silk glow */
    'float h=fb3(p*1.9+vec2(T*.011,-T*.005));',
    'float h2=fb3(p*3.1-vec2(T*.008,T*.007));',
    'c+=vec3(.07,.12,.22)*smoothstep(.34,.82,h)*smoothstep(0.,.85,1.-uv.y);',
    'c+=vec3(.11,.08,.18)*smoothstep(.4,.84,h2)*smoothstep(.08,.65,1.-uv.y);',
    'float dM=length((uv-M)*vec2(A,1.));c+=vec3(.06,.09,.16)*exp(-dM*dM*4.2)*(.45+P*.6);',
    'float e=smoothstep(1.,.74,uv.y);gl_FragColor=done(c,e);}'
  ].join('\n');

  /* One silk sheet of the aurora ribbon.
     uv.x (s) runs along the lower edge, uv.y (v) rises along the magnetic field,
     fl carries the fold-tangency intensity so curving turns self-illuminate like folded organza. */
  var RIBBON = HEAD + [
    'varying vec2 uv;varying float fl;uniform float N,I,A;',
    'void main(){float s=uv.x,v=clamp(uv.y,0.,1.);',
    'float rFine=n2(vec2(s*(320.+I*52.)+I*17.,T*.13+I*2.1));',
    'float rMid=n2(vec2(s*(88.+I*14.)-T*.048,I*3.4+v*.42));',
    'float rBroad=n2(vec2(s*24.+T*.022,I*1.7+v*.22));',
    'float silk=pow(rFine,2.1)*.82+pow(rMid,1.45)*.66+rBroad*.38;',
    'float ends=smoothstep(0.,.06,s)*smoothstep(1.,.94,s)*smoothstep(1.,.32,v);',
    'float crease=.55+.85*fl;',
    'float dM=length((gl_FragCoord.xy/R-M)*vec2(R.x/R.y,1.));',
    'float touch=exp(-dM*dM*6.5)*(.28+P*.45);',
    'if(N>.5){',
      'vec3 c=auroraPal(s*.88+I*.27+.025*sin(T*.09+I));',
      'c=mix(c,vec3(.88,.97,1.),smoothstep(.25,.95,rFine)*(.34+fl*.25));',
      'float a=(exp(-v*2.55)*.62+sq(1.-v)*.24)*(.14+silk*.78)*ends*crease;',
      /* luminous pearl-cyan hem transitioning into airy ice-violet above */
      'c=mix(c,vec3(.96,1.,.99),exp(-v*34.)*(.78+fl*.22));',
      'c=mix(c,vec3(.74,.86,1.),smoothstep(.16,.55,v)*.28);',
      'c=mix(c,vec3(.80,.74,1.),smoothstep(.48,1.,v)*.48);',
      'c+=vec3(.18,.22,.28)*(pow(rFine,5.5)*.65+touch*.4)*exp(-v*2.4);',
      'float e=smoothstep(1.,.74,gl_FragCoord.y/R.y)*smoothstep(0.,.18,gl_FragCoord.y/R.y);',
      'a=clamp(a*(1.+touch*.35),0.,.95)*A;',
      'gl_FragColor=vec4(c*a*e,a*e*.48);',
    '}else{',
      'vec3 c=pal(s*.85+I*.29+.025*sin(T*.08));',
      'c=mix(c,vec3(.86,.93,1.),.22+smoothstep(.5,1.,v)*.2);',
      'c=mix(c,vec3(1.,.99,.97),pow(rFine,4.2)*.68+exp(-v*26.)*.52+fl*.28);',
      'float a=(exp(-v*2.25)*.72+sq(1.-v)*.26)*(.46+silk*.58)*ends*(.72+.45*fl);',
      'a=clamp(a*(1.+touch*.25),0.,.90)*A;',
      'float e=smoothstep(0.,.14,gl_FragCoord.y/R.y)*smoothstep(1.,.82,gl_FragCoord.y/R.y);',
      'gl_FragColor=vec4(c*a*e,a*e);',
    '}',
    '}'
  ].join('\n');

  /* Lower edges as hand-placed points [x, y] in the frame, running right to left so that the folds fall with sculptural poise.
     Three curtains per scene: distant atmospheric veil, sweeping mid-ribbon, and hero foreground drapery. */
  var FOLDS = {
    dawn: {
      wide: [
        [[.92, .11], [.66, .16], [.44, .18], [.28, .25], [.12, .22], [-.14, .17]],
        [[1.04, .18], [.74, .24], [.52, .28], [.37, .37], [.49, .43], [.32, .47], [.10, .44], [-.14, .37]],
        [[1.14, .24], [.90, .33], [.70, .38], [.58, .48], [.71, .55], [.74, .58], [.59, .62], [.40, .65], [.29, .74], [.41, .825], [.44, .85], [.28, .88], [.08, .84], [-.14, .76]]
      ],
      tall: [
        [[1.15, .09], [.68, .13], [.32, .15], [-.20, .13]],
        [[1.22, .16], [.78, .22], [.44, .27], [.28, .35], [.52, .41], [.22, .46], [-.20, .41]],
        [[1.26, .23], [.84, .30], [.52, .35], [.35, .44], [.62, .52], [.75, .55], [.49, .60], [.23, .67], [.18, .75], [.49, .82], [.60, .85], [.25, .88], [-.20, .84]]
      ]
    },
    aurora: {
      wide: [
        [[.96, .11], [.68, .16], [.46, .19], [.30, .25], [.12, .22], [-.14, .18]],
        [[1.05, .19], [.76, .25], [.54, .29], [.39, .38], [.52, .43], [.35, .47], [.12, .43], [-.14, .37]],
        [[1.16, .27], [.91, .34], [.71, .39], [.60, .49], [.73, .54], [.77, .57], [.61, .60], [.43, .62], [.33, .68], [.45, .72], [.48, .73], [.32, .74], [.11, .70], [-.14, .63]]
      ],
      tall: [
        [[1.18, .10], [.66, .14], [.30, .17], [-.22, .15]],
        [[1.24, .18], [.78, .24], [.44, .29], [.28, .37], [.54, .42], [.24, .47], [-.22, .42]],
        [[1.30, .25], [.84, .32], [.52, .37], [.35, .45], [.64, .51], [.77, .54], [.49, .58], [.23, .63], [.18, .68], [.51, .71], [.61, .73], [.25, .74], [-.20, .69]]
      ]
    }
  };
  function sway(x) { return Math.sin(x) * .5 + Math.sin(x * 2.3 + 1.1) * .3 + Math.sin(x * 5.1 + 2.7) * .2; }

  /* A smooth curve through the control points, moving slowly, with a silk ripple & gentle pointer bend */
  function ribbonPath(src, t, W, H, id, hand) {
    var P = src.map(function (q, i) {
      return [
        q[0] + .011 * Math.sin(t * .19 + i * 1.65 + id),
        q[1] + .011 * Math.cos(t * .16 + i * 2.25 + id)
      ];
    });
    var out = [], SUB = 14, i, k;
    for (i = 0; i < P.length - 1; i++) {
      var a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
      for (k = 0; k < SUB; k++) {
        var u = k / SUB, u2 = u * u, u3 = u2 * u;
        out.push([
          .5 * (2 * b[0] + (c[0] - a[0]) * u + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * u2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * u3) * W,
          .5 * (2 * b[1] + (c[1] - a[1]) * u + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * u2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * u3) * H
        ]);
      }
    }
    out.push([P[P.length - 1][0] * W, P[P.length - 1][1] * H]);
    var L = [0], n = out.length;
    for (i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
    var total = L[n - 1] || 1, res = [], sc = Math.min(W, H) / 620;
    var hasHand = hand && (t - hand.t < 2.2) && hand.x > -500;
    var handFade = hasHand ? Math.max(0, 1 - (t - hand.t) / 2.2) : 0;
    var bendR = Math.min(W, H) * .28;
    for (i = 0; i < n; i++) {
      var A = out[Math.max(0, i - 1)], B = out[Math.min(n - 1, i + 1)];
      var dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1;
      var tx = dx / l, ty = dy / l, nx = -ty, ny = tx;
      var s = L[i] / total;
      var w = (Math.sin(s * 30 - t * .95 + id * 1.4) * 1.65 + Math.sin(s * 14 + t * .42 + id) * .85) * sc;
      var px = out[i][0] + nx * w, py = out[i][1] + ny * w;
      if (handFade > 0) {
        var hx = px - hand.x, hy = py - hand.y, hd = Math.hypot(hx, hy);
        if (hd < bendR && hd > 1) {
          var fall = Math.pow(1 - hd / bendR, 2) * handFade * 14 * sc;
          px += (hx / hd) * fall * .55;
          py += (hy / hd) * fall;
        }
      }
      var fold = Math.pow(Math.max(0, 1 - Math.abs(tx)), 1.35);
      res.push({ x: px, y: py, s: s, tx: tx, ty: ty, nx: nx, ny: ny, fold: fold });
    }
    return res;
  }

  /* ---- Marks with an edge. All vector, all drawn at device resolution ---- */
  function starPath(e) { var P = new Path2D(); for (var i = 0; i <= 96; i++) { var a = i / 96 * TAU, c = Math.cos(a), s = Math.sin(a), x = Math.pow(Math.abs(c), e) * (c < 0 ? -1 : 1), y = Math.pow(Math.abs(s), e) * (s < 0 ? -1 : 1); i ? P.lineTo(x, y) : P.moveTo(x, y); } P.closePath(); return P; }
  var NEEDLE = starPath(7), STAR = starPath(4.6);
  function sparkle(g, x, y, R, ratio, fill, alpha, rot) {
    g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(R * (ratio || .66), R);
    g.globalAlpha = alpha == null ? 1 : alpha; g.fillStyle = fill || '#fff'; g.fill(R > 24 ? NEEDLE : STAR);
    g.restore();
  }
  function burst8(g, x, y, R, fill, alpha, rot) { sparkle(g, x, y, R, .86, fill, alpha, rot); sparkle(g, x, y, R * .44, .9, fill, alpha, (rot || 0) + Math.PI / 4); }
  var PUFF = (function () {
    var P = new Path2D(), p = [], i;
    for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .5 : 1; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
    var lerp = function (a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    for (i = 0; i < 10; i++) { var c = p[i], k = i % 2 ? .26 : .34, a2 = lerp(c, p[(i + 9) % 10], k), b2 = lerp(c, p[(i + 1) % 10], k); i ? P.lineTo(a2[0], a2[1]) : P.moveTo(a2[0], a2[1]); P.quadraticCurveTo(c[0], c[1], b2[0], b2[1]); }
    P.closePath(); return P;
  })();
  function puff(g, x, y, R, rot, tint, glow, alpha) {
    pool(g, x, y, R * 2.7, glow, .78 * alpha);
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(R, R); g.globalAlpha = alpha;
    var f = g.createRadialGradient(0, 0, .1, 0, 0, 1); f.addColorStop(0, '#fff'); f.addColorStop(.42, '#fff'); f.addColorStop(1, tint);
    g.fillStyle = f; g.fill(PUFF); g.restore();
  }
  function streak(g, hx, hy, tx, ty, w, head, tail, alpha) {
    var dx = tx - hx, dy = ty - hy, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w;
    var gr = g.createLinearGradient(hx, hy, tx, ty); gr.addColorStop(0, head); gr.addColorStop(.32, tail); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.fillStyle = gr; g.beginPath(); g.moveTo(hx + nx, hy + ny); g.lineTo(tx, ty); g.lineTo(hx - nx, hy - ny); g.closePath(); g.fill(); g.restore();
  }

  /* ---- The butterfly. Each outline is a chain of anchors [x, y, direction, handle in, handle out]. ---- */
  var Wings = (function () {
    var FORE = [[5, -11, -63, 0, 57], [103, -105, -9, 54, 3.6], [108.5, -98, 115, 3.6, 40], [79, -18, 110, 38, 10], [63, -4.5, 180, 12, 22], [5, -5, 187, 22, 0]];
    var HIND = [[4, -5, 1, 0, 26], [62, -2, 27, 22, 10], [75, 17, 99, 12, 26], [27, 74, 152, 30, 9], [13, 64, 264, 9, 20], [5, 9, 268, 17, 0]];
    var FV = [[8, -12, 27, -34, 46, -54, 64, -68], [8, -11, 31, -27, 54, -42, 76, -56], [64, -68, 76, -77, 90, -88, 101, -95], [64, -68, 78, -73, 92, -77, 104, -81], [64, -68, 74, -64, 86, -60, 98, -58], [76, -56, 81, -48, 85, -40, 90, -34], [44, -28, 58, -24, 69, -18, 75, -12]];
    var HV = [[6, -3, 22, 3, 42, 9, 58, 12], [58, 12, 64, 14, 70, 16, 75, 19], [58, 12, 62, 24, 62, 34, 60, 44], [6, -2, 20, 14, 36, 30, 50, 50], [6, 0, 14, 22, 22, 44, 29, 70], [6, 2, 9, 22, 13, 44, 18, 66]];
    var D = Math.PI / 180;
    function chain(a) { var s = []; for (var i = 0; i < a.length - 1; i++) { var p = a[i], q = a[i + 1], u = p[2] * D, v = q[2] * D; s.push([p[0], p[1], p[0] + Math.cos(u) * p[4], p[1] + Math.sin(u) * p[4], q[0] - Math.cos(v) * q[3], q[1] - Math.sin(v) * q[3], q[0], q[1]]); } return s; }
    function outline(s) { var P = new Path2D(); P.moveTo(s[0][0], s[0][1]); s.forEach(function (c) { P.bezierCurveTo(c[2], c[3], c[4], c[5], c[6], c[7]); }); P.closePath(); return P; }
    function veins(l) { var P = new Path2D(); l.forEach(function (v) { P.moveTo(v[0], v[1]); P.bezierCurveTo(v[2], v[3], v[4], v[5], v[6], v[7]); }); return P; }
    function at(c, t) { var u = 1 - t; return [u * u * u * c[0] + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * c[6], u * u * u * c[1] + 3 * u * u * t * c[3] + 3 * u * t * t * c[5] + t * t * t * c[7]]; }
    function spots(seg, base, inset, n, r) { var P = new Path2D(); for (var i = 0; i < n; i++) { var p = at(seg, (i + .5) / n), dx = base[0] - p[0], dy = base[1] - p[1], d = Math.hypot(dx, dy) || 1, x = p[0] + dx / d * inset, y = p[1] + dy / d * inset, q = r * (i % 2 ? .72 : 1); P.moveTo(x + q, y); P.arc(x, y, q, 0, TAU); } return P; }
    var fs = chain(FORE), hs = chain(HIND);
    var P = { fore: outline(fs), hind: outline(hs), fv: veins(FV), hv: veins(HV), fd: spots(fs[2], [5, -9], 9, 6, 1.9), hd: spots(hs[2], [5, -3], 9, 6, 1.9) };
    var body = new Path2D('M0-24C2.4-24 3.6-21 3.4-18C3.8-12 3.6-5 2.8 0C2.6 14 1.8 32 0 44C-1.8 32-2.6 14-2.8 0C-3.6-5-3.8-12-3.4-18C-3.6-21-2.4-24 0-24Z');
    var feel = new Path2D('M1.2-23C5-36 12-47 23-55M-1.2-23C-5-36-12-47-23-55');
    var knobs = new Path2D(); knobs.ellipse(23.6, -55.6, 1.9, 1.1, -.7, 0, TAU); knobs.ellipse(-23.6, -55.6, 1.9, 1.1, .7, 0, TAU);
    var INK = {
      light: { veins: 'rgba(74,88,176,.5)', spots: 'rgba(124,112,204,.62)', body: '#34488e', stops: [[0, '#fff'], [.5, '#fff'], [.78, '#efe7fb'], [1, '#d9e6fd']] },
      dark: { veins: 'rgba(148,214,255,.42)', spots: 'rgba(218,244,255,.58)', body: '#f4fbff', stops: [[0, '#ffffff'], [.42, '#f0faff'], [.74, '#b8e2ff'], [1, '#70b8ff']] },
      mono: { veins: '#173451', spots: '#173451', body: '#173451', stops: [[0, '#fbfdff'], [1, '#eef4fb']] }
    };
    var cache = {};
    function style(g, theme) {
      if (cache[theme]) return cache[theme];
      var I = INK[theme], mk = function (cx, cy, r) { var m = g.createRadialGradient(cx, cy, 0, cx, cy, r); I.stops.forEach(function (s) { m.addColorStop(s[0], s[1]); }); return m; };
      var edge = function (x1, y1, x2, y2) {
        if (theme === 'mono') return '#173451';
        var e = g.createLinearGradient(x1, y1, x2, y2), c = theme === 'dark' ? ['#ffffff', '#d8f4ff', '#8cd2ff', '#a8d8ff', '#ffffff'] : ['#8fb4ea', '#c295ee', '#ff8fc4', '#e9cf6e', '#7fdcaa', '#6fc5f2'];
        c.forEach(function (k, i) { e.addColorStop(i / (c.length - 1), k); }); return e;
      };
      return (cache[theme] = { I: I, fFill: mk(5, -9, 120), hFill: mk(5, -3, 92), fEdge: edge(5, -105, 108, -5), hEdge: edge(4, -5, 75, 74) });
    }
    function draw(g, size, fore, hind, yaw, theme) {
      var u = size / 200, st = style(g, theme), I = st.I, hair = .7 / u, fine = .48 / u, isDark = theme === 'dark';
      g.save(); g.scale(u, u); g.lineJoin = 'round'; g.lineCap = 'round';
      (yaw > 0 ? [1, -1] : [-1, 1]).forEach(function (side) {
        var f = fore - side * yaw, h = hind - side * yaw, fx = Math.max(.05, Math.cos(f)), hx = Math.max(.05, Math.cos(h));
        [[hx, -Math.sin(h) * .2, P.hind, P.hv, P.hd, st.hFill, st.hEdge], [fx, -Math.sin(f) * .3, P.fore, P.fv, P.fd, st.fFill, st.fEdge]].forEach(function (w) {
          g.save(); g.transform(side * w[0], w[1], 0, 1, 0, 0);
          g.fillStyle = w[5]; g.fill(w[2]);
          g.save(); g.clip(w[2]); g.strokeStyle = I.veins; g.lineWidth = fine; g.stroke(w[3]); g.fillStyle = I.spots; g.fill(w[4]); g.restore();
          g.strokeStyle = w[6]; g.lineWidth = isDark ? hair * 1.15 : hair; g.stroke(w[2]);
          g.restore();
        });
      });
      g.fillStyle = I.body; g.fill(body); g.strokeStyle = I.body; g.lineWidth = fine; g.stroke(feel); g.fill(knobs);
      g.restore();
    }
    return { draw: draw };
  })();

  function pool(g, x, y, r, c, a) {
    if (!(r > .5) || !(a > 0)) return;
    var p = g.createRadialGradient(x, y, 0, x, y, r);
    p.addColorStop(0, 'rgba(' + c + ',' + a + ')');
    p.addColorStop(.28, 'rgba(' + c + ',' + (a * .54).toFixed(4) + ')');
    p.addColorStop(.62, 'rgba(' + c + ',' + (a * .14).toFixed(4) + ')');
    p.addColorStop(1, 'rgba(' + c + ',0)');
    g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  /* ---- Mounting a scene into a section ---- */
  function mount(host, opt) {
    var theme = opt.theme, still = opt.still || function () { return false; };
    var glc = document.createElement('canvas'), ink = document.createElement('canvas');
    [glc, ink].forEach(function (c) { c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none'; host.prepend(c); });
    host.prepend(glc);
    var gl = null, g2 = ink.getContext('2d'), programs = {}, active = null;
    var W = 0, H = 0, D = 1, quality = 1, slow = 0, beats = 0, seen = false, raf = 0, t0 = performance.now(), last = 0, lastPaint = 0;
    var geom = { A: 1, RP: 1.3, C: [0, 0], S: [0, 0] }, M = [.5, .5], Mt = [.5, .5], P = 0;
    var stars = null, spark = [], flies = [], flyDust = [], shots = [], shotAt = rand(6, 11);
    var marks = [], bursts = [], moon = null, ribbons = [], beads = [], puffs = [], dots = [];
    var gleams = [], strands = [], arcs = [], edgeGlints = [];
    var bowK = [1, 1, 1], bowT = [1, 1, 1];

    function current() { var m = theme(); return opt.kind === 'edge' ? (m === 'dark' ? 'edge' : 'dawn') : (m === 'dark' ? 'aurora' : m === 'mono' ? 'mono' : 'bow'); }
    function program(key) {
      if (!gl) return null;
      if (programs[key]) return programs[key];
      var src = { edge: EDGE, bow: BOW, aurora: AURORA, dawnSky: DAWN_SKY, ribbon: RIBBON }[key]; if (!src) return null;
      var mk = function (t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { if (window.console) console.warn(gl.getShaderInfoLog(o)); return null; } return o; };
      var vs = key === 'ribbon'
        ? 'attribute vec4 a;attribute float b;varying vec2 uv;varying float fl;void main(){uv=a.zw;fl=b;gl_Position=vec4(a.xy,0.,1.);}'
        : 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
      var v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, src);
      if (!v || !f) return null;
      var p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f);
      gl.bindAttribLocation(p, 0, 'a');
      if (key === 'ribbon') gl.bindAttribLocation(p, 1, 'b');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (window.console) console.warn(gl.getProgramInfoLog(p)); return null; }
      var U = {}; ['R', 'M', 'C', 'S', 'T', 'P', 'RP', 'N', 'I', 'K', 'A'].forEach(function (n) { U[n] = gl.getUniformLocation(p, n); });
      return (programs[key] = { p: p, U: U });
    }
    var quad = null, mesh = null, initialized = false;
    function ensureGL() {
      if (!gl) gl = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'low-power' });
      if (!gl || quad) return;
      quad = gl.createBuffer(); mesh = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
    }

    function glSize() { if (!gl) return; var q = Math.min(window.devicePixelRatio || 1, 1.6) * quality; q = Math.min(q, Math.sqrt(2.6e6 / Math.max(1, W * H))); glc.width = Math.max(2, Math.round(W * q)); glc.height = Math.max(2, Math.round(H * q)); gl.viewport(0, 0, glc.width, glc.height); }
    function layout() {
      var A = W / H, RP = Math.max(A * 1.35, 1.25), Cx = -A * .22, Cy = .17 - RP, sx = A * .16 - Cx, Sy = Math.sqrt(Math.max(0, RP * RP - sx * sx)) + Cy;
      geom = { A: A, RP: RP, C: [Cx, Cy], S: [A * .16, Sy] };
    }
    function toX(x) { return (x + geom.A / 2) * H; }
    function toY(y) { return (.5 - y) * H; }
    function limbY(px) { var x = px / H - geom.A / 2, dx = x - geom.C[0], s = geom.RP * geom.RP - dx * dx; return s > 0 ? toY(Math.sqrt(s) + geom.C[1]) : H; }

    function seedCelestialArcs(dark, mob) {
      arcs = [];
      /* Two grand, tilted sweeping planetary ring arcs with companion echo hairlines */
      arcs.push({
        cx: dark ? W * .22 : W * .18,
        cy: dark ? H * 1.18 : H * 1.12,
        rx: Math.max(W * .92, H * 1.05),
        ry: Math.max(W * .42, H * .56),
        rot: dark ? -.38 : -.34,
        start: -2.42,
        end: -.58,
        gap: mob ? 6 : 9.5,
        speed: .032,
        phase: .18,
        warm: true
      });
      arcs.push({
        cx: dark ? W * .86 : W * .82,
        cy: dark ? -H * .28 : -H * .24,
        rx: Math.max(W * .88, H * .94),
        ry: Math.max(W * .36, H * .48),
        rot: dark ? .26 : .22,
        start: .72,
        end: 2.38,
        gap: mob ? 5 : 7.5,
        speed: -.024,
        phase: .62,
        warm: false
      });
    }

    function seed() {
      var key = current(), i, n, x, y, mob = W < 700;
      stars = document.createElement('canvas'); stars.width = W * D; stars.height = H * D; var s = stars.getContext('2d'); s.scale(D, D);
      spark = []; marks = []; moon = null; beads = []; puffs = []; dots = []; ribbons = [];
      gleams = []; strands = []; arcs = []; edgeGlints = [];
      if (key === 'edge') {
        s.fillStyle = '#fff';
        for (i = 0, n = mob ? 150 : 340; i < n; i++) { x = rand(0, W); y = rand(0, limbY(x) - 8); if (y < H * .08) continue; s.globalAlpha = Math.min(1, rand(.25, 1) * (y / (H * .14))); s.beginPath(); s.arc(x, y, Math.random() < .08 ? rand(.9, 1.3) : rand(.3, .75), 0, TAU); s.fill(); }
        for (i = 0, n = mob ? 7 : 14; i < n; i++) { x = rand(.03, .97) * W; y = rand(H * .13, Math.max(H * .15, limbY(x) - 30)); spark.push({ x: x, y: y, R: rand(5, 15), r: .62, a: rand(.55, 1), f: rand(.3, 1), p: rand(0, 7) }); }
        /* Glistening chromatic diamond glints across the planet's reflective cloud bands & luminous limb */
        for (i = 0, n = mob ? 22 : 42; i < n; i++) {
          var gx = rand(.04, .96) * W, ly = limbY(gx), onRim = i < (mob ? 8 : 14);
          var gy = onRim ? ly + rand(-2, 18) : ly + Math.pow(Math.random(), 1.35) * Math.max(40, H * .86 - ly);
          if (gy > H * .90) continue;
          edgeGlints.push({
            x: gx, y: gy,
            R: onRim ? rand(9, mob ? 16 : 24) : (i % 5 === 0 ? rand(11, mob ? 17 : 26) : rand(4.5, 10.5)),
            f: rand(.45, 1.35), p: rand(0, 7),
            big: onRim || i % 4 === 0,
            rot: rand(-.22, .22)
          });
        }
      } else if (key === 'dawn') {
        for (i = 0; i < 2; i++) marks.push({ cx: rand(.38, .64), cy: rand(.40, .60), rx: rand(.52, .78), ry: rand(.16, .28), rot: rand(-.36, .36), v: rand(.018, .038) * (i % 2 ? 1 : -1), p: rand(0, 7), w: 0 });
        seedCelestialArcs(false, mob);
        seedRibbonStars(key, mob);
      } else if (key === 'bow' || key === 'aurora' || key === 'mono') {
        var dark = key === 'aurora', fg = key === 'mono' ? '#173451' : '#fff', topL = H * .08, botL = H * (dark ? .94 : .46);
        s.fillStyle = fg;
        for (i = 0, n = mob ? 110 : 280; i < n; i++) { x = rand(0, W); y = rand(topL, botL + (dark ? H * .06 : 0)); s.globalAlpha = Math.min(1, (y - topL) / (H * .12)) * rand(.3, .95); s.beginPath(); s.arc(x, y, Math.random() < .09 ? rand(.85, 1.25) : rand(.28, .72), 0, TAU); s.fill(); }
        for (i = 0, n = mob ? 10 : 20; i < n; i++) spark.push({ x: rand(.03, .97) * W, y: rand(topL + 10, botL), R: rand(4, 11.5), r: .72, a: rand(.65, 1), f: rand(.3, 1.1), p: rand(0, 7), chrome: dark && i < 5 });
        if (!dark) moon = { x: W * (mob ? .2 : .22), y: H * (mob ? .16 : .19), r: mob ? 15 : 22 };
        if (dark) {
          seedCelestialArcs(true, mob);
          seedRibbonStars(key, mob);
        }
        if (key === 'bow') seedBowStars(mob);
      }
      if (opt.flies && (key === 'dawn' || key === 'edge') && !flies.length) {
        for (i = 0, n = mob ? 5 : 10; i < n; i++) {
          var big = i < (mob ? 2 : 3), mid = i < (mob ? 4 : 7);
          flies.push({
            x: rand(.08, .92) * W,
            y: rand(.16, .78) * H,
            size: big ? rand(50, 68) : mid ? rand(32, 46) : rand(20, 30),
            ph: rand(0, 7),
            v: rand(7.5, 14.5),
            w: rand(2.1, 3.4),
            yaw: rand(.24, .56) * (Math.random() < .5 ? -1 : 1),
            hd: rand(-.3, .3),
            fx: 0, fy: 0,
            depth: big ? 1 : mid ? .82 : .58
          });
        }
      }
    }
    var TINTS = [['#FFADD3', '255,173,211'], ['#FCF6BD', '252,246,189'], ['#D0F4DE', '208,244,222'], ['#A9DEF9', '169,222,249'], ['#E4C1F9', '228,193,249']];
    function foldSet(key) { var f = FOLDS[key][W / H > .9 ? 'wide' : 'tall']; return f; }
    function seedRibbonStars(key, mob) {
      var f = foldSet(key), main = ribbonPath(f[f.length - 1], 0, W, H, f.length, null), i, n, p, dawn = key === 'dawn';
      beads = [];
      for (i = 0, n = mob ? 38 : 82; i < n; i++) {
        beads.push({ s: rand(.12, .90), v: rand(.0025, .011) * (Math.random() < .5 ? 1 : -1), up: Math.pow(Math.random(), 2.2) * (mob ? 14 : 24), r: rand(.45, 1.45), f: rand(.6, 2.1), p: rand(0, 7) });
      }
      /* Travelling specular glint pulses running along the aurora contour lines */
      gleams = [
        { rb: f.length - 1, s0: .14, v: .042, len: .14, dir: 1, tint: dawn ? '#6eb6f0' : '#d6f5ff' },
        { rb: f.length - 1, s0: .62, v: .034, len: .12, dir: -1, tint: dawn ? '#e8b4dc' : '#f2d9ff' },
        { rb: f.length - 2, s0: .38, v: .028, len: .13, dir: 1, tint: dawn ? '#f2d094' : '#fff3d6' }
      ];
      /* Delicate suspended starlight strands (inspired by cascading fairy-stars) */
      strands = [];
      for (i = 0, n = mob ? 3 : 6; i < n; i++) {
        var sx = W * (.1 + .8 * ((i + .35) / n)) + rand(-24, 24);
        var sy = H * rand(.08, .22);
        var slen = H * rand(.12, .25);
        var nodes = [];
        for (var j = 0; j < 3; j++) nodes.push({ u: .22 + j * .34 + rand(-.05, .05), r: rand(3.2, j === 1 ? 7.8 : 5.2), p: rand(0, 7), f: rand(.45, 1.1) });
        strands.push({ x: sx, y: sy, len: slen, sway: rand(2, 5), p: rand(0, 7), nodes: nodes });
      }
      for (i = 0, n = mob ? 8 : 15; i < n; i++) {
        p = main[Math.floor(rand(.12, .9) * main.length)];
        spark.push({ x: p.x + rand(-30, 30), y: p.y - rand(12, H * (dawn ? .18 : .32)), R: i < 3 ? rand(18, mob ? 28 : 40) : rand(5.5, 14), r: .76, a: 1, f: rand(.3, .85), p: rand(0, 7), burst: i < 4, chrome: i < 5 });
      }
      if (dawn) {
        for (i = 0, n = mob ? 22 : 48; i < n; i++) { p = main[Math.floor(rand(.1, .92) * main.length)]; var c = TINTS[i % 5]; dots.push({ x: p.x + rand(-64, 64), y: p.y + rand(-H * .22, H * .09), r: rand(.75, 2.4), c: i % 3 ? '#fff' : c[0], f: rand(.4, 1.2), p: rand(0, 7) }); }
        for (i = 0, n = mob ? 4 : 7; i < n; i++) { p = main[Math.floor(rand(.40, .94) * main.length)]; var t2 = TINTS[i % 5]; puffs.push({ x: p.x + rand(-90, 90), y: p.y + rand(-70, 70), R: i < 2 ? rand(mob ? 18 : 24, mob ? 24 : 34) : rand(mob ? 9 : 12, mob ? 14 : 19), rot: rand(-.5, .5), tint: t2[0], glow: t2[1], f: rand(.25, .55), p: rand(0, 7) }); }
      }
    }
    function bowGeom() {
      var A = W / H, sm = Math.max(0, Math.min(1, (A - .5) / 1.8)), e = sm * sm * (3 - 2 * sm);
      var r0 = .56 + (1.38 - .56) * e, bw = .041 + (.062 - .041) * e, r2 = r0 + bw * 2.75, r3 = r2 + bw * 2.35;
      return { r0: r0, r2: r2, r3: r3, bw: bw, cy: .525 - r0, cx: .05 * A };
    }
    function seedBowStars(mob) {
      var b = bowGeom(), A = W / H, i, n;
      var pt = function (rad, a, off, w) { var r = rad + off * w; return [(b.cx + Math.sin(a) * r + A / 2) * H, (1 - (b.cy + Math.cos(a) * r)) * H]; };
      var bows = [[b.r0, b.bw, bowT[0]], [b.r2, b.bw * .86, .62 * bowT[1]], [b.r3, b.bw * .74, .36 * bowT[2]]];
      bows.forEach(function (bw, bi) {
        if (!(bw[2] > .05)) return;
        var lim = Math.min(1.25, Math.asin(Math.min(1, (A * .62) / bw[0])));
        var sn = Math.round((mob ? 10 : 20) * bw[2]), dn = Math.round((mob ? 18 : 48) * bw[2]);
        for (i = 0; i < sn; i++) { var q = pt(bw[0], rand(-lim, lim), rand(-1.05, 1.05), bw[1]); if (q[1] < H * .09) continue; spark.push({ x: q[0], y: q[1], R: bi === 0 && i < 4 ? rand(11, mob ? 16 : 22) : rand(4, 9.5), r: .86, a: bi === 0 ? 1 : bi === 1 ? .85 : .7, f: rand(.4, 1.1), p: rand(0, 7), burst: true }); }
        for (i = 0; i < dn; i++) { var d = pt(bw[0], rand(-lim, lim), rand(-1.2, 1.2), bw[1]); if (d[1] < H * .08) continue; dots.push({ x: d[0], y: d[1], r: rand(.6, 1.9), c: '#fff', f: rand(.5, 1.4), p: rand(0, 7) }); }
      });
      var lim1 = Math.min(1.25, Math.asin(Math.min(1, (A * .62) / b.r0)));
      for (i = 0, n = mob ? 3 : 6; i < n; i++) { var t3 = TINTS[i % 5], e2 = pt(b.r0, rand(-lim1 * .9, lim1 * .9), rand(1.6, 4.2) * (i % 2 ? 1 : -1), b.bw); if (e2[1] < H * .14) continue; puffs.push({ x: e2[0], y: e2[1], R: i < 2 ? rand(mob ? 15 : 20, mob ? 20 : 30) : rand(mob ? 9 : 11, mob ? 13 : 17), rot: rand(-.5, .5), tint: t3[0], glow: t3[1], f: rand(.25, .55), p: rand(0, 7) }); }
    }
    function resize() {
      if (!initialized && !seen) return;
      initialized = true;
      ensureGL();
      var r = host.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
      if (!w || !h || (w === W && h === H)) return;
      var ow = W, oh = H; W = w; H = h; D = Math.min(window.devicePixelRatio || 1, w * h > 900000 ? 1.5 : 2);
      ink.width = Math.round(W * D); ink.height = Math.round(H * D); layout(); glSize();
      if (ow) flies.forEach(function (b) { b.x *= W / ow; b.y *= H / oh; });
      seed(); paint(clock());
      if (opt.onLayout) opt.onLayout(api);
    }

    /* ---- Painting ---- */
    function uniforms(pg, t) {
      var U = pg.U;
      gl.uniform2f(U.R, glc.width, glc.height); gl.uniform1f(U.T, t); gl.uniform1f(U.P, P); gl.uniform2f(U.M, M[0], M[1]);
      gl.uniform2f(U.C, geom.C[0], geom.C[1]); gl.uniform2f(U.S, geom.S[0], geom.S[1]); gl.uniform1f(U.RP, geom.RP);
      if (U.K) gl.uniform3f(U.K, bowK[0], bowK[1], bowK[2]);
    }
    function fullscreen(key, t) {
      var pg = program(key); if (!pg) return;
      gl.useProgram(pg.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.disableVertexAttribArray(1);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); uniforms(pg, t); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /* Each ribbon: lower folded hem + rays rising smoothly along the field, with fold tangency stored per vertex */
    function drawRibbons(key, t, alpha) {
      if (alpha <= .01) { ribbons = []; return; }
      var pg = program('ribbon'), f = foldSet(key), night = key === 'aurora', Zx = W * .5, Zy = -H * 1.45; if (!pg) return;
      ribbons = f.map(function (src, id) { return ribbonPath(src, t, W, H, id + 1, hand); });
      gl.useProgram(pg.p); uniforms(pg, t); gl.uniform1f(pg.U.N, night ? 1 : 0);
      if (pg.U.A) gl.uniform1f(pg.U.A, alpha);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
      gl.enable(gl.BLEND);
      if (night) gl.blendFunc(gl.ONE, gl.ONE);
      else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      ribbons.forEach(function (rb, id) {
        var depthScale = id === 0 ? .58 : id === 1 ? .82 : 1;
        var A = new Float32Array(rb.length * 10), i = 0, frontSmooth = .55;
        rb.forEach(function (q, idx) {
          var e = Math.max(0, Math.min(1, (-q.tx + .52) / 1.04)), targetFront = e * e * (3 - 2 * e);
          frontSmooth = idx === 0 ? targetFront : frontSmooth + (targetFront - frontSmooth) * .16;
          var h = (night ? H * (.16 + .54 * frontSmooth) : H * (.10 + .30 * frontSmooth)) * depthScale * (.82 + .28 * sway(q.s * 9 + id * 2.1 + t * .12));
          var dx = night ? Zx - q.x : (W * .52 - q.x) * .22, dy = night ? Zy - q.y : -H * 1.2, l = Math.hypot(dx, dy) || 1;
          var tx = q.x + dx / l * h, ty = q.y + dy / l * h;
          var fl = Math.min(1, q.fold * (.55 + .45 * frontSmooth) * depthScale);
          A[i++] = q.x / W * 2 - 1; A[i++] = 1 - q.y / H * 2; A[i++] = q.s; A[i++] = 0; A[i++] = fl;
          A[i++] = tx / W * 2 - 1; A[i++] = 1 - ty / H * 2; A[i++] = q.s; A[i++] = 1; A[i++] = fl;
        });
        gl.uniform1f(pg.U.I, id + (night ? 1.2 : .2));
        gl.bufferData(gl.ARRAY_BUFFER, A, gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, rb.length * 2);
      });
      gl.disableVertexAttribArray(1);
      gl.disable(gl.BLEND);
    }
    function drawGL(t, key) {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (key === 'aurora') { fullscreen('aurora', t); drawRibbons('aurora', t, bowK[0]); }
      else if (key === 'dawn') { fullscreen('dawnSky', t); drawRibbons('dawn', t, 1); }
      else fullscreen(key, t);
    }

    /* Worldly planetary / celestial ring arcs sweeping gracefully behind the aurora */
    function drawCelestialArcs(dark, t, ak) {
      var k = ak == null ? 1 : ak;
      g2.save();
      if (dark) g2.globalCompositeOperation = 'lighter';
      arcs.forEach(function (a, idx) {
        var drift = Math.sin(t * .09 + idx * 2.1) * .014;
        var rot = a.rot + drift;
        var gr = g2.createLinearGradient(0, 0, W, H);
        if (dark) {
          gr.addColorStop(0, 'rgba(169,222,249,0)');
          gr.addColorStop(.28, a.warm ? 'rgba(255,242,216,.38)' : 'rgba(182,226,255,.36)');
          gr.addColorStop(.52, 'rgba(255,255,255,.72)');
          gr.addColorStop(.76, 'rgba(218,198,255,.34)');
          gr.addColorStop(1, 'rgba(180,210,255,0)');
        } else {
          gr.addColorStop(0, 'rgba(128,166,232,0)');
          gr.addColorStop(.26, a.warm ? 'rgba(222,188,136,.42)' : 'rgba(128,176,238,.44)');
          gr.addColorStop(.52, 'rgba(255,255,255,.92)');
          gr.addColorStop(.74, 'rgba(184,158,236,.42)');
          gr.addColorStop(1, 'rgba(169,222,249,0)');
        }
        /* Primary sweeping orbital hairline + gossamer echo companion */
        g2.strokeStyle = gr;
        g2.lineWidth = dark ? .85 : .95;
        g2.globalAlpha = (dark ? .52 : .68) * k;
        g2.beginPath(); g2.ellipse(a.cx, a.cy, a.rx, a.ry, rot, a.start, a.end); g2.stroke();

        g2.lineWidth = .45;
        g2.globalAlpha = (dark ? .26 : .38) * k;
        g2.beginPath(); g2.ellipse(a.cx, a.cy, a.rx + a.gap, a.ry + a.gap * .62, rot, a.start + .05, a.end - .05); g2.stroke();

        /* Travelling celestial glint bead on the primary arc */
        var span = a.end - a.start;
        var u = ((a.phase + t * a.speed) % 1 + 1) % 1;
        var ang = a.start + span * u;
        var cosR = Math.cos(rot), sinR = Math.sin(rot);
        var lx = Math.cos(ang) * a.rx, ly = Math.sin(ang) * a.ry;
        var gx = a.cx + lx * cosR - ly * sinR;
        var gy = a.cy + lx * sinR + ly * cosR;
        var vis = Math.sin(u * Math.PI) * k;
        if (gx > -20 && gx < W + 20 && gy > H * .08 && gy < H * .92 && vis > .05) {
          pool(g2, gx, gy, 18, dark ? '220,242,255' : '255,244,218', vis * (dark ? .35 : .48));
          sparkle(g2, gx, gy, 6.5 * (.7 + .3 * vis), .62, dark ? '#fff' : '#89aee8', vis * .92, rot);
        }
      });
      g2.restore();
      g2.globalAlpha = 1;
    }

    /* Enchanted suspended starlight strands (ultra-fine vertical threads with twinkling 4-point flares) */
    function drawStrands(dark, t, ak) {
      var k = ak == null ? 1 : ak;
      g2.save();
      if (dark) g2.globalCompositeOperation = 'lighter';
      strands.forEach(function (st) {
        var swayX = Math.sin(t * .38 + st.p) * st.sway;
        var gr = g2.createLinearGradient(st.x, st.y, st.x + swayX, st.y + st.len);
        if (dark) {
          gr.addColorStop(0, 'rgba(210,234,255,0)');
          gr.addColorStop(.3, 'rgba(224,240,255,.32)');
          gr.addColorStop(.75, 'rgba(255,255,255,.22)');
          gr.addColorStop(1, 'rgba(210,234,255,0)');
        } else {
          gr.addColorStop(0, 'rgba(136,168,232,0)');
          gr.addColorStop(.35, 'rgba(148,176,236,.34)');
          gr.addColorStop(.75, 'rgba(218,186,238,.28)');
          gr.addColorStop(1, 'rgba(169,222,249,0)');
        }
        g2.strokeStyle = gr;
        g2.lineWidth = .45;
        g2.globalAlpha = (dark ? .75 : .65) * k;
        g2.beginPath();
        g2.moveTo(st.x, st.y);
        g2.quadraticCurveTo(st.x + swayX * .5, st.y + st.len * .5, st.x + swayX, st.y + st.len);
        g2.stroke();

        st.nodes.forEach(function (nd) {
          var q = .5 + .5 * Math.sin(t * nd.f + nd.p);
          var nx = st.x + swayX * nd.u;
          var ny = st.y + st.len * nd.u;
          var a = (.32 + .68 * q * q) * (dark ? .9 : .72) * k;
          if (dark) pool(g2, nx, ny, nd.r * 2.2, '206,232,255', a * .22);
          sparkle(g2, nx, ny, nd.r * (.7 + .3 * q), .58, dark ? '#fff' : '#85a9e8', a);
        });
      });
      g2.restore();
      g2.globalAlpha = 1;
    }

    /* Sculptural gleaming contour line work: luminous halo, braided companion hairlines,
       calligraphic core filament, fold-crest highlights, rising silk needles & gliding light pulses */
    function drawEdges(key, t, ak) {
      var k = ak == null ? 1 : ak;
      var dawn = key === 'dawn', dark = !dawn;
      var sc = Math.min(W, H) / 620;
      var Zx = W * .5, Zy = -H * 1.45;
      g2.save();
      g2.lineJoin = 'round';
      g2.lineCap = 'round';

      ribbons.forEach(function (rb, id) {
        var n = rb.length; if (n < 3) return;
        var isMain = id === ribbons.length - 1;
        var isMid = id === ribbons.length - 2;
        var layerAlpha = (isMain ? 1 : isMid ? .68 : .38) * k;

        /* Primary path */
        var mainP = new Path2D();
        for (var i = 0; i < n; i++) { i ? mainP.lineTo(rb[i].x, rb[i].y) : mainP.moveTo(rb[i].x, rb[i].y); }

        /* 1. Soft luminous under-glow hugging the hem */
        g2.save();
        if (dark) g2.globalCompositeOperation = 'lighter';
        var haloGrad = g2.createLinearGradient(0, 0, W, H);
        if (dawn) {
          ['rgba(166,198,248,.34)', 'rgba(220,192,248,.38)', 'rgba(255,222,196,.38)', 'rgba(170,236,216,.36)', 'rgba(169,222,249,.36)'].forEach(function (c, j, l) { haloGrad.addColorStop(j / (l.length - 1), c); });
        } else {
          ['rgba(166,226,255,.34)', 'rgba(226,246,255,.46)', 'rgba(214,202,255,.38)', 'rgba(178,244,234,.40)', 'rgba(255,244,228,.36)'].forEach(function (c, j, l) { haloGrad.addColorStop(j / (l.length - 1), c); });
        }
        g2.strokeStyle = haloGrad;
        g2.lineWidth = (isMain ? 6.5 : 4.2) * sc;
        g2.globalAlpha = (dark ? .52 : .55) * layerAlpha;
        g2.stroke(mainP);
        g2.lineWidth = (isMain ? 2.4 : 1.6) * sc;
        g2.globalAlpha = (dark ? .65 : .6) * layerAlpha;
        g2.stroke(mainP);
        g2.restore();

        /* 2. Braided harmonic companion hairlines (pinching at nodes, breathing open along sweeping folds) */
        if (isMain || isMid) {
          var upperP = new Path2D(), lowerP = new Path2D();
          for (var j = 0; j < n; j++) {
            var q = rb[j];
            var env = Math.sin(q.s * Math.PI);
            var off1 = (3.2 + 7.2 * Math.sin(q.s * Math.PI * 3.5 - t * .32 + id)) * env * sc * (isMain ? 1 : .72);
            var off2 = -(2.4 + 5.2 * Math.cos(q.s * Math.PI * 2.5 + t * .25 + id * 1.7)) * env * sc * (isMain ? 1 : .65);
            var ux = q.x + q.nx * off1, uy = q.y + q.ny * off1;
            var lx = q.x + q.nx * off2, ly = q.y + q.ny * off2;
            j ? upperP.lineTo(ux, uy) : upperP.moveTo(ux, uy);
            j ? lowerP.lineTo(lx, ly) : lowerP.moveTo(lx, ly);
          }
          var braidGrad = g2.createLinearGradient(0, H * .15, W, H * .85);
          if (dawn) {
            braidGrad.addColorStop(0, 'rgba(134,174,238,0)');
            braidGrad.addColorStop(.18, 'rgba(138,176,238,.78)');
            braidGrad.addColorStop(.45, 'rgba(218,162,232,.72)');
            braidGrad.addColorStop(.68, 'rgba(232,196,130,.72)');
            braidGrad.addColorStop(.86, 'rgba(118,208,196,.72)');
            braidGrad.addColorStop(1, 'rgba(169,222,249,0)');
          } else {
            braidGrad.addColorStop(0, 'rgba(182,226,255,0)');
            braidGrad.addColorStop(.16, 'rgba(196,234,255,.72)');
            braidGrad.addColorStop(.45, 'rgba(255,255,255,.88)');
            braidGrad.addColorStop(.72, 'rgba(216,204,255,.74)');
            braidGrad.addColorStop(.88, 'rgba(190,248,238,.66)');
            braidGrad.addColorStop(1, 'rgba(182,226,255,0)');
          }
          g2.save();
          if (dark) g2.globalCompositeOperation = 'lighter';
          g2.strokeStyle = braidGrad;
          g2.lineWidth = isMain ? .62 : .48;
          g2.globalAlpha = (dark ? .68 : .64) * layerAlpha;
          g2.stroke(upperP);
          if (isMain) {
            g2.lineWidth = .46;
            g2.globalAlpha = (dark ? .46 : .48) * k;
            g2.stroke(lowerP);
          }
          g2.restore();
        }

        /* 3. Crisp gleaming primary filament */
        var coreGrad = g2.createLinearGradient(0, 0, W, H);
        if (dawn) {
          ['#84acec', '#c397ec', '#f398c6', '#ebcc7c', '#7ad8ba', '#72c2f0', '#b99ef0'].forEach(function (c, k, l) { coreGrad.addColorStop(k / (l.length - 1), c); });
        } else {
          ['#b8e4ff', '#ffffff', '#d8f9f4', '#ffffff', '#dfd4ff', '#fff7e6', '#bce4ff'].forEach(function (c, k, l) { coreGrad.addColorStop(k / (l.length - 1), c); });
        }
        g2.strokeStyle = coreGrad;
        g2.globalAlpha = (dawn ? .9 : .92) * layerAlpha;
        g2.lineWidth = isMain ? 1.05 : isMid ? .78 : .58;
        g2.stroke(mainP);

        /* 4. Luminous fold-crest specular rim & delicate rising silk needles on the main & mid sheets */
        if (isMain || isMid) {
          g2.save();
          if (dark) g2.globalCompositeOperation = 'lighter';
          for (var m = 2; m < n - 2; m++) {
            var q0 = rb[m - 1], q1 = rb[m];
            var crest = q1.fold * Math.sin(q1.s * Math.PI);
            if (crest > .28) {
              g2.strokeStyle = dawn ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.96)';
              g2.globalAlpha = Math.min(1, (crest - .25) * 1.4) * layerAlpha;
              g2.lineWidth = (isMain ? 1.55 : 1.05);
              g2.beginPath(); g2.moveTo(q0.x, q0.y); g2.lineTo(q1.x, q1.y); g2.stroke();
            }
            /* Sparse razor-fine vertical silk-ray needles rising cleanly off luminous crests */
            if (isMain && m % 9 === 0 && crest > .18) {
              var rayH = H * (.09 + .16 * crest) * (.75 + .25 * Math.sin(t * .7 + m));
              var rdx = dark ? Zx - q1.x : (W * .52 - q1.x) * .22;
              var rdy = dark ? Zy - q1.y : -H * 1.2;
              var rl = Math.hypot(rdx, rdy) || 1;
              var ex = q1.x + (rdx / rl) * rayH, ey = q1.y + (rdy / rl) * rayH;
              var rg = g2.createLinearGradient(q1.x, q1.y, ex, ey);
              rg.addColorStop(0, dark ? 'rgba(255,255,255,.72)' : 'rgba(255,255,255,.88)');
              rg.addColorStop(.32, dark ? 'rgba(198,236,255,.32)' : 'rgba(176,204,248,.34)');
              rg.addColorStop(1, 'rgba(255,255,255,0)');
              g2.strokeStyle = rg;
              g2.lineWidth = .52;
              g2.globalAlpha = Math.min(.85, crest * 1.15) * k;
              g2.beginPath(); g2.moveTo(q1.x, q1.y); g2.lineTo(ex, ey); g2.stroke();
            }
          }
          g2.restore();
        }
      });

      /* 5. Travelling specular gleam pulses gliding along the ribbon contours */
      g2.save();
      if (dark) g2.globalCompositeOperation = 'lighter';
      gleams.forEach(function (glItem) {
        var rb = ribbons[glItem.rb]; if (!rb || rb.length < 10) return;
        var u = ((glItem.s0 + t * glItem.v * glItem.dir) % 1 + 1) % 1;
        var vis = Math.sin(u * Math.PI) * k;
        if (vis < .03) return;
        var n = rb.length - 1;
        var headIdx = Math.round(u * n);
        var span = Math.max(8, Math.round(glItem.len * n));
        var pts = [];
        for (var k = 0; k <= span; k++) {
          var idx = headIdx - glItem.dir * k;
          if (idx < 0 || idx > n) break;
          pts.push(rb[idx]);
        }
        if (pts.length < 3) return;
        var hPt = pts[0], tPt = pts[pts.length - 1];
        var gr = g2.createLinearGradient(hPt.x, hPt.y, tPt.x, tPt.y);
        gr.addColorStop(0, '#ffffff');
        gr.addColorStop(.35, glItem.tint);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g2.strokeStyle = gr;
        g2.lineWidth = dark ? 2.1 : 1.9;
        g2.globalAlpha = vis * (dark ? .95 : .88);
        g2.beginPath();
        for (var p = 0; p < pts.length; p++) { p ? g2.lineTo(pts[p].x, pts[p].y) : g2.moveTo(pts[p].x, pts[p].y); }
        g2.stroke();
        pool(g2, hPt.x, hPt.y, 16 * sc, dark ? '220,244,255' : '255,248,236', vis * (dark ? .42 : .5));
        sparkle(g2, hPt.x, hPt.y, (dark ? 9 : 7.5) * sc * (.75 + .25 * vis), .55, dark ? '#fff' : '#7ea6ea', vis * .95);
      });
      g2.restore();

      g2.restore();
      g2.globalAlpha = 1;

      var main = ribbons[ribbons.length - 1]; if (!main) return;
      /* Charge beading along the lower edge */
      g2.fillStyle = '#fff';
      beads.forEach(function (b) {
        var s = .08 + (((b.s - .08 + t * b.v) % .84) + .84) % .84;
        var q = main[Math.min(main.length - 1, Math.max(0, Math.floor(s * (main.length - 1))))];
        g2.globalAlpha = (.4 + .6 * (.5 + .5 * Math.sin(t * b.f + b.p))) * Math.sin(s * Math.PI) * k;
        g2.beginPath(); g2.arc(q.x, q.y - b.up, b.r, 0, TAU); g2.fill();
      });
      g2.globalAlpha = 1;
    }

    function drawFlies(t, dt, m) {
      var dark = m === 'dark';
      /* Twinkling sapphire & white stardust shed by dancing dark-mode butterflies */
      if (dark) {
        g2.save();
        g2.globalCompositeOperation = 'lighter';
        flyDust = flyDust.filter(function (d) {
          var a = (t - d.t) / d.life; if (a >= 1) return false;
          var f = Math.sin(Math.min(1, a / .16) * Math.PI * .5) * (1 - a) * (1 - a);
          var tw = .55 + .45 * Math.sin(t * 7 + d.p);
          var px = d.x + d.vx * a * d.life, py = d.y + d.vy * a * d.life;
          pool(g2, px, py, d.r * 5.2, d.c, f * tw * .42);
          if (d.star) sparkle(g2, px, py, d.r * 3.4, .56, '#eef8ff', f * tw * .92, d.p);
          else { g2.globalAlpha = f * tw * .9; g2.fillStyle = '#e8f6ff'; g2.beginPath(); g2.arc(px, py, d.r, 0, TAU); g2.fill(); }
          return true;
        });
        g2.restore();
        g2.globalAlpha = 1;
      }

      flies.forEach(function (b, idx) {
        /* In light mode keep a calm subset so day mode stays airy */
        if (!dark && idx >= (W < 700 ? 3 : 6)) return;
        if (dt) {
          /* Graceful figure-8 / swirling upward dance */
          var danceX = Math.sin(t * .42 + b.ph) * b.v * 1.45 + Math.cos(t * .21 + b.ph * 1.8) * b.v * .85;
          var danceY = -b.v * (.52 + .52 * Math.sin(t * .34 + b.ph * 1.5));
          b.x += danceX * dt; b.y += danceY * dt;
          b.hd += (Math.atan2(danceX, -danceY) * .72 - b.hd) * Math.min(1, dt * 1.8);
          var hx = b.x - hand.x, hy = b.y - hand.y, d = Math.hypot(hx, hy);
          if (t - hand.t < 1.4 && d < 170 && d > 1) { var pf = 1 - d / 170; b.fx += hx / d * pf * 320 * dt; b.fy += hy / d * pf * 320 * dt; }
          var drag = 1 - Math.min(1, dt * 2.2); b.fx *= drag; b.fy *= drag; b.x += b.fx * dt; b.y += b.fy * dt;
          if (b.y < H * .09) { b.y = H * .82; b.x = rand(.08, .92) * W; }
          if (b.x < -80) b.x = W + 70; else if (b.x > W + 80) b.x = -70;
          if (dark && flyDust.length < (W < 700 ? 34 : 68) && Math.random() < dt * (b.depth > .8 ? 5.2 : 2.6)) {
            flyDust.push({
              x: b.x + rand(-b.size * .32, b.size * .32),
              y: b.y + rand(-b.size * .22, b.size * .28),
              vx: rand(-9, 9), vy: rand(6, 22),
              r: rand(.7, 1.75), t: t, life: rand(1.1, 2.3),
              p: rand(0, 7),
              c: Math.random() < .35 ? '210,242,255' : '96,174,255',
              star: Math.random() < .42
            });
          }
        }
        var edge = Math.max(0, Math.min(1, (b.y - H * .09) / (H * .08), (H * .9 - b.y) / (H * .09)));
        if (edge <= 0) return;
        var glide = .56 + .44 * Math.sin(t * .44 + b.ph * 2.6), ph = t * b.w + b.ph;
        var dep = dark ? (b.depth || 1) : 1;
        g2.globalAlpha = edge * (.55 + .45 * dep);
        if (dark) {
          g2.save();
          g2.globalCompositeOperation = 'lighter';
          pool(g2, b.x, b.y, b.size * 1.55, '72,158,255', .42 * dep);
          pool(g2, b.x, b.y, b.size * .72, '182,232,255', .52 * dep);
          g2.restore();
        } else {
          pool(g2, b.x, b.y, b.size * .9, '214,202,250', .3);
        }
        g2.save();
        if (dark) g2.globalCompositeOperation = 'lighter';
        g2.translate(b.x, b.y + Math.cos(ph) * b.size * .05);
        g2.rotate(b.hd);
        Wings.draw(g2, b.size, .22 + glide * (.5 + .5 * Math.sin(ph)), .22 + .92 * glide * (.5 + .5 * Math.sin(ph - .45)), b.yaw * Math.sin(t * .26 + b.ph), dark ? 'dark' : 'light');
        g2.restore();
      });
      g2.globalAlpha = 1;
    }
    /* Rare, fleeting, natural atmospheric meteors (max 1 at a time, swift hairline entry, subtle ablation glow) */
    function drawShots(t, fg, tail) {
      if (t > shotAt && shots.length === 0) {
        var fromR = Math.random() < .62;
        var x0 = (fromR ? rand(.42, .92) : rand(.08, .56)) * W;
        var y0 = rand(.06, .28) * H;
        var L = rand(140, 290);
        var ang = fromR ? rand(2.38, 2.74) : rand(.38, .74);
        shots.push({
          x: x0, y: y0,
          dx: Math.cos(ang) * L, dy: Math.sin(ang) * L,
          t: t, d: rand(.52, .92), w: rand(.55, .85)
        });
        shotAt = t + rand(12, 24);
      }
      shots = shots.filter(function (o) {
        var a = (t - o.t) / o.d; if (a >= 1) return false;
        /* Swift ballistic velocity with delicate atmospheric brightening & clean vaporizing tail */
        var e = 1 - Math.pow(1 - a, 1.45);
        var hx = o.x + o.dx * e, hy = o.y + o.dy * e;
        var trailLen = Math.min(.52, e * 1.15) * (1 - a * .32);
        var f = Math.pow(Math.sin(a * Math.PI), 1.45);
        streak(g2, hx, hy, hx - o.dx * trailLen, hy - o.dy * trailLen, o.w, fg, tail, f * .88);
        /* Tiny natural pinpoint ablation head (no cartoon star) */
        pool(g2, hx, hy, 5.5, '220,242,255', f * .35);
        g2.globalAlpha = f * .95; g2.fillStyle = fg;
        g2.beginPath(); g2.arc(hx, hy, .85 + o.w * .45, 0, TAU); g2.fill();
        g2.globalAlpha = 1;
        return true;
      });
    }
    function drawBursts(t, fg) {
      bursts = bursts.filter(function (b) {
        var a = (t - b.t) / 1.5; if (a >= 1) return false;
        var e = 1 - Math.pow(1 - a, 3), f = 1 - a;
        sparkle(g2, b.x, b.y, 34 * e + 4, .62, fg, f);
        b.s.forEach(function (s) { sparkle(g2, b.x + Math.cos(s.a) * s.d * e, b.y + Math.sin(s.a) * s.d * e, s.r * (1 - a * .4), .7, fg, f * f, s.a); });
        return true;
      });
    }
    function paint(t, dt) {
      if (!W) return;
      var key = current(), m = theme();
      for (var bi = 0; bi < 3; bi++) {
        bowK[bi] = dt ? bowK[bi] + (bowT[bi] - bowK[bi]) * Math.min(1, dt * 1.45) : bowT[bi];
        if (Math.abs(bowK[bi] - bowT[bi]) < .004) bowK[bi] = bowT[bi];
      }
      if (gl) { if (key !== 'mono') drawGL(t, key); else { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } }
      g2.setTransform(D, 0, 0, D, 0, 0); g2.clearRect(0, 0, W, H);
      if (stars && key !== 'dawn') g2.drawImage(stars, 0, 0, W, H);
      if (key === 'dawn') {
        marks.forEach(function (o) {
          var cx = o.cx * W + Math.sin(t * o.v + o.p) * 18, cy = o.cy * H + Math.cos(t * o.v * .8 + o.p) * 14, rx = o.rx * W, ry = o.ry * H, rot = o.rot + Math.sin(t * o.v + o.p) * .08;
          var gr = g2.createLinearGradient(cx - rx, cy, cx + rx, cy); ['#fff', '#bfd6ff', '#f2cbe9', '#ffe8be', '#c6f4e2', '#b9e3ff', '#fff'].forEach(function (c, i, l) { gr.addColorStop(i / (l.length - 1), c); });
          g2.strokeStyle = gr; g2.beginPath(); g2.ellipse(cx, cy, rx, ry, rot, 0, TAU);
          g2.globalAlpha = .58; g2.lineWidth = .72; g2.stroke();
        });
        g2.globalAlpha = 1;
      }
      var fg = key === 'mono' ? '#173451' : '#fff';
      var ak = key === 'aurora' ? bowK[0] : 1;
      if ((key === 'dawn' || key === 'aurora') && ak > .015) {
        drawCelestialArcs(key === 'aurora', t, ak);
        drawStrands(key === 'aurora', t, ak);
        drawEdges(key, t, ak);
      }
      dots.forEach(function (d) { g2.globalAlpha = .5 + .5 * (.5 + .5 * Math.sin(t * d.f + d.p)); g2.fillStyle = d.c; g2.beginPath(); g2.arc(d.x, d.y, d.r, 0, TAU); g2.fill(); });
      g2.globalAlpha = 1;
      puffs.forEach(function (o) { var q = .5 + .5 * Math.sin(t * o.f + o.p); puff(g2, o.x, o.y + Math.sin(t * o.f + o.p) * 4, o.R * (.92 + .08 * q), o.rot + Math.sin(t * o.f * .7 + o.p) * .08, o.tint, o.glow, .9 + .1 * q); });
      spark.forEach(function (s) {
        var q = .5 + .5 * Math.sin(t * s.f + s.p), z = s.R * (.72 + .28 * q), al = s.a * (.48 + .52 * q);
        if (s.chrome && key !== 'mono') {
          sparkle(g2, s.x - 1, s.y, z * .9, .34, '#ffadd3', al * .35);
          sparkle(g2, s.x + 1, s.y, z * .9, .34, '#a9def9', al * .38);
        }
        if (s.burst) burst8(g2, s.x, s.y, z, fg, al);
        else sparkle(g2, s.x, s.y, z, s.r, fg, al);
      });
      if (key === 'edge') {
        var Sx = toX(geom.S[0]), Sy = toY(geom.S[1]), Cx = toX(geom.C[0]), Cy = toY(geom.C[1]), Rpx = geom.RP * H, ang = Math.atan2(Sy - Cy, Sx - Cx);
        var lg = g2.createLinearGradient(Sx - W * .8, 0, Sx + W * .8, 0); lg.addColorStop(0, 'rgba(226,200,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,.95)'); lg.addColorStop(1, 'rgba(226,200,255,0)');
        g2.strokeStyle = lg; g2.lineWidth = .9; g2.beginPath(); g2.arc(Cx, Cy, Rpx, ang - 1.1, ang + 1.1); g2.stroke();
        /* dipole loops standing on the rim, with charge flowing along them */
        g2.save(); g2.translate(Sx, Sy); g2.rotate(ang + Math.PI / 2);
        var base = Math.min(W, H) * .085;
        for (var i = 0; i < 6; i++) {
          var a = base * (1 + i * .62), h = a * (1.25 + i * .05), al = .34 - i * .035;
          g2.beginPath(); g2.moveTo(-a, 0); g2.bezierCurveTo(-a * 1.05, -h * 1.34, a * 1.05, -h * 1.34, a, 0);
          g2.lineCap = 'round'; g2.setLineDash([]); g2.strokeStyle = 'rgba(214,202,255,' + al + ')'; g2.lineWidth = .7; g2.stroke();
          g2.setLineDash([.01, 26 + i * 6]); g2.lineDashOffset = -t * (34 + i * 7) * (i % 2 ? 1 : -1); g2.strokeStyle = i % 2 ? '#fff' : '#ffd6ec'; g2.lineWidth = 1.5; g2.stroke();
        }
        g2.restore(); g2.setLineDash([]);
        /* the point of light on the limb */
        var pulse = .82 + .18 * Math.sin(t * .8), R = Math.min(W, H) * .17 * pulse;
        g2.globalCompositeOperation = 'lighter';
        /* Glistening chromatic diamond glints scattered across the planet's reflective cloud bands & rim */
        edgeGlints.forEach(function (glt) {
          var q = .5 + .5 * Math.sin(t * glt.f + glt.p);
          var tw = Math.pow(q, 1.7);
          var dH = Math.hypot(glt.x - hand.x, glt.y - hand.y);
          var boost = t - hand.t < 2.2 ? Math.max(0, 1 - dH / 180) * .55 : 0;
          var al = Math.min(1, (.26 + .74 * tw) + boost);
          var r = glt.R * (.72 + .28 * tw + boost * .45);
          if (glt.big) {
            pool(g2, glt.x, glt.y, r * 1.35, '212,232,255', al * .32);
            sparkle(g2, glt.x - 1.1, glt.y, r * .95, .28, '#ffadd3', al * .48, glt.rot);
            sparkle(g2, glt.x + 1.1, glt.y, r * .95, .28, '#a9def9', al * .52, glt.rot);
            sparkle(g2, glt.x, glt.y, r * 1.25, .22, '#ffffff', al * .96, glt.rot);
            sparkle(g2, glt.x, glt.y, r * .46, .52, '#ffffff', al * .72, glt.rot + Math.PI / 4);
          } else {
            pool(g2, glt.x, glt.y, r * 1.1, '226,240,255', al * .24);
            sparkle(g2, glt.x, glt.y, r, .44, '#ffffff', al * .86, glt.rot);
          }
        });
        pool(g2, Sx, Sy, R * .34, '255,255,255', .9); sparkle(g2, Sx, Sy, R * 1.7, .96, '#fff', 1); sparkle(g2, Sx, Sy, R * .62, 1, '#ffd6ec', .85, Math.PI / 4);
        g2.globalCompositeOperation = 'source-over';

        /* Ethereal artificial satellite gliding in a concentric Keplerian orbit above the planet's limb */
        if (window.SkyOptics && window.SkyOptics.drawSatellite) {
          var orbAlt = H * (W < 700 ? .17 : .185), Rorb = Rpx + orbAlt;
          var uOrb = still() ? .46 : ((t / 38) + .36) % 1;
          var satX = W * (-.07 + 1.14 * uOrb), dsat = satX - Cx;
          var satY = Cy - Math.sqrt(Math.max(1, Rorb * Rorb - dsat * dsat));
          var topFade = Math.max(0, Math.min(1, (satY - H * .05) / (H * .09)));
          var satFade = Math.min(1, uOrb / .09, (1 - uOrb) / .09) * topFade;
          var nadirAng = Math.atan2(Cy - satY, Cx - satX);
          var sunProx = Math.exp(-Math.pow((satX - Sx) / (W * .34), 2));
          var satSc = Math.max(.64, Math.min(.88, Math.min(W / 1400, H / 760) * .90));
          window.SkyOptics.drawSatellite(g2, {
            x: satX, y: satY, scale: satSc, rot: nadirAng - Math.PI / 2, t: t,
            sunSide: satX <= Sx ? 1 : -1,
            glint: .36 + .64 * sunProx,
            alpha: satFade * .92
          });
        }
      }
      if (key === 'mono') {
        g2.strokeStyle = '#173451'; g2.globalAlpha = 1;
        var r0 = Math.max(W * .62, H * .7), mcx = W * .52, mcy = H * 1.02 - H * .1 + r0 * .32;
        for (var k = 0; k < 7; k++) { g2.lineWidth = .8; g2.globalAlpha = .75 - k * .08; g2.beginPath(); g2.arc(mcx, mcy, r0 - k * 8, Math.PI, TAU); g2.stroke(); }
        g2.globalAlpha = 1;
      }
      if (moon) {
        g2.save(); g2.fillStyle = key === 'mono' ? '#173451' : '#fff'; g2.translate(moon.x, moon.y); g2.rotate(.5);
        var r1 = moon.r, r2 = r1 * .9, dd = r1 * .5, ix = (dd * dd + r1 * r1 - r2 * r2) / (2 * dd), iy = Math.sqrt(Math.max(0, r1 * r1 - ix * ix)), a1 = Math.atan2(iy, ix), a2 = Math.atan2(iy, ix - dd);
        g2.beginPath(); g2.arc(0, 0, r1, a1, TAU - a1, false); g2.arc(dd, 0, r2, -a2, a2, true); g2.closePath(); g2.fill(); g2.restore();
      }
      if (key === 'dawn' || key === 'edge') drawFlies(t, dt || 0, m);
      if (key === 'aurora' && dt) drawShots(t, '#f4faff', 'rgba(186,226,255,.52)');
      if (key !== 'mono') drawBursts(t, '#fff');
    }

    function clock() { return still() ? 24 : (performance.now() - t0) / 1000; }
    function frame(now) {
      raf = 0; if (!seen || document.hidden || still()) return;
      /* Pace smoothly at ~60fps max on 120Hz ProMotion displays without skipping 60Hz frames */
      if (lastPaint && now - lastPaint < 14) { raf = requestAnimationFrame(frame); return; }
      lastPaint = now;
      var t = clock(), dt = Math.min(.05, Math.max(0, t - last)); last = t;
      M[0] += (Mt[0] - M[0]) * Math.min(1, dt * 3); M[1] += (Mt[1] - M[1]) * Math.min(1, dt * 3); P *= 1 - Math.min(1, dt * 2.4);
      if (++beats >= 60) { if (slow > 36 && quality > .7) { quality *= .88; glSize(); } beats = 0; slow = 0; }
      var a = performance.now(); paint(t, dt); var cost = performance.now() - a;
      if (cost > 22) slow++;
      raf = requestAnimationFrame(frame);
    }
    function wake() { if (!initialized && seen) resize(); if (still()) { if (W) paint(clock(), 0); return; } if (!raf && seen && !document.hidden) { last = clock(); raf = requestAnimationFrame(frame); } }

    var hand = { x: -1e4, y: -1e4, t: -9 };
    if (opt.interactive) {
      host.addEventListener('pointermove', function (e) { var r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; Mt[0] = x / r.width; Mt[1] = 1 - y / r.height; hand.x = x; hand.y = y; hand.t = clock(); }, { passive: true });
      host.addEventListener('pointerdown', function (e) {
        var r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = clock(), s = []; P = 1; hand.x = x; hand.y = y; hand.t = t;
        for (var i = 0; i < 8; i++) s.push({ a: rand(0, TAU), d: rand(40, 120), r: rand(4, 12) });
        bursts.push({ x: x, y: y, t: t, s: s }); if (bursts.length > 5) bursts.shift();
        if (still()) { paint(t + .3, 0); }
      }, { passive: true });
    }
    function setBows(k) {
      bowT = k.slice(0, 3);
      if (W && current() === 'bow') { spark = spark.filter(function (s) { return !s.burst; }); dots = []; puffs = []; seedBowStars(W < 700); }
      if (still()) { if (W) paint(clock(), 0); } else wake();
    }
    function bowPx() { var b = bowGeom(), A = W / H; return { x: (b.cx + A / 2) * H, y: (1 - b.cy) * H, r0: b.r0 * H, r2: b.r2 * H, r3: b.r3 * H, bw: b.bw * H }; }
    var api = { limbY: limbY, setBows: setBows, bow: bowPx, moon: function () { return current() === 'bow' ? moon : null; }, refresh: function () { active = null; if (W) { seed(); paint(clock(), 0); } }, width: function () { return W; } };
    new ResizeObserver(resize).observe(host);
    new IntersectionObserver(function (en) {
      seen = en[0].isIntersecting;
      if (seen) { if (!initialized) resize(); wake(); }
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { rootMargin: '0px', threshold: .01 }).observe(host);
    document.addEventListener('visibilitychange', wake);
    return api;
  }

  window.SkyScenes = { mount: mount, Wings: Wings, sparkle: sparkle, burst8: burst8, puff: puff, streak: streak, pool: pool };
})();
