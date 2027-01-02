// Offline diffuse transport for Sela. Requires the Embree 4 and libwebp development packages.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <embree4/rtcore.h>
#include <string>
#include <vector>
extern "C" size_t WebPEncodeRGB(const uint8_t *, int, int, int, float, uint8_t **);
extern "C" void WebPFree(void *);
using namespace std;
struct V {
  float x, y, z;
  V operator+(V v) const { return {x + v.x, y + v.y, z + v.z}; }
  V operator-(V v) const { return {x - v.x, y - v.y, z - v.z}; }
  V operator*(float s) const { return {x * s, y * s, z * s}; }
  V operator*(V v) const { return {x * v.x, y * v.y, z * v.z}; }
  float dot(V b) const { return x * b.x + y * b.y + z * b.z; }
  V cross(V b) const { return {y * b.z - z * b.y, z * b.x - x * b.z, x * b.y - y * b.x}; }
  V unit() const { return *this * (1.f / sqrtf(dot(*this) + 1e-16f)); }
  float mean() const { return (x + y + z) / 3; }
};
struct Vertex {
  V p, n;
  float u, v, s, t;
  V rgb;
  float material;
};
struct Lamp {
  V center;
  float power, radius;
};
struct Tile {
  int start, count, x, y, w, h;
};
struct Hit {
  V p, n;
  int tri;
};
struct Pair {
  V day, night;
  Pair operator+(Pair b) const { return {day + b.day, night + b.night}; }
  Pair operator*(float s) const { return {day * s, night * s}; }
  Pair operator*(V s) const { return {day * s, night * s}; }
};
RTCScene scene;
vector<Vertex> vertices;
vector<Hit> samples;
vector<Lamp> lamps;
vector<Tile> tiles;
int W, H, cut;
thread_local unsigned rnd = 1;
float nextf() {
  rnd ^= rnd << 13;
  rnd ^= rnd >> 17;
  rnd ^= rnd << 5;
  return float(rnd >> 8) * (1.f / 16777216);
}
bool visible(V p, V d, float dist) {
  RTCRay ray = {p.x, p.y, p.z, .0008f, d.x, d.y, d.z, 0, dist, ~0u, 0, 0};
  rtcOccluded1(scene, &ray);
  return ray.tfar >= 0;
}
void raster(Tile t) {
  for (int j = t.start; j < t.start + t.count; j += 3) {
    auto a = vertices[j], b = vertices[j + 1], c = vertices[j + 2];
    auto coord = [](Vertex a) { return V{a.u * W - .5f, a.v * H - .5f, 0}; };
    V A = coord(a), B = coord(b), C = coord(c), s = B - A, h = C - A;
    float det = s.x * h.y - s.y * h.x;
    if (abs(det) < 1e-9)
      continue;
    int x1 = int(min({A.x, B.x, C.x})), x2 = int(max({A.x, B.x, C.x}) + .999f);
    int y1 = int(min({A.y, B.y, C.y})), y2 = int(max({A.y, B.y, C.y}) + .999f);
    for (int y = max(t.y, y1); y <= min(t.y + t.h - 1, y2); y++)
      for (int x = max(x1, t.x); x <= min(x2, t.x + t.w - 1); x++) {
        float dx = x - A.x, dy = y - A.y;
        float u = (dx * h.y - dy * h.x) / det, v = (dy * s.x - dx * s.y) / det, w = 1 - u - v;
        if (min({u, v, w}) < -.002)
          continue;
        V n = (a.n * w + b.n * u + c.n * v).unit();
        V p = a.p * w + b.p * u + c.p * v;
        if (a.material == 8 || a.material == 6) {
          if (a.material == 6 && n.y < 0)
            n = n * (-1);
        }
        samples[y * W + x] = {p + n * .0025f, n, j + 1};
      }
  }
}
Pair direct(int index) {
  Hit h = samples[index];
  if (!h.tri)
    return {};
  rnd = index + 109;
  V p = h.p, N = h.n;
  const V sun = (cut ? V{-.95f, 1.25f, .78f} : V{-.61f, .43f, 1.f}).unit();
  float ns = max(0.f, N.dot(sun)), v = 0;
  if (ns > 0)
    for (int i = 0; i < 10; i++) {
      V d = sun + V{nextf() - .5f, nextf() - .5f, nextf() - .5f} * (cut ? .119f : .048f);
      if (visible(p, d, 50))
        v += .1f;
    }
  V day = V{1.f, .829f, .586f} * (v * ns * (cut ? 1.35f : 4.85f));
  V night{};
  for (auto &lamp : lamps) {
    V d = lamp.center - p;
    float l = sqrtf(d.dot(d)), cosN = max(0.f, N.dot(d) / max(.001f, l));
    if (l > 4.6f || cosN <= 0)
      continue;
    float strength = cosN * lamp.power / (.23f + l * l) * min(1.f, 4.6f - l);
    if (strength < .008f)
      continue;
    const int rays = strength > .22f ? 8 : 3;
    float amount = 0;
    for (int j = 0; j < rays; j++) {
      V ray = d + V{nextf() - .5f, nextf() - .5f, nextf() - .5f} * (1.53f * lamp.radius);
      if (visible(p, ray, .986f))
        amount += 1.f / rays;
    }
    night = night + V{1, .557f, .242f} * (strength * amount);
  }
  return {day + night * .052f, night};
}
Pair gather(int index, const vector<Pair> &light, int rays, int bounce) {
  auto h = samples[index];
  if (!h.tri)
    return {};
  V N = h.n, p = h.p;
  rnd = index * 5 + 789 + bounce * 7821;
  V side = N.cross(abs(N.z) < .94f ? V{0, 0, 1} : V{1, 0, 0}).unit(), up = N.cross(side);
  Pair sum{};
  float ambient = 0;
  const float start = nextf() * 6.28f;
  for (int i = 0; i < rays; i++) {
    float r = (i + nextf()) / rays, a = start + i * 2.39996323f;
    V dir = N * sqrtf(1 - r) + (side * cosf(a) + up * sinf(a)) * sqrtf(r);
    RTCRayHit rh{};
    rh.ray = {p.x, p.y, p.z, .001f, dir.x, dir.y, dir.z, 0, 60, ~0u, 0, 0};
    rh.hit.geomID = RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene, &rh);
    float l = rh.ray.tfar;
    ambient += min(1.f, l * 1.35f);
    if (rh.hit.geomID == RTC_INVALID_GEOMETRY_ID) {
      if (!bounce) {
        float f = clamp(.63f + .64f * dir.y, .25f, 1.0f);
        sum.day = sum.day + V{.90f, .962f, 1.05f} * (f * (cut ? .91f : 1.55f));
        sum.night = sum.night + V{.16f, .26f, .49f} * (f * (cut ? .69f : .97f));
      }
    } else {
      int j = rh.hit.primID * 3;
      const Vertex &A = vertices[j];
      const Vertex &B = vertices[j + 1];
      const Vertex &C = vertices[j + 2];
      float u = rh.hit.u, v = rh.hit.v, w = 1 - u - v;
      int x = int((A.u * w + B.u * u + C.u * v) * W), y = int((A.v * w + B.v * u + C.v * v) * H);
      if (x >= 0 && x < W && y >= 0 && y < H) {
        Pair refl = light[y * W + x];
        sum = sum + refl * A.rgb * (bounce ? .68f : .85f);
      }
    }
  }
  float ao = ambient / rays;
  Pair base =
      bounce ? Pair{}
             : Pair{V{.17f, .151f, .127f} * (ao * (cut ? 1.1f : 1.31f)), V{.147f, .119f, .097f} * ao};
  return sum * (1.f / rays) + base;
}
void smoothLight(const vector<Pair> &source, vector<Pair> &result, int r) {
#pragma omp parallel for schedule(dynamic)
  for (int i = 0; i < (int)tiles.size(); i++) {
    auto t = tiles[i];
    for (int y = t.y; y < t.y + t.h; y++)
      for (int x = t.x; x < t.x + t.w; x++) {
        int k = y * W + x;
        if (!samples[k].tri)
          continue;
        float total = 0;
        Pair sum{};
        for (int j = max(y - r, t.y); j <= min(y + r, t.y + t.h - 1); j++)
          for (int l = max(x - r, t.x); l <= min(x + r, t.x + t.w - 1); l++) {
            int b = j * W + l;
            if (!samples[b].tri)
              continue;
            float weight = float((r + 1 - abs(j - y)) * (r + 1 - abs(l - x)));
            weight *= max(0.f, samples[k].n.dot(samples[b].n));
            sum = sum + source[b] * weight;
            total += weight;
          }
        if (total > 0)
          result[k] = sum * (1.f / total);
      }
  }
}
void save(const string &name, vector<Pair> &light) {
  vector<uint8_t> bytes(W * H * 3);
  // Dilate boundary colours into each chart's padding without crossing other charts.
  vector<unsigned char> mask(W * H);
  for (int k = 0; k < W * H; k++)
    mask[k] = samples[k].tri != 0;
  for (int pass = 1; pass <= 4; pass++) {
    for (auto t : tiles)
      for (int y = t.y - 2; y < t.y + t.h + 2; y++)
        for (int x = t.x - 2; x < t.x + t.w + 2; x++) {
          int k = y * W + x;
          if (mask[k])
            continue;
          for (int d : {-1, 1, -W, W}) {
            int b = k + d;
            if (b < 0 || b >= W * H || !mask[b] || mask[b] > pass)
              continue;
            if (b % W < t.x - 2 || b % W >= t.x + t.w + 2 || b / W < t.y - 2 || b / W >= t.y + t.h + 2)
              continue;
            light[k] = light[b];
            mask[k] = pass + 1;
            break;
          }
        }
  }
  for (int i = 0; i < 2; i++) {
    auto enc = [](float k) { return (uint8_t)roundf(255 * sqrtf(k / (k + 1))); };
    for (int k = 0; k < W * H; k++) {
      V a = i ? light[k].night : light[k].day;
      bytes[3 * k] = enc(a.x);
      bytes[3 * k + 1] = enc(a.y);
      bytes[3 * k + 2] = enc(a.z);
    }
    uint8_t *data = nullptr;
    size_t length = WebPEncodeRGB(bytes.data(), W, H, 3 * W, 91, &data);
    FILE *fp = fopen(("public/light/" + name + (i ? "-night.webp" : "-day.webp")).c_str(), "wb");
    fwrite(data, 1, length, fp);
    fclose(fp);
    WebPFree(data);
    printf("%s %i = %zu bytes\n", name.c_str(), i, length);
  }
}
int main(int argc, char **argv) {
  if (argc < 2)
    return 1;
  string name = argv[1];
  FILE *file = fopen((string(getenv("SELA_BAKE")) + "/" + name + ".bin").c_str(), "rb");
  if (!file)
    return 2;
  int header[6];
  fread(header, sizeof(int), 6, file);
  W = header[0];
  H = header[1];
  cut = header[5];
  auto read = [&](auto &buffer, int n) {
    buffer.resize(n);
    fread(buffer.data(), sizeof(buffer.front()), n, file);
  };
  read(lamps, header[4]);
  read(tiles, header[3]);
  read(vertices, header[2]);
  fclose(file);
  auto device = rtcNewDevice(nullptr);
  scene = rtcNewScene(device);
  auto geom = rtcNewGeometry(device, RTC_GEOMETRY_TYPE_TRIANGLE);
  rtcSetSharedGeometryBuffer(geom, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, vertices.data(), 0,
                             sizeof(Vertex), vertices.size());
  auto idx = (unsigned *)rtcSetNewGeometryBuffer(geom, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, 12,
                                                 vertices.size() / 3);
  for (unsigned i = 0; i < vertices.size(); i++)
    idx[i] = vertices[i].material == 5 ? 0 : i;
  rtcCommitGeometry(geom);
  rtcAttachGeometry(scene, geom);
  rtcReleaseGeometry(geom);
  rtcCommitScene(scene);
  samples.resize(W * H);
  for (auto t : tiles)
    raster(t);
  vector<Pair> light(W * H), tmp(W * H), bounce(W * H);
  int n = argc > 2 ? atoi(argv[2]) : 32;
#pragma omp parallel for schedule(dynamic, 256)
  for (int k = 0; k < W * H; k++)
    light[k] = direct(k);
  fprintf(stderr, "%s direct done\n", argv[1]);
#pragma omp parallel for schedule(dynamic, 256)
  for (int k = 0; k < W * H; k++)
    tmp[k] = gather(k, light, n, 0);
  smoothLight(tmp, bounce, 2);
#pragma omp parallel for schedule(dynamic, 256)
  for (int k = 0; k < W * H; k++)
    tmp[k] = gather(k, bounce, n / 2, 1);
  for (int k = 0; k < W * H; k++)
    light[k] = light[k] + bounce[k];
  smoothLight(tmp, bounce, 3);
  for (int k = 0; k < W * H; k++)
    light[k] = light[k] + bounce[k];
  save(name, light);
  rtcReleaseScene(scene);
  rtcReleaseDevice(device);
}
