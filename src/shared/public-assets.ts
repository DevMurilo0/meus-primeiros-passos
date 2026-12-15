export function publicAsset(path:string){
 return (document.documentElement.dataset.previewBase??"")+path;
}
