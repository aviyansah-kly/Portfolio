import { Document, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { prune, meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
function read(n, ctor) { return new ctor(Uint8Array.from(readFileSync('.work/'+n)).buffer) }
let p=read('vertex',Float32Array), c=read('color',Uint8Array), i=read('index',Uint32Array)
let target=Number(process.argv[2]||58000)*3
const original=i
if (i.length>target){
 const [r,err]=MeshoptSimplifier.simplify(i,p,3,target,0.0015)
 i=r; console.log('geometric error',err,'faces',r.length/3)
}
const g=new THREE.BufferGeometry()
g.setAttribute('position',new THREE.BufferAttribute(p,3))
g.setIndex(new THREE.BufferAttribute(original,1))
g.computeVertexNormals()
let d=new Document(),b=d.createBuffer()
let prim=d.createPrimitive()
for(const [semantic,data,kind] of [['POSITION',p,'VEC3'],['NORMAL',g.attributes.normal.array,'VEC3'],['COLOR_0',c,'VEC4'],['index',i,'SCALAR']]){
 let att=d.createAccessor().setBuffer(b).setType(kind).setArray(data).setNormalized(semantic==='COLOR_0')
 if(semantic==='index')prim.setIndices(att);else prim.setAttribute(semantic,att)
}
const model=d.createMesh('Atlas').addPrimitive(prim)
d.createScene().addChild(d.createNode('Anatomy').setMesh(model))
d.getRoot().getAsset().copyright='Ruang Latih / MakeHuman core CC0'
await d.transform(prune(),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:14,quantizeNormal:10,quantizeColor:8}))
await new NodeIO().registerExtensions([EXTMeshoptCompression,KHRMeshQuantization]).registerDependencies({'meshopt.encoder':MeshoptEncoder}).write('public/atlas.glb',d)
