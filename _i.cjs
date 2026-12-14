const {NodeIO}=require('@gltf-transform/core');
(async()=>{const io=new NodeIO();
for(const f of ['public/brand/product-pouch-3d-v55.glb','public/GUMO_Daily_Veggie_Gummies_3D_Model_v6/product-pouch-3d-v6.glb']){
const d=await io.read(f);console.log(f);
d.getRoot().listMaterials().forEach(m=>{const t=m.getBaseColorTexture();console.log(m.getName(),m.getBaseColorFactor(),m.getRoughnessFactor(),t&&t.getSize(),t&&t.getImage().length)});}
})();
