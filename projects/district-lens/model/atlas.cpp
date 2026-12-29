// Offline orthographic architectural plates for District Lens. Metres, Z up.
// Geometry and materials are generated here. Embree is only used to trace rays.
#include <embree4/rtcore.h>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <vector>
#include <random>
#include <omp.h>
using namespace std;
constexpr float pi=3.14159265f;
struct V {
    float x=0,y=0,z=0;
    V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
    V operator*(float s)const{return{x*s,y*s,z*s};}
    V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}
    float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
    V cross(V b)const{return{y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
    V unit()const{return *this*(1.f/sqrtf(dot(*this)+1e-15f));}
};
V mix(V a,V b,float k){return a*(1-k)+b*k;}
float clamp1(float k){return max(0.f,min(1.f,k));}
float smooth(float a,float b,float x){float k=clamp1((x-a)/(b-a));return k*k*(3-2*k);}
mt19937 rng(45452);
float rnd(float a=0,float b=1){return a+(b-a)*float(rng())/rng.max();}
int pick(int a,int b){return a+int(rng()%(b+1-a));}

struct Triangle{unsigned a,b,c;};
struct Surface {V albedo;int zone;int kind;};
vector<V> verts;
vector<Triangle> faces;
vector<Surface> surfaces;
int zone=0;
// A street grid following both banks, with additional bends beyond the centre.
float river(float y){return 72*sinf(y*.0054f+.2f)+40*sinf(y*.0029f-.5f);}
float bank(float y){return 76.f+10*cosf(y*.008f+1.2f);}
V world(V p){
    float t=smooth(780,40,abs(p.x));
    return {p.x+river(p.y)*(.32f+.68f*t)+clamp(p.x/60.f,-1.f,1.f)*(bank(p.y)-76)*t,p.y+max(0.f,p.x-200)*.105f,p.z};
}
bool warped=true;
unsigned vertex(V a){verts.push_back(warped?world(a):a);return verts.size()-1;}
void tri(unsigned a,unsigned b,unsigned c,V col,int kind=0){faces.push_back({a,b,c});surfaces.push_back({col,zone,kind});}
void quad(V a,V b,V c,V d,V col,int kind=0){
    auto i=vertex(a);vertex(b);vertex(c);vertex(d);
    tri(i,i+1,i+2,col,kind);tri(i,i+2,i+3,col,kind);
}
V ivory={239,235,224},road={185,184,176},pave={222,219,210},slate={160,161,154},bark={133,127,110};
void slab(float x,float y,float w,float d,float z,float h,V col,int kind=0){
    unsigned a=verts.size();
    for(float k:{z,z+h}){
        vertex({x-w/2,y-d/2,k});vertex({x+w/2,y-d/2,k});
        vertex({x+w/2,y+d/2,k});vertex({x-w/2,y+d/2,k});
    }
    for(int j=0;j<4;j++){
        auto i=a+j,n=a+(j+1)%4;
        tri(i,n,n+4,col,kind);tri(i,n+4,i+4,col,kind);
    }
    tri(a+4,a+5,a+6,col,kind);tri(a+4,a+6,a+7,col,kind);
}
void strip(float left,float right,float start,float end,float z,V col,int kind=0){
    for(float y=start;y<end;y+=10){
        float ny=min(y+10,end);
        quad({left,y,z},{right,y,z},{right,ny,z},{left,ny,z},col,kind);
    }
}
void tree(float x,float y,float r,float z=1.1f){
    V center=world({x,y,z+r*1.34f});
    warped=false;
    V leaf=V{167,168,148}*rnd(.88,1.22);
    slab(center.x,center.y,r*.19,r*.19,z,r,bark);
    int n=7;
    unsigned bot=vertex(center-V{0,0,r*.75f});
    float phase=rnd(0,pi);
    for(int j=0;j<3;j++){
        for(int i=0;i<n;i++){
            float a=i*2*pi/n+j*.4+phase,rr=r*rnd(.83,1.16)*(j==1?1:.77);
            vertex(center+V{rr*cosf(a),rr*sinf(a),r*(j-1)*.59f+r*rnd(-.14,.14)});
        }
    }
    unsigned top=vertex(center+V{0,0,r*1.09f});
    for(int i=0;i<n;i++){
        unsigned a=bot+1+i,b=bot+1+(i+1)%n;
        tri(bot,b,a,leaf,2);tri(top,a+2*n,b+2*n,leaf,2);
        for(int k=0;k<2;k++,a+=n,b+=n){
            tri(a,b,a+n,leaf,2);tri(b,b+n,a+n,leaf,2);
        }
    }
    warped=true;
}
FILE* footprints=nullptr;
void building(float x,float y,float w,float d,float h,bool detail){
    if(footprints && abs(x)<519 && abs(y)<552)
        fprintf(footprints,"[%.2f,%.2f,%.2f,%.2f,%.2f,%d],\n",x,y,w,d,h,zone);
    float z=1.12f;
    if(zone==5){
        // Sheltered storefronts, awnings and columns on the promenade.
        for(int k=0;k<5;k++){
            float yy=y-d*.4f+k*d*.2f;
            slab(x+w/2+.08f,yy,.3f,d*.154f,1.22f,3.45f,{69,81,86},0);
            slab(x+w/2+.79f,yy,2.11f,d*.168f,4.38f,.21f,ivory,0);
            slab(x+w/2+1.6f,yy+d*.073f,.26f,.26f,1.15f,3.2f,ivory,0);
        }
        for(int k=0;k<6;k++){
            float xx=x-w*.416f+k*w/6;
            slab(xx,y-d/2-.06,w*.131,.3,1.2,3.4,{82,83,79},0);
            slab(xx,y-d/2-.76,w*.15,1.87,4.38,.23,ivory,0);
        }
    }
    V stone=ivory*rnd(.93,1.045);
    int style=pick(0,7);
    if(h>45||style<2){
        float rise=min(h*.28f,rnd(6,14));
        slab(x,y,w,d,z,rise,stone,1);z+=rise;h-=rise;
        w*=rnd(.72,.92);d*=rnd(.68,.89);
    }
    int levels=(h>75&&style%3==1)?3:1;
    for(int k=0;k<levels;k++){
        float step=levels==1?h:(k==0?.62f:k==1?.25f:.13f)*h;
        slab(x,y,w,d,z,step,stone,1);
        // Ribbons and vertical fins catch the raking light.
        if(detail||h>52){
            int count=int(step/(style<=3?4.2:5.4));
            if(style%4==0||style==5){
                for(int i=1;i<count;i++)
                    slab(x,y,w+.92,d+.92,z+step*i/count,.64,stone*1.06,1);
            }else if(style!=3){
                for(int i=-1;i<=1;i+=2){
                    for(float xx=x-w/2+.85;xx<x+w/2;xx+=3.3)
                        slab(xx,y+i*d*.5,.68,.86,z,step-.4,stone*1.035,1);
                    for(float yy=y-d/2+.85;yy<y+d/2;yy+=3.3)
                        slab(x+i*w*.5,yy,.86,.68,z,step-.4,stone*1.035,1);
                }
            }else{
                for(int i=1;i<count;i++){
                    float u=z+step*i/count;
                    slab(x,y,w+.08,d+.08,u,.82,stone*.82,1);
                }
            }
        }
        z+=step;
        if(k<levels-1){w*=.8f;d*=.8f;}
    }
    if(style!=2){
        for(int s:{-1,1}){
            slab(x+s*(w-.55)/2,y,.55,d,z,.77,stone,1);
            slab(x,y+s*(d-.55)/2,w,.55,z,.77,stone,1);
        }
        if(rnd()<.81)slab(x+rnd(-.16,.16)*w,y+rnd(-.2,.2)*d,w*rnd(.18,.55),d*rnd(.23,.43),z,rnd(1.4,4.8),stone*.97,1);
        if(detail&&rnd()<.75)
            for(int j=0;j<pick(2,6);j++)slab(x-w*.33+j*1.6,y-d*.3,1.22,2.7,z,1.16,stone*.86,1);
    }
}
constexpr float X=102,Y=92,quay=109;
int district(int s,int col,int j){
    if(s==-1 && col<=2&&j>=-1&&j<=1&&!(col==2&&j==-1))return 1;
    if(s== 1 && col<=2&&j>=-1&&j<=1&&!(col==0&&j==1))return 2;
    if(s==-1 && col<=2&&j>=3&&j<=5)return 3;
    if(s== 1 && col<=2&&j>=-5&&j<=-3)return 4;
    return 0;
}
void block(int s,int i,int j){
    float x=s*(quay+(i+.5f)*X),y=(j+.5f)*Y;
    float w=X-(i==0?18:14),d=Y-15;
    zone=district(s,i,j);if(s==-1&&i==0&&j==0)zone=5;
    bool park=(s<0&&((i==1&&j==1)||(i==0&&j==-2)))||(s>0&&i==1&&j==-1)||(!zone&&rnd()<.082);
    slab(x,y,w,d,.3,.85,pave,3);
    if(park){
        slab(x,y,w-6,d-7,1.15,.21,V{196,197,174},2);
        for(int n=0;n<60;n++){
            float dx=rnd(-w*.42,w*.42),dy=rnd(-d*.42,d*.42);
            if(abs(dx+dy) > 6 && abs(dx-dy)>5) tree(x+dx,y+dy,rnd(2.4,5.2),1.36f);
        }
    }else{
        bool detail=(i<3&&j>=-2&&j<=2);
        float core=expf(-powf((x+338)/255,2)-powf((y-94)/253,2));
        float other=expf(-powf((x-370)/259,2)-powf((y-246)/273,2));
        float strength=(core+other*.85)*rnd(.55,1.35);
        int nx=pick(2,3),ny=pick(2,3);
        if((strength>.52||zone==2)&&rnd()<.65)nx=ny=2;
        if(i==0&&s<0&&j==0)nx=ny=2;
        float a=w-9,b=d-10;
        for(int u=0;u<nx;u++)for(int v=0;v<ny;v++){
            float xx=x+(u+.5f-nx*.5f)*a/nx,yy=y+(v+.5f-ny*.5f)*b/ny;
            float ww=a/nx-rnd(2,6),dd=b/ny-rnd(3,9);
            float h=rnd(9,25)+powf(rnd(),2)*strength*135;
            if(zone==1||zone==5) h=rnd(14,38)+max(0.f,strength)*rnd(0,55);
            if(zone==2)h=rnd(12,37);
            if(zone==3)h=rnd(7,21);
            if(zone==4)h=rnd(18,47);
            if(i==0&&s<0&&j==0){
                h=(float[4]){34,61,20,38}[u*2+v];
            }
            if(i==1&&s<0&&j==0&&u==0&&v==1)h=158;
            if(i==3&&s<0&&j==1&&u==1&&v==0)h=185;
            if(i==2&&s>0&&j==2&&u==0&&v==1)h=153;
            if(i==0)h=min(h,65.f); if(s<0&&i==2&&j==0&&u==1&&v==1)h=100;
            if(rnd()<.11&&!zone){for(int n=0;n<5;n++)tree(xx+rnd(-7,7),yy+rnd(-6,6),rnd(3,5));}
            else building(xx,yy,ww,dd,h,detail);
        }
    }
    if(i<6&&abs(j)<8){
        for(int k=0;k<7;k++){
            if(rnd()>.18)tree(x-w*.42+k*w*.14,y-d*.5+2,rnd(1.7,3.2));
            if(rnd()>.25)tree(x+w*.5-2,y-d*.4+k*d*.13,rnd(1.8,3.6));
        }
        for(int k=0;k<pick(1,6);k++){
            float cx=x-w/2+8+pick(0,9)*6,cy=y-d/2-3;
            slab(cx,cy,4.2,1.9,.35,1.45,ivory*rnd(.75,1));
        }
        for(int k=0;k<6;k++)slab(x+w/2-.75,y-d/2-1.7-2.4*k,3,1.08,.38,.035,ivory);
    }
    // A thin survey boundary along the outside of the selected blocks.
    if(zone){
        for(int q:{-1,1}){
            if(district(s,i+q,j)!=(zone==5?1:zone) || i+q<0)slab(x+s*q*X/2,y,3,Y+3,.45,.48,ivory,4);
            if(district(s,i,j+q)!=(zone==5?1:zone))slab(x,y+q*Y/2,X+3,3,.46,.48,ivory,4);
        }
    }
    zone=0;
}
void bridge(float y,bool major){
    float width=major?18:12;
    for(int i=-2;i<=2;i++){
        if(i)slab(36*i,y,4,width-1,-4,6.8,pave);
    }
    for(int i=-5;i<5;i++){
        float x=22*i+11;
        slab(x,y,22.1,width,-.28,2.25,pave);
        slab(x,y,22.1,width-3,1.98,.04,road);
        for(int s:{-1,1})slab(x,y+s*(width/2-.4),22.1,.72,2,1.53,ivory);
        for(int n=0;n<3;n++)slab(x+7*n-7,y,4,.28,2.05,.1,ivory);
    }
    if(major){
        for(int s:{-1,1}){
            float by=y+s*(width/2-.58);
            for(int i=-41;i<41;i++){
                float a=14.f*(1.f-i*i/1681.f),b=14.f*(1.f-(i+1)*(i+1)/1681.f);
                slab(i+.5,by,1.2,1.1,2+min(a,b),1.12+abs(a-b),ivory);
                if(i%4==0)slab(i,by,.38,.38,2,a,ivory);
            }
        }
    }
}
void city(){
    warped=false;
    quad({-3200,-3200,-3},{3200,-3200,-3},{3200,3200,-3},{-3200,3200,-3},{49,83,103},5);
    warped=true;
    for(int s:{-1,1}){
        for(int i=0;i<11;i++)for(int j=-13;j<=13;j++)block(s,i,j);
        for(int i=0;i<12;i++)strip((76+i*X)*s,(76+i*X+X)*s,-1900,1900,.35,road);
        for(int j=-190;j<190;j++){
            float y=10*j+5;
            slab(s*84,y,16,10,-4,5,pave);
            slab(s*76.4,y,.8,10,1,.62,ivory);
            if(abs(y)<980&&abs(remainder(y,4*Y))>13)tree(s*86,y,rnd(2.7,4.5),1);
            if(j%5==0)slab(s*96,y,1.34,49,.36,.1,pave);
        }
        for(int k=0;k<4;k++)strip(s*(73-k*3),s*(72.5-k*3),-1480,1480,-2.93,{67,100,113},5);
    }
    for(int j=-3;j<=3;j++)bridge(j*4*Y,j==0||j==-2);
    // River walk
    // Lamps and walkers keep the block view at a human scale.
    for(int k=0;k<31;k++){
        float y=k*9-114;
        if(abs(y)<9)continue;
        slab(-79,y,.31,.31,1,4.25,bark);
        slab(-79,y,1,.6,5.2,.34,pave);
        float x=-81.5+.64*sinf(float(k));
        slab(x,y,.51,.5,1,1.26,slate);
        slab(x,y,.44,.42,2.26,.45,pave);
        if(k%3==1){
            slab(x-1,y+.25,.47,.55,1,1.21,bark);
            slab(x-1,y+.25,.4,.48,2.21,.4,pave);
        }
    }
    for(int k=0;k<7;k++)slab(-108-k*2.22,0,1,3,.45,.1,ivory);
    for(int k=0;k<14;k++)slab(-99,13+k*5,.33,2.6,.39,.04,ivory);
    for(float y:{132.f,-236.f,548.f,-516.f,247.f,-74.f}){
        float x=rnd(-37,37);
        slab(x,y,6,22,-3,2,ivory);
        slab(x,y+2,4.7,12,-1,1.7,pave);
        slab(x,y+2,4,8,.71,.36,slate);
    }
}
RTCScene scene;
void bake(){
    RTCDevice device=rtcNewDevice(nullptr);
    scene=rtcNewScene(device);
    RTCGeometry g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
    rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,verts.data(),0,sizeof(V),verts.size());
    rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,faces.data(),0,sizeof(Triangle),faces.size());
    rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);rtcCommitScene(scene);
    fprintf(stderr,"%zu triangles\n",faces.size());
}
thread_local unsigned seed=1;
float roll(){
    seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;
    return (seed>>8)*(1.f/16777216.f);
}
V sphere(){
    float z=roll()*2-1,rr=sqrtf(1-z*z),a=roll()*2*pi;
    return {rr*cosf(a),rr*sinf(a),z};
}
bool blocked(V p,V d,float dist){
    RTCRay ray{p.x,p.y,p.z,.025f,d.x,d.y,d.z,0,dist,~0u,0,0};
    rtcOccluded1(scene,&ray);
    return ray.tfar<0;
}
struct Camera{V at; float span,pitch,bearing;};
const Camera plates[]={
    {{-218,2,24},1120,36,33},
    {{-25,31,17},1240,55,30},
    {{-137,46,22},241,25,38},
    {{-225,40,0},858,90,0},{{275,40,0},858,90,0},
    {{-221,412,0},858,90,0},{{201,-355,0},858,90,0}
};
const V sun=V{-.96f,-.59f,.84f}.unit();
struct Pass{
    Camera cam;
    V right,up,dir;
    float focus[6]={};
    int ink=2;
    bool plan;
    V shade(V origin,int rays){
        RTCRayHit hit;
        hit.ray={origin.x,origin.y,origin.z,0,dir.x,dir.y,dir.z,0,5000,~0u,0,0};
        hit.hit.geomID=RTC_INVALID_GEOMETRY_ID;
        rtcIntersect1(scene,&hit);
        if(hit.hit.geomID==RTC_INVALID_GEOMETRY_ID)return ivory;
        auto s=surfaces[hit.hit.primID];
        V col=s.albedo;
        V p=origin+dir*hit.ray.tfar;
        V n=V{hit.hit.Ng_x,hit.hit.Ng_y,hit.hit.Ng_z}.unit();
        if(n.dot(dir)>0)n=n*(-1);
        float light=0,ambient=0;
        for(int i=0;i<rays;i++){
            V l=sun+sphere()*.025;
            if(n.dot(l)>0&&!blocked(p,l,430))light+=n.dot(l);
            if(!blocked(p,(n+sphere()).unit(),roll()*22+2))ambient+=1;
        }
        light/=rays;ambient/=rays;
        float f=focus[s.zone];
        if(s.kind==1||s.kind==3||s.kind==4){
            V paint=s.zone==ink?V{60,98,131}:V{255,164,52};
            if(s.kind==4)paint=s.zone==ink?V{18,41,70}:V{224,110,2};
            col=mix(col,paint*(col.x/237.f),f*(s.kind==3?.72f:1.f));
        }
        // Soft skylight with a warm key and a cool shaded side.
        V illum=V{.292,.344,.409}+V{.233,.22,.195}*ambient
            +V{.141,.129,.105}*max(0.f,n.z)+V{.69,.637,.555}*light;
        if(s.kind==2)illum=illum+V{.07,.07,.07};
        if(s.kind==5){
            float r=2*sinf(p.x*.76f+sinf(.08f*p.y)*8)+2*cosf(p.y*.33f)+roll()*6;
            col=col+V{r,r,r};
            illum=illum*1.05;
        }
        V out=col*illum;
        // Aerial perspective only outside the foreground.
        if(!plan)out=mix(out,{245,242,233},.7*smooth(.08,.48,(p-cam.at).dot(up)/cam.span));
        return out;
    }
    void draw(int w,int h,int aa,int rays,string file){
        float theta=cam.bearing*pi/180,phi=cam.pitch*pi/180;
        right={cosf(theta),sinf(theta),0};
        dir={-sinf(theta)*cosf(phi),cosf(theta)*cosf(phi),-sinf(phi)};
        up=right.cross(dir);
        vector<unsigned char> rgb(w*h*3);
        for(auto p:{world({-258,46,120}),world({247,46,46}),world({-139,23,21}),world({-110,0,2})}){
            fprintf(stderr,"   %.3fx%.3f",.5+(p-cam.at).dot(right)/cam.span,.5-(p-cam.at).dot(up)*w/(cam.span*h));
        }
        double t=omp_get_wtime();
        #pragma omp parallel for schedule(dynamic,4)
        for(int y=0;y<h;y++){
            for(int x=0;x<w;x++){
                seed=unsigned(x+y*w+1)*214013u;
                V color;
                for(int a=0;a<aa;a++)for(int b=0;b<aa;b++){
                    V origin=cam.at-dir*2100+
                        right*((x-w*.5f+(a+.22f+.56f*roll())/aa)*cam.span/w)+
                        up*((h*.5f-y-(b+.22f+.56f*roll())/aa)*cam.span/w);
                    color=color+shade(origin,rays);
                }
                color=color*(1.f/(aa*aa));
                int k=(w*y+x)*3;
                float grain=(roll()+roll()-1)*4;
                for(float c:{color.x,color.y,color.z})rgb[k++]=clamp(c+grain,.0f,255.f);
            }
        }
        FILE* f=fopen(file.c_str(),"wb");
        if(!f){perror("open");exit(2);}
        fprintf(f,"P6\n%d %d\n255\n",w,h);fwrite(rgb.data(),1,rgb.size(),f);fclose(f);
        fprintf(stderr,"  %s %.2fs\n",file.c_str(),omp_get_wtime()-t);
    }
};
// The first movement opens up the second bank. The second stays anchored on
// North Quay as the camera drops. Steps are equally spaced in log magnification.
Camera between(Camera a,Camera b,float k){
    float span=a.span*powf(b.span/a.span,k);
    float travel=(a.span-span)/(a.span-b.span);
    return {mix(a.at,b.at,travel),span,a.pitch+(b.pitch-a.pitch)*k,a.bearing+(b.bearing-a.bearing)*k};
}
int main(int argc,char**argv){
    if(argc!=3){fprintf(stderr,"atlas output-directory plates|motion|maps|draft\n");return 1;}
    if(string(argv[2])=="buildings"){
        footprints=fopen((string(argv[1])+"/buildings.js").c_str(),"w");
        if(!footprints)return 2;
        fputs("// Marlow in metres. Centre X, Y, width, depth, height, district.\nexport default [\n",footprints);
        city();
        fputs("];\n",footprints);fclose(footprints);return 0;
    }
    city();bake();
    string mode=argv[2],out=string(argv[1])+"/";
    if(mode=="draft"||mode=="plates"){
        for(int i=0;i<=2;i++){
            Pass v;v.cam=plates[i];v.plan=false;
            v.focus[5]=1;v.focus[1]=i<2;v.focus[2]=i==1;
            if(mode=="draft")v.draw(860,760,2,3,out+"p"+to_string(i)+".ppm");
            else v.draw(1720,1520,3,4,out+"p"+to_string(i)+".ppm");
        }
    }
    if(mode=="maps")for(int i=1;i<=4;i++)for(int n=0;n<2;n++){
        Pass v;v.cam=plates[i+2];v.plan=true;v.ink=n?i:-1;
        v.focus[i]=1;v.focus[5]=v.focus[1];
        v.draw(960,480,3,3,out+"map"+to_string(i)+(n?"b":"a")+".ppm");
    }
    if(mode=="motion")for(int i=0;i<=84;i++){
        int segment=i<32?0:1;
        float k=segment?(i-32)/52.f:i/32.f;
        Pass v;v.cam=between(plates[segment],plates[segment+1],k);v.plan=false;
        v.focus[5]=1;
        v.focus[1]=1-smooth(41,69,i);
        v.focus[2]=smooth(4,27,i)*(1-smooth(34,54,i));
        char file[32];snprintf(file,sizeof file,"f%03d.ppm",i);
        v.draw(1032,912,2,2,out+file);
    }
}
