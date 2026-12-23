// Same origin, pinned model. One active frame at a time. No external resolver defaults.
export async function detector(){
 const dir=new URL('../vendor/hands/',import.meta.url).href;
 const {FilesetResolver,HandLandmarker}=await import(dir+'vision_bundle.mjs');
 const files=await FilesetResolver.forVisionTasks(dir+'wasm');
 return HandLandmarker.createFromOptions(files,{
   runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.57,minHandPresenceConfidence:.57,
   minTrackingConfidence:.55,baseOptions:{modelAssetPath:dir+'hand_landmarker.task',delegate:'CPU'}
 });
}
