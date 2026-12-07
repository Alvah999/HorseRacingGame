import {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
export const RIDER_URL=import.meta.env.BASE_URL+'assets/rider.glb';
// Share one transcoder per WebGL renderer; all decoder files are bundled locally.
const transcoders=new WeakMap();
export function useRiderGLTF(){
 const gl=useThree(s=>s.gl);
 const ktx=useMemo(()=>{let value=transcoders.get(gl);if(!value){value=new KTX2Loader().setTranscoderPath(import.meta.env.BASE_URL+'basis/').detectSupport(gl);transcoders.set(gl,value)}return value},[gl]);
 return useGLTF(RIDER_URL,true,true,loader=>loader.setKTX2Loader(ktx));
}
