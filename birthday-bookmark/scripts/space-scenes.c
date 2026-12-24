// 생일 책갈피 우주 배경 생성기. 사용법: ./space <배경 id> → <id>.ppm (1080x1720)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define W 1080
#define H 1720
typedef struct{float r,g,b;} C;
static C B[H][W];
static unsigned S=1;
static float rnd(){S^=S<<13;S^=S>>17;S^=S<<5;return (S&0xffffff)/16777216.f;}
static unsigned h3(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float gr(unsigned h,float x,float y,float z){h&=15;float u=h<8?x:y,v=h<4?y:(h==12||h==14?x:z);return((h&1)?-u:u)+((h&2)?-v:v);}
static float n3(float x,float y,float z){int X=floorf(x),Y=floorf(y),Z=floorf(z);x-=X;y-=Y;z-=Z;
 float u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),w=z*z*z*(z*(z*6-15)+10);
#define L(a,b,t) ((a)+((b)-(a))*(t))
#define G(i,j,k) gr(h3(X+i,Y+j,Z+k),x-i,y-j,z-k)
 return L(L(L(G(0,0,0),G(1,0,0),u),L(G(0,1,0),G(1,1,0),u),v),L(L(G(0,0,1),G(1,0,1),u),L(G(0,1,1),G(1,1,1),u),v),w);}
static float fbm(float x,float y,float z,int o){float a=.5,s=0;for(int i=0;i<o;i++){s+=a*n3(x,y,z);x=x*2.03+1.7;y=y*2.03+9.2;z=z*2.03+3.1;a*=.52;}return s;}
static float rid(float x,float y,float z,int o){float a=.5,s=0,p=1;for(int i=0;i<o;i++){float n=1-fabsf(n3(x,y,z))*1.9f;if(n<0)n=0;n*=n;s+=a*n*p;p=n;x=x*2.05+3.7;y=y*2.05+1.2;z=z*2.05+8.1;a*=.55;}return s;}
static float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static C c3(float r,float g,float b){C c={r,g,b};return c;}
static C mix(C a,C b,float t){t=cl(t,0,1);return c3(a.r+(b.r-a.r)*t,a.g+(b.g-a.g)*t,a.b+(b.b-a.b)*t);}
static C mul(C a,float k){return c3(a.r*k,a.g*k,a.b*k);}
static C add(C a,C b){return c3(a.r+b.r,a.g+b.g,a.b+b.b);}
static void put(int x,int y,C c){if(x<0||y<0||x>=W||y>=H)return;B[y][x]=add(B[y][x],c);}
static C temp(float t){ // 0 붉은별 1 푸른별
 if(t<.35)return mix(c3(1,.55,.32),c3(1,.85,.65),t/.35);if(t<.6)return mix(c3(1,.85,.65),c3(1,1,1),(t-.35)/.25);return mix(c3(1,1,1),c3(.55,.72,1),(t-.6)/.4);}
static void star(float x,float y,float s,float k,C c,float spike){int R=(int)(s*7+2);
 for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++){float d=(i+floorf(x)-x)*(i+floorf(x)-x)+(j+floorf(y)-y)*(j+floorf(y)-y);
  float v=expf(-d/(2*s*s))*k;C cc=mix(c,c3(1,1,1),cl(v*.7,0,1));put((int)x+i,(int)y+j,mul(cc,v));put((int)x+i,(int)y+j,mul(c,k*.05f/(1+d/(s*s))*ss(R*R,R*R*.2f,d)));}
 if(spike>0){int Q=(int)spike;for(int t=-Q;t<=Q;t++){float f=powf(1-fabsf(t)/(float)Q,2.4)*k*.55f;for(int w=-1;w<=1;w++){float g=w?.35f:1;
   put((int)(x+t*.94f-w*.34f),(int)(y+t*.34f+w*.94f),mul(c,f*g));put((int)(x-t*.34f+w*.94f),(int)(y+t*.94f+w*.34f),mul(c,f*g));}}}}
static void stars(int n,float maxk,int big){for(int i=0;i<n;i++){float q=rnd();float k=.12f+maxk*1.5f*powf(q,7);star(rnd()*W,rnd()*H,.55f+q*q*.45f,k,temp(rnd()),0);}
 for(int i=0;i<big;i++){float q=rnd();star(rnd()*W,rnd()*H,1.2f+q*1.4f,1.1f+q,temp(rnd()),22+q*60);}}
