import React, { useRef, useState } from 'react';
import { GripVertical, Maximize2, Minimize2, Settings2, Trash2 } from 'lucide-react';
import { MetricWidget } from './MetricWidget.jsx';
import { dashboardTypographyStyle } from '../../../shared/styles/typography.js';
import { DashboardChartContext } from '../../../shared/dashboard/chartStyles.js';

const ROW_HEIGHT=88;

export function DashboardGrid({widgets=[],filters={},editMode=false,onChange,onConfigure,typography=null,charts=null}) {
  const ref=useRef(null);const [dragIndex,setDragIndex]=useState(null);
  function move(index,x,y){if(!onChange)return;const next=widgets.map((w,i)=>i===index?{...w,position:{...(w.position||w.position_json||{}),x,y}}:w);onChange(next);}
  function drop(e){e.preventDefault();if(dragIndex===null||!ref.current)return;const rect=ref.current.getBoundingClientRect();const w=widgets[dragIndex];const pos=w.position||w.position_json||{};const width=Math.max(2,Number(pos.w)||4);const x=Math.max(0,Math.min(12-width,Math.floor(((e.clientX-rect.left)/rect.width)*12)));const y=Math.max(0,Math.floor((e.clientY-rect.top)/ROW_HEIGHT));move(dragIndex,x,y);setDragIndex(null);}
  function resize(index,dw,dh){const next=widgets.map((w,i)=>{if(i!==index)return w;const p={x:0,y:0,w:4,h:3,...(w.position||w.position_json||{})};const nw=Math.max(2,Math.min(12-p.x,p.w+dw));const nh=Math.max(2,Math.min(8,p.h+dh));return{...w,position:{...p,w:nw,h:nh}}});onChange?.(next);}
  function remove(index){onChange?.(widgets.filter((_,i)=>i!==index));}
  const maxRow=Math.max(6,...widgets.map((w)=>{const p=w.position||w.position_json||{};return(Number(p.y)||0)+(Number(p.h)||3)}));
  return <DashboardChartContext.Provider value={charts||{}}><div ref={ref} onDragOver={(e)=>editMode&&e.preventDefault()} onDrop={drop} className={`dash-typography relative grid grid-cols-12 gap-3 ${editMode?'rounded-2xl border border-dashed border-brand-primary/30 bg-slate-50/60 p-3':'p-0'}`} style={{...dashboardTypographyStyle(typography||{}),gridAutoRows:`${ROW_HEIGHT}px`,minHeight:`${maxRow*ROW_HEIGHT}px`}}>
    {widgets.map((w,index)=>{const p={x:(index*4)%12,y:Math.floor(index/3)*3,w:4,h:3,...(w.position||w.position_json||{})};return <div key={w.id||`${w.metricKey||w.metric_key}-${index}`} draggable={editMode} onDragStart={(e)=>{setDragIndex(index);e.dataTransfer.effectAllowed='move';}} className="relative min-h-0" style={{gridColumn:`${p.x+1} / span ${p.w}`,gridRow:`${p.y+1} / span ${p.h}`}}>
      {editMode?<div className="absolute left-2 right-2 top-2 z-10 flex items-center justify-between rounded-xl border border-slate-200 bg-white/95 px-2 py-1 shadow-sm backdrop-blur"><div className="flex min-w-0 items-center gap-1 text-xs font-medium text-slate-600"><GripVertical className="h-4 w-4 cursor-grab text-slate-400"/><span className="truncate">{w.title}</span></div><div className="flex items-center gap-0.5"><button type="button" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Configure" onClick={()=>onConfigure?.(index)}><Settings2 className="h-3.5 w-3.5"/></button><button type="button" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Wider" onClick={()=>resize(index,1,0)}><Maximize2 className="h-3.5 w-3.5"/></button><button type="button" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Smaller" onClick={()=>resize(index,-1,-1)}><Minimize2 className="h-3.5 w-3.5"/></button><button type="button" className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Remove" onClick={()=>remove(index)}><Trash2 className="h-3.5 w-3.5"/></button></div></div>:null}
      <MetricWidget widget={w} globalFilters={filters} interactive={!editMode} className={editMode?'pt-11':''}/>
    </div>})}
    {!widgets.length?<div className="col-span-12 flex min-h-72 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white text-center"><div><div className="text-sm font-semibold text-slate-700">Your canvas is empty</div><div className="mt-1 text-xs text-slate-500">Add a metric from the library to start designing.</div></div></div>:null}
  </div></DashboardChartContext.Provider>;
}
