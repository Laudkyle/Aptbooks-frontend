import React,{useMemo,useState} from 'react';
import { Select } from '../ui/Select.jsx';
import { Modal } from '../ui/Modal.jsx';
const CREATE='__aptbooks_create__';
function selectedEvent(value,name){return {target:{value:String(value),name:name||undefined}};}
export function CreatableSelect({options=[],allowCreate=false,createLabel='Create new…',createTitle='Create',renderCreate,onChange,name,value,...props}){
 const[open,setOpen]=useState(false);const[created,setCreated]=useState(null);
 const visible=useMemo(()=>created&&!options.some(o=>String(o.value)===String(created.value))?[...options,created]:options,[options,created]);
 const merged=allowCreate?[...visible,{value:CREATE,label:`＋ ${createLabel}`}]:visible;
 const complete=(record,option)=>{const next=option||{value:record.id,label:record.name||record.code||'New record'};setCreated(next);setOpen(false);onChange?.(selectedEvent(next.value,name));};
 return <><Select {...props} name={name} value={value} options={merged} onChange={(e)=>{if(e.target.value===CREATE){setOpen(true);return;}onChange?.(e);}}/>{allowCreate&&renderCreate?<Modal open={open} title={createTitle} onClose={()=>setOpen(false)}>{renderCreate({complete,close:()=>setOpen(false)})}</Modal>:null}</>;
}
