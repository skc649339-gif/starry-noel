// Classic worker because this release's WASM glue calls importScripts.
let model;
self.onmessage=async function({data}){
 const {image,time}=data;
 try{
   if(!image){
     const {detector}=await import('./detector.js');
     model=await detector();self.postMessage({ready:true});
   }else{
     const result=model.detectForVideo(image,time);
     self.postMessage({points:result.landmarks[0]||null,time});
   }
 }catch(e){self.postMessage({failed:true})}
 finally{image?.close()}
};