static void bg(C a,C b,float z){for(int y=0;y<H;y++)for(int x=0;x<W;x++){float f=fbm(x/700.f,y/700.f,z,5)+.5f;B[y][x]=mix(a,b,f*f*1.6f);}}
// 별 앞을 가리는 구
static void sphere(float cx,float cy,float R,float lx,float ly,float lz,C(*tex)(float,float,float),float amb,C atm,float ak){
 float l=sqrtf(lx*lx+ly*ly+lz*lz);lx/=l;ly/=l;lz/=l;
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float dx=(x-cx)/R,dy=(y-cy)/R,d=sqrtf(dx*dx+dy*dy);
  if(d<1.002f){float z=sqrtf(fmaxf(0,1-d*d));float nl=dx*lx+dy*ly+z*lz;float lit=ss(-.08f,.55f,nl)*(.35f+.65f*cl(nl,0,1));C t=mul(tex(dx,dy,z),lit*1.5f+amb);
   float rim=powf(1-z,3)*ss(-.2f,.5f,nl);t=add(t,mul(atm,rim*ak));float a=ss(1.002f,1-1.6f/R,d);B[y][x]=mix(B[y][x],t,a);}
  if(d>=1-1.6f/R){float nl=(dx*lx+dy*ly)/d;float g=expf(-(d-1)*R/(R*.055f))*ss(-.35f,.9f,nl);B[y][x]=add(B[y][x],mul(atm,g*ak*.6f));}}}
static float sd;
static C tJup(float x,float y,float z){float a=.32f,X=x*cosf(a)+y*sinf(a),Y=-x*sinf(a)+y*cosf(a);float w=fbm(X*2.2f,Y*7,z*2.2f+sd,6);
 float sx=(X-.28f)/.24f,sy=(Y-.3f)/.12f,sr=sx*sx+sy*sy;float q=expf(-sr*1.2f);float an=q*4;float yy=Y+w*.055f+q*.05f*sinf(an+atan2f(sy,sx)*2);
 float b=.5f+.5f*sinf(yy*17+sinf(yy*7)*1.6f);float f=fbm(X*3+w*2,yy*26,z*3+5,6);b=cl(b+f*.9f,0,1);
 C c=mix(c3(.42f,.2f,.1f),c3(.95f,.8f,.62f),b);c=mix(c,c3(.72f,.36f,.2f),ss(.55f,.9f,.5f+.5f*sinf(yy*9+1))*.6f);
 return mix(c,c3(.85f,.26f,.12f),ss(1.3f,.55f,sr)*.85f);}
static C tSat(float x,float y,float z){float a=-.42f,Y=-x*sinf(a)+y*cosf(a),X=x*cosf(a)+y*sinf(a);float w=fbm(X*2,Y*8,z*2,5);float b=.5f+.5f*sinf((Y+w*.02f)*21+sinf(Y*9)*1.2f);
 return mix(c3(.62f,.46f,.27f),c3(.98f,.86f,.62f),cl(b*.8f+w*.5f+.1f,0,1));}
static C tMars(float x,float y,float z){float w=fbm(x*2.2f+4,y*2.2f,z*2.2f,7),r=rid(x*2.6f+w,y*2.6f,z*2.6f+7,7),f=fbm(x*9,y*9,z*9,5);C c=mix(c3(.32f,.1f,.05f),c3(.92f,.46f,.22f),cl(.52f+w*1.5f+f*.5f,0,1));
 c=mix(c,c3(.2f,.07f,.05f),ss(.55f,.95f,r)*.55f);float cap=ss(-.8f,-.93f,y+x*.15f+w*.22f);return mix(c,c3(.95f,.92f,.9f),cap);}
static C tIce(float x,float y,float z){float a=.9f,Y=-x*sinf(a)+y*cosf(a),X=x*cosf(a)+y*sinf(a);float w=fbm(X*1.6f,Y*6,z*1.6f+2,6);float b=.5f+.5f*sinf((Y+w*.12f)*8);C c=mix(c3(.05f,.2f,.55f),c3(.3f,.66f,.95f),cl(b*.65f+w*.9f+.15f,0,1));
 float cl2=ss(.2f,.42f,fbm(X*2.5f+8,Y*15,z*2.5f,6));return mix(c,c3(.92f,.97f,1),cl2*.6f);}
