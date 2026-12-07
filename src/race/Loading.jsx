import React from 'react';
import {useProgress} from '@react-three/drei';
export function LoadingStatus({label,ready,error,contextLost,onRetry}){
 const {progress,active,errors}=useProgress();if(ready&&!error&&!contextLost)return null;
 const failed=error||errors.length>0;
 return <div className="stability-loading" role="status" data-testid="loading-status"><small>{contextLost?'WEBGL':failed?'ERROR':'LOADING'}</small><b>{contextLost?'Graphics context lost':failed?'Asset / simulation failed':label}</b>{contextLost?<span>The race is paused. Restore graphics or reload the page.</span>:failed?<span>{String(error||errors[0]).slice(0,180)}</span>:<><progress max="100" value={active?Math.round(progress):100}/><span>{active?Math.round(progress)+'%':'Preparing scene…'}</span></>}{(contextLost||failed)&&<button onClick={onRetry}>Reload / retry</button>}</div>
}
