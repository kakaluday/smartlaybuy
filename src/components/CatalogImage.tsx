"use client";

import {useState} from "react";

export function CatalogImage({src,alt,className="",eager=false}:{src:string;alt:string;className?:string;eager?:boolean}){
  const[loaded,setLoaded]=useState(false);
  const[failed,setFailed]=useState(!src);
  if(failed)return <div className={`catalog-image-fallback ${className}`} role="img" aria-label={`${alt} image unavailable`}><b>SLB</b><span>Photo coming soon</span></div>;
  return <span className={`catalog-image-shell ${loaded?"is-loaded":""} ${className}`}>
    <span className="catalog-image-loader">SLB</span>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt={alt} loading={eager?"eager":"lazy"} fetchPriority={eager?"high":"auto"} decoding="async" onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/>
  </span>;
}