static C tMoon(float x,float y,float z){float w=fbm(x*1.7f+3,y*1.7f,z*1.7f,6),f=fbm(x*8,y*8,z*8,6);return mix(c3(.2f,.2f,.22f),c3(.8f,.79f,.76f),cl(.5f+w*1.5f+f*.5f,0,1));}
typedef struct{C a,b,c,d;float s,z,wp,dust,cx,cy,rad,bright;} Neb;
static void neb(Neb n){for(int y=0;y<H;y++)for(int x=0;x<W;x++){float X=x/n.s,Y=y/n.s;
  float q=fbm(X,Y,n.z,5),r=fbm(X+5.2f,Y+1.3f,n.z+2,5);float px=X+n.wp*q,py=Y+n.wp*r;
  float f=fbm(px,py,n.z+4,8)+.5f,rg=rid(px*1.1f,py*1.1f,n.z+9,7),du=fbm(px*1.5f+7,py*1.5f,n.z+14,7)+.5f;
  float dx=(x-n.cx)/n.rad,dy=(y-n.cy)/n.rad,env=expf(-(dx*dx+dy*dy)*.9f)+.10f;
  float den=powf(cl(f*1.35f-.12f,0,2),2.6f)*env*2.4f;C col=mix(mix(n.a,n.b,ss(.3f,.75f,f+q*.5f)),n.c,ss(.35f,.95f,r+.5f));
  C o=mul(col,den*n.bright);o=add(o,mul(n.d,powf(rg,2.6f)*env*.85f*n.bright));o=mul(o,1-n.dust*ss(.5f,.78f,du));B[y][x]=add(B[y][x],o);}}
static void galaxy(float cx,float cy,float R,float tilt,float rot,int arms,float wind,C core,C arm,float k){float cr=cosf(rot),sr=sinf(rot);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float dx=(x-cx)/R,dy=(y-cy)/R;float X=dx*cr+dy*sr,Y=(-dx*sr+dy*cr)/tilt;float r=sqrtf(X*X+Y*Y);if(r>3)continue;float th=atan2f(Y,X);
  float n=fbm(X*3.2f+sd,Y*3.2f,sd,6);float ph=arms*(th-wind*logf(r+.07f))+n*2.6f;float a=powf(.5f+.5f*cosf(ph),2.2f);float dl=powf(.5f+.5f*cosf(ph+1.05f),7);
  float cl_=fbm(X*11,Y*11,sd+3,6)+.5f;float disk=expf(-r*2.5f)*ss(2.2f,.9f,r);float bulge=expf(-powf(r*5.2f,1.05f))*2.4f;float R2=sqrtf(dx*dx+dy*dy);
  C o=mul(mix(core,arm,ss(.08f,.55f,r)),disk*(.22f+1.9f*a*(.35f+1.3f*cl_*cl_))*k);o=add(o,mul(core,bulge*k));
  float hii=ss(.7f,1.0f,fbm(X*22+3,Y*22,sd+8,4)+.5f+a*.16f)*a*disk;o=add(o,mul(c3(1,.35f,.5f),hii*1.5f*k));
  o=mul(o,1-.72f*dl*ss(.05f,.2f,r)*ss(1.3f,.6f,r)*cl(.4f+cl_,0,1));o=add(o,mul(arm,expf(-R2*3)*.05f*k));B[y][x]=add(B[y][x],o);}
 for(int i=0;i<2600;i++){float r=powf(rnd(),.75f)*1.15f+.12f,j=(rnd()-.5f)*.9f;float th=wind*logf(r+.07f)+6.2832f*(int)(rnd()*arms)/arms+j;float X=r*cosf(th),Y=r*sinf(th)*tilt;star(cx+(X*cr-Y*sr)*R,cy+(X*sr+Y*cr)*R,.6f,.12f+.5f*powf(rnd(),6),mix(arm,c3(1,1,1),.4f),0);}}
static void out(const char*f,float ex){FILE*p=fopen(f,"wb");fprintf(p,"P6\n%d %d\n255\n",W,H);for(int y=0;y<H;y++)for(int x=0;x<W;x++){float v[3]={B[y][x].r,B[y][x].g,B[y][x].b};float m=fmaxf(v[0],fmaxf(v[1],v[2]));
 for(int i=0;i<3;i++){float a=v[i]+fmaxf(0,m-1.4f)*.25f;a=1-expf(-fmaxf(a,0)*ex);a=powf(a,1/1.9f);a=fmaxf(0,a-.085f)/.915f;a=a*(.72f+.28f*ss(0,.55f,a));float dn=((h3(x,y,i)&255)/255.f-.5f)*1.4f;fputc((int)cl(a*255+dn,0,255),p);}}fclose(p);}
int main(int c,char**v){const char*s=v[1];S=2166136261u;for(const char*q=s;*q;q++)S=(S^*q)*16777619u;if(!S)S=7;sd=(S%97)*.37f;float ex=1.25f;
#define IS(n) (!strcmp(s,n))
 C dk=c3(.002f,.004f,.012f),nv=c3(.008f,.014f,.045f);bg(dk,nv,sd);
 if(IS("spiral-galaxy")){stars(1500,.9f,5);galaxy(540,745,430,.62f,-.45f,2,2.7f,c3(1,.82f,.55f),c3(.42f,.62f,1),1.5f);}
 else if(IS("edge-galaxy")){stars(1500,.9f,6);float a=-.36f,ca=cosf(a),sa=sinf(a);for(int y=0;y<H;y++)for(int x=0;x<W;x++){float dx=x-540,dy=y-740,X=(dx*ca+dy*sa)/440,Y=(-dx*sa+dy*ca)/440;float n=fbm(X*5,Y*18,3,7);
   float d=expf(-fabsf(X)*2.6f)*expf(-powf(fabsf(Y)/(.036f+.02f*expf(-X*X*6)),1.15f));float bu=expf(-sqrtf(X*X*1.0f+Y*Y*3.4f)*8.2f)*2.6f,ha=expf(-sqrtf(X*X+Y*Y*4)*4)*.16f;
   C o=add(mul(mix(c3(1,.8f,.52f),c3(.5f,.66f,1),ss(.12f,.75f,fabsf(X))),d*(2.4f+n*2.4f)),mul(c3(1,.8f,.52f),bu+ha));float du=expf(-powf(fabsf(Y+n*.018f+.004f)/.0125f,2))*ss(1.05f,.6f,fabsf(X));o=mul(o,1-.88f*du*cl(.85f+n*1.3f,0,1));B[y][x]=add(B[y][x],o);}}
 else if(IS("ring-nebula")){stars(1500,.9f,5);for(int y=0;y<H;y++)for(int x=0;x<W;x++){float dx=(x-540)/235.f,dy=(y-760)/195.f,X=dx*.95f+dy*.3f,Y=-dx*.3f+dy*.95f;float th=atan2f(Y,X),r=sqrtf(X*X+Y*Y);float n=fbm(X*2.4f,Y*2.4f,5,7),f=rid(cosf(th)*3.2f,sinf(th)*3.2f,r*1.1f,7);r+=n*.16f;
   float ring=expf(-powf((r-.82f)/.17f,2)),in=ss(.95f,.1f,r),oh=expf(-powf(fmaxf(r-.95f,0)/.38f,1.3f))*ss(.8f,1.05f,r);C o=mul(c3(.12f,.5f,.85f),in*.75f*(.8f+n));o=add(o,mul(c3(.25f,.95f,.62f),expf(-powf((r-.66f)/.14f,2))*.75f));o=add(o,mul(c3(1,.62f,.18f),ring*(.6f+f*1.3f)));o=add(o,mul(c3(1,.18f,.12f),oh*(.15f+f*1.5f)));B[y][x]=add(B[y][x],mul(o,1.15f));}star(540,760,2,1.8f,c3(.8f,.9f,1),0);}
 else if(IS("butterfly-nebula")){stars(1500,.9f,5);float a=.38f,ca=cosf(a),sa=sinf(a);for(int y=0;y<H;y++)for(int x=0;x<W;x++){float dx=(x-540)/430.f,dy=(y-750)/430.f,X=dx*ca+dy*sa,Y=-dx*sa+dy*ca;float n=fbm(X*3,Y*3,2,7),f=rid(X*2.2f+n,Y*5+n,6,7);float w=.045f+.62f*powf(fabsf(X),.8f)*(1+n*.6f);float t=fabsf(Y)/w;float body=ss(1.15f,.75f,t)*expf(-fabsf(X)*2.1f),edge=expf(-powf((t-.86f)/.13f,2))*expf(-fabsf(X)*1.7f);
   C o=mul(mix(c3(.35f,.75f,1),c3(.95f,.35f,.6f),ss(.05f,.6f,fabsf(X))),body*(.35f+f*1.7f));o=add(o,mul(c3(1,.55f,.3f),edge*(.35f+f*1.5f)));o=add(o,mul(c3(1,.95f,.85f),expf(-sqrtf(X*X+Y*Y)*22)*3));o=mul(o,1-.7f*expf(-X*X*900)*ss(.02f,.06f,fabsf(Y)));B[y][x]=add(B[y][x],mul(o,1.5f));}}
 else if(IS("dust-pillars")){Neb n={c3(.05f,.32f,.42f),c3(.15f,.55f,.6f),c3(.55f,.5f,.3f),c3(.35f,.55f,.45f),620,3,.9f,.1f,540,560,760,1.05f};neb(n);stars(1700,.9f,9);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float best=0,ed=0;float P[4][4]={{300,640,105,.10f},{520,575,82,-.05f},{735,735,92,.06f},{910,900,120,-.02f}};float nn=fbm(x/150.f,y/210.f,4,7),n2=fbm(x/46.f,y/60.f,8,5);
   for(int i=0;i<4;i++){float yy=(y-P[i][1])/1000;float cx=P[i][0]+P[i][3]*(y-P[i][1])+nn*110;float w=P[i][2]*powf(cl(yy*7,0,1),.42f)*(1+yy*1.5f)+n2*42;float d=(w-fabsf(x-cx))/26;if(yy<0)d=-3+yy*30;float m=ss(0,1,d);if(m>best)best=m;float e=expf(-d*d*.7f)*ss(-.004f,.02f,yy)*expf(-yy*2.3f);if(e>ed)ed=e;}
   float t=fbm(x/90.f,y/130.f,12,7)+.5f;C p=mix(c3(.035f,.016f,.012f),c3(.26f,.11f,.045f),t*t*expf(-(y-500)/420.f)*1.7f);B[y][x]=add(mix(B[y][x],p,best*.97f),mul(c3(1,.72f,.38f),ed*(.45f+n2*1.3f)));}star(505,520,2.4f,1.8f,c3(.75f,.88f,1),75);}
 else if(IS("supernova-remnant")){stars(1500,.9f,6);for(int y=0;y<H;y++)for(int x=0;x<W;x++){float a=.5f,ex_=(x-540)/415.f,ey=(y-750)/415.f,dx=ex_*cosf(a)+ey*sinf(a),dy=(-ex_*sinf(a)+ey*cosf(a))/.74f;float n=fbm(dx*1.8f,dy*1.8f,3,7),m=fbm(dx*1.8f+4,dy*1.8f+9,5,7),r=sqrtf(dx*dx+dy*dy)+n*.55f;float in=ss(1.02f,.35f,r);
   float f1=rid(dx*3.1f+n*1.6f,dy*3.1f+m*1.6f,1,8),f2=rid(dx*4.6f+m*2,dy*4.6f+n*2,9,8);C o=mul(mix(c3(.75f,.85f,1),c3(.22f,.36f,.95f),ss(0,.7f,r)),expf(-r*2.6f)*1.15f*in*(1+m));o=add(o,mul(mix(c3(1,.75f,.3f),c3(1,.24f,.10f),ss(.25f,.8f,r)),powf(f1,3.4f)*in*4.2f));o=add(o,mul(c3(.3f,.9f,.75f),powf(f2,4.2f)*in*2.6f));B[y][x]=add(B[y][x],o);}}
 else if(IS("rose-nebula")){for(int y=0;y<H;y++)for(int x=0;x<W;x++){float dx=(x-540)/430.f,dy=(y-740)/430.f,r=sqrtf(dx*dx+dy*dy),th=atan2f(dy,dx);float n=fbm(dx*2.1f,dy*2.1f,6,8),f=rid(dx*2.5f+n,dy*2.5f,n+2,8),d=fbm(dx*4+n*2,dy*4,11,7)+.5f;r+=n*.42f+.05f*sinf(th*5+n*5);float sh=expf(-powf((r-.6f)/.3f,2)),in=ss(.45f,.05f,r);
   C o=mul(mix(c3(1,.12f,.2f),c3(1,.45f,.5f),f),sh*(.08f+powf(f,1.7f)*1.9f));o=add(o,mul(c3(.25f,.35f,.9f),in*.22f));o=mul(o,1-.88f*ss(.48f,.74f,d));B[y][x]=add(B[y][x],mul(o,1.35f));}stars(1700,.9f,4);for(int i=0;i<9;i++)star(540+(rnd()-.5f)*170,735+(rnd()-.5f)*150,1.6f+rnd(),1.4f,c3(.75f,.86f,1),24+rnd()*30);}
 else if(IS("blue-mist")){Neb n={c3(.04f,.14f,.62f),c3(.18f,.5f,1),c3(.32f,.3f,.95f),c3(.5f,.75f,1),560,8,1.3f,.55f,600,700,620,1.35f};neb(n);stars(1500,.9f,5);star(600,690,3.4f,2.2f,c3(.7f,.85f,1),130);star(420,820,2.4f,1.8f,c3(.75f,.88f,1),70);}
 else if(IS("dark-cloud")){Neb n={c3(.7f,.1f,.12f),c3(1,.28f,.16f),c3(.62f,.14f,.4f),c3(1,.5f,.3f),700,15,.8f,.15f,540,650,900,1.1f};neb(n);stars(1500,.9f,6);for(int y=0;y<H;y++)for(int x=0;x<W;x++){float n1=fbm(x/330.f,y/330.f,21,8),n2=fbm(x/80.f,y/80.f,5,6);
   float base=y-(960+n1*340+n2*50-190*expf(-powf((x-330)/330.f,2)));float ax=(x-(610+n1*150))/(118.f+n2*60),ay=(y-690)/(190.f+n2*70);float hd=(1-sqrtf(ax*ax+ay*ay))*160;float bx=(x-(500+n1*120))/(150.f+n2*60),by=(y-880)/190.f;float nk=(1-sqrtf(bx*bx+by*by))*160;float d=fmaxf(base,fmaxf(hd,nk));float m=ss(-14,34,d),e=expf(-powf((d+6)/20,2));
   B[y][x]=add(mix(B[y][x],mix(c3(.012f,.006f,.012f),c3(.035f,.011f,.016f),n2+.5f),m*.97f),mul(c3(1,.45f,.32f),e*.32f));}}
 else if(IS("jade-nebula")){Neb n={c3(.02f,.42f,.36f),c3(.12f,.85f,.62f),c3(.95f,.62f,.2f),c3(.55f,1,.75f),640,31,1.6f,.62f,520,700,680,1.15f};neb(n);stars(1700,.9f,10);}
 else if(IS("star-globe")){stars(1100,.8f,3);for(int i=0;i<21000;i++){float u=rnd();float r=62*sqrtf(powf(1-u*.985f,-1.15f)-1),t=rnd()*6.2832f;if(r>900)continue;float q=rnd();star(540+r*cosf(t),745+r*sinf(t),.6f+.5f*q*q,.10f+1.1f*powf(q,7),temp(rnd()*.95f),0);}for(int y=0;y<H;y++)for(int x=0;x<W;x++){float d=hypotf(x-540,y-745);B[y][x]=add(B[y][x],mul(c3(1,.86f,.62f),.42f*expf(-d/62)+.05f*expf(-d/170)));}for(int i=0;i<14;i++){float t=rnd()*6.2832f,r=60+rnd()*270;star(540+r*cosf(t),745+r*sinf(t),1.5f+rnd(),1.4f,temp(rnd()<.5?.1f:.95f),16+rnd()*22);}}
 else if(IS("seven-stars")){Neb n={c3(.03f,.10f,.36f),c3(.12f,.32f,.8f),c3(.16f,.26f,.7f),c3(.3f,.5f,1),420,44,.9f,.2f,540,740,470,.7f};neb(n);stars(1500,.8f,0);float P[8][3]={{385,650,1},{470,770,.9f},{560,640,.95f},{640,745,1.25f},{735,690,.8f},{755,840,1},{590,865,.7f},{330,800,.6f}};
  for(int i=0;i<8;i++){for(int y=0;y<H;y++)for(int x=0;x<W;x++){float d=hypotf(x-P[i][0],y-P[i][1]);if(d>330)continue;float f=rid(x/170.f+i,y/70.f+x/200.f,i*3.f,6);B[y][x]=add(B[y][x],mul(c3(.22f,.45f,1),expf(-d/72)*P[i][2]*(.4f+f*.9f)));}star(P[i][0],P[i][1],3*P[i][2],2.2f,c3(.72f,.86f,1),105*P[i][2]);}}
 else if(IS("ringed-planet")){stars(1500,.9f,4);float cx=540,cy=765,R=150,a=-.42f,ti=.30f,ca=cosf(a),sa=sinf(a);static C keep[H][W];sphere(cx,cy,R,-.75f,-.35f,.75f,tSat,.01f,c3(1,.8f,.5f),.25f);memcpy(keep,B,sizeof B);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float dx=(x-cx)/R,dy=(y-cy)/R,X=dx*ca+dy*sa,Y=(-dx*sa+dy*ca),Yr=Y/ti,r=sqrtf(X*X+Yr*Yr);if(r<1.2f||r>2.42f)continue;int back=Y<0&&dx*dx+dy*dy<1;if(back)continue;float d=.55f+.45f*n3(r*38,1.5f,2)+.35f*n3(r*95,4.5f,1);d*=ss(1.2f,1.32f,r)*ss(2.42f,2.36f,r);d*=1-.93f*ss(1.93f,1.955f,r)*ss(2.05f,2.025f,r);if(r<1.5f)d*=.45f;d=cl(d,0,1);float px=X-.85f*1.2f,shade=1;{float sx=dx-1.05f*0+0,ll=dx*-.75f+dy*-.35f;float qx=dx+.75f*(-ll),qy=dy+.35f*(-ll);if(ll<0&&qx*qx+qy*qy<.92f)shade=.12f;(void)sx;(void)px;}
   C col=mul(mix(c3(.72f,.56f,.36f),c3(1,.9f,.7f),d),1.05f*shade);B[y][x]=mix(B[y][x],col,d*.94f);}
  for(int i=0;i<3;i++)star(cx-430+i*395,cy+120-i*150,1.6f,1.1f,c3(1,.92f,.8f),0);}
 else if(IS("storm-planet")){stars(1500,.9f,4);sphere(610,800,330,-.8f,-.45f,.62f,tJup,.004f,c3(1,.72f,.45f),.3f);star(150,690,2.2f,1.3f,c3(1,.9f,.75f),0);star(225,905,1.7f,1,c3(.9f,.92f,1),0);}
 else if(IS("red-planet")){stars(1500,.9f,5);sphere(500,830,320,.8f,-.45f,.55f,tMars,.004f,c3(1,.5f,.28f),.45f);sphere(890,655,17,.8f,-.45f,.55f,tMoon,.0f,c3(0,0,0),0);}
 else if(IS("blue-planet")){stars(1500,.9f,6);sphere(585,850,345,-.55f,-.8f,.38f,tIce,.003f,c3(.25f,.55f,1),.9f);sphere(205,665,26,-.55f,-.8f,.38f,tMoon,0,c3(0,0,0),0);}
 else if(IS("solar-eclipse")){stars(900,.5f,0);for(int y=0;y<H;y++)for(int x=0;x<W;x++){float dx=x-540,dy=y-755,d=hypotf(dx,dy)/165,th=atan2f(dy,dx);if(d<.98f){B[y][x]=c3(.001f,.0015f,.003f);continue;}float ax=cosf(th),ay=sinf(th);float s1=fbm(ax*2.2f+1,ay*2.2f,d*.12f,5),s2=rid(ax*6,ay*6,d*.22f+4,6);float len=.42f+.55f*powf(fabsf(cosf(th+.35f)),1.6f)+s1*.55f;float k=expf(-(d-1)/fmaxf(len,.12f)*1.5f);
   C o=mul(mix(c3(1,.95f,.9f),c3(.55f,.7f,1),ss(1,2.4f,d)),k*(.42f+s2*.95f)*.85f);o=add(o,mul(c3(1,1,1),expf(-(d-1)*26)*1.5f));o=add(o,mul(c3(1,.25f,.3f),expf(-(d-1)*42)*ss(.55f,.8f,s2)*2));B[y][x]=add(mul(B[y][x],1),mul(o,ss(.98f,1.005f,d)));}star(540+165*.72f,755-165*.70f,7,3.2f,c3(1,.97f,.92f),170);}
 else if(IS("comet")){Neb n={c3(.03f,.05f,.2f),c3(.05f,.1f,.32f),c3(.1f,.06f,.26f),c3(.05f,.1f,.2f),700,51,.8f,.2f,540,700,900,.5f};neb(n);stars(2100,.9f,7);float cx=330,cy=880,a=-.66f,ca=cosf(a),sa=sinf(a);for(int y=0;y<H;y++)for(int x=0;x<W;x++){float dx=x-cx,dy=y-cy,X=(dx*ca+dy*sa)/760,Y=(-dx*sa+dy*ca)/760;float d=hypotf(dx,dy);C o=mul(c3(.6f,1,.85f),1.5f*expf(-d/19)+.30f*expf(-d/62));
   if(X>0){float n=fbm(X*3,Y*42,3,6);float w1=.012f+X*.075f,i=expf(-powf(Y/w1,2))*expf(-X*2.1f);o=add(o,mul(c3(.32f,.58f,1),i*(.85f+n*1.7f)));float yy=Y-.22f*X*X-.05f*X,w2=.018f+X*.17f;float du=expf(-powf(yy/w2,2))*expf(-X*2.7f);o=add(o,mul(c3(1,.85f,.62f),du*(.62f+.5f*fbm(X*4,yy*14,9,5))));}B[y][x]=add(B[y][x],o);}star(cx,cy,3.2f,2,c3(.9f,1,.95f),0);}
 else if(IS("black-hole")){static C sky[H][W];stars(2300,1,9);{Neb n={c3(.1f,.05f,.2f),c3(.2f,.1f,.3f),c3(.3f,.12f,.1f),c3(.1f,.08f,.2f),700,61,.8f,.2f,540,700,900,.35f};neb(n);}memcpy(sky,B,sizeof B);float cx=540,cy=760,R=105,a=-.17f,ca=cosf(a),sa=sinf(a);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float dx=x-cx,dy=y-cy,d=hypotf(dx,dy),k=1-2.1f*R*R/(d*d+1);int ux=cl(cx+dx*k,0,W-1),uy=cl(cy+dy*k,0,H-1);C o=d<R*1.45f?c3(0,0,0):sky[uy][ux];float X=(dx*ca+dy*sa)/R,Y=(-dx*sa+dy*ca)/R,r=hypotf(X,Y);
   float n=fbm(atan2f(Y,X)*2.f,r*9,3,6);float halo=expf(-powf((r-1.72f)/.20f,2))*(1.0f+n*1.2f)*(Y<0?1:.55f),ph=expf(-powf((r-1.33f)/.028f,2))*1.1f;
   float Yd=Y/.115f,rd=hypotf(X,Yd);float n2=fbm(rd*7,atan2f(Yd,X)*1.5f,8,6);float disk=ss(1.35f,1.75f,rd)*expf(-(rd-1.6f)*.75f)*ss(4.6f,3.2f,rd)*(.8f+n2*1.2f);if(Y<0&&r<1.62f)disk=0;float dop=cl(1-X*.27f,.3f,1.9f);
   C hot=mix(c3(1,.38f,.09f),c3(1,.88f,.66f),cl(1.7f-rd*.42f,0,1));C hh=mix(c3(1,.42f,.12f),c3(1,.85f,.6f),expf(-fabsf(r-1.6f)*4));o=add(o,mul(hh,(halo*1.25f+ph)*dop));o=add(o,mul(hot,disk*2.1f*dop));o=add(o,mul(c3(1,.45f,.15f),expf(-r*.85f)*.16f*ss(1.2f,1.8f,r)));B[y][x]=o;}}
 else if(IS("milky-way")){for(int y=0;y<H;y++)for(int x=0;x<W;x++){float a=1.05f,dx=(x-520)/520.f,dy=(y-520)/520.f,X=dx*cosf(a)-dy*sinf(a)*-1,Y=-dx*sinf(a)*1+dy*cosf(a)*1;X=dx*cosf(a)+dy*-sinf(a);Y=dx*sinf(a)+dy*cosf(a);float n=fbm(X*1.7f,Y*3.2f,4,8),n2=fbm(X*3+n,Y*7,9,8);float bd=expf(-powf((Y+n*.24f)/.34f,2));float du=expf(-powf((Y+n*.3f-.02f)/.10f,2))*ss(-.18f,.2f,n2+.08f);C o=mul(mix(c3(.32f,.4f,.8f),c3(1,.72f,.5f),expf(-powf(Y/.2f,2))*ss(-1.2f,.6f,-X)),bd*(.30f+n2*.75f+.22f));o=mul(o,1-.85f*cl(du*1.4f,0,1));o=add(o,mul(c3(.05f,.12f,.2f),ss(400,1000,y)*.55f));B[y][x]=add(B[y][x],mul(o,1.25f));}
  for(int i=0;i<9000;i++){float x=rnd()*W,y=rnd()*H;float a=1.05f,dx=(x-520)/520.f,dy=(y-520)/520.f,Y=dx*sinf(a)+dy*cosf(a);if(rnd()>.18f+.82f*expf(-Y*Y*7))continue;float q=rnd();star(x,y,.55f+q*q*.4f,.08f+.8f*powf(q,8),temp(rnd()),0);}stars(300,1,5);
  for(int L_=0;L_<3;L_++)for(int x=0;x<W;x++){float h=860+L_*85-(90-L_*12)*(rid(x/(420.f-L_*60),L_*7.3f,2,7)*1.5f)+fbm(x/60.f,L_*3.f,1,5)*26;for(int y=(int)h;y<H;y++){if(y<0)continue;C m=mix(c3(.035f,.06f,.10f),c3(.004f,.007f,.014f),L_/2.f);float e=ss(0,3,y-h);B[y][x]=mix(B[y][x],m,e);}}}
 else if(IS("twin-galaxies")){stars(1500,.9f,4);sd=4;galaxy(385,680,250,.72f,.5f,2,2.2f,c3(1,.8f,.55f),c3(.45f,.62f,1),1.35f);sd=19;galaxy(740,850,205,.5f,-.7f,2,-2.4f,c3(1,.76f,.5f),c3(.6f,.6f,1),1.3f);for(int y=0;y<H;y++)for(int x=0;x<W;x++){float t=cl((x-385)/355.f,0,1),yy=y-(680+170*t-95*sinf(t*3.1416f));float n=fbm(x/90.f,y/90.f,3,6);B[y][x]=add(B[y][x],mul(c3(.55f,.6f,1),expf(-powf((yy+n*40)/30,2))*ss(330,440,x)*ss(800,690,x)*.17f*(1+n*2)));}}
 else{fprintf(stderr,"no %s\n",s);return 1;}
 char f[99];sprintf(f,"%s.ppm",s);out(f,ex);return 0;}
