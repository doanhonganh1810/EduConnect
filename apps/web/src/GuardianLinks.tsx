import { useEffect,useState } from 'react';
import type { FormEvent,ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { api,fmtDate } from './api';
import './guardian.css';

function Panel({children}:{children:ReactNode}){return <section className="panel table-panel guardian-panel">{children}</section>}
function Heading({title,subtitle}:{title:string;subtitle:string}){return <div className="panel-head"><div><h3>{title}</h3><p>{subtitle}</p></div></div>}
function Avatar({name}:{name:string}){const initials=name.trim().split(/\s+/).slice(-2).map(x=>x[0]).join('').toUpperCase();return <span className="avatar av-lilac" style={{width:34,height:34,fontSize:11}}>{initials}</span>}
export function GuardianLinks({notify,refresh}:{notify:(m:string)=>void;refresh:number}){
 const [users,setUsers]=useState<any[]>([]),[students,setStudents]=useState<any[]>([]),[items,setItems]=useState<any[]>([]);
 const [draft,setDraft]=useState({parent_id:'',student_id:'',relationship:'Mẹ',can_view_grades:true,can_view_attendance:true});
 const load=()=>api<any>('/admin/guardians').then(r=>setItems(r.items)).catch(e=>notify(e.message));
 useEffect(()=>{api<any>('/admin/users').then(r=>setUsers(r.items.filter((u:any)=>u.role==='parent'&&u.parent_id))).catch(()=>{});api<any>('/students?limit=100').then(r=>setStudents(r.items)).catch(()=>{});load()},[refresh]);
 const save=async(e:FormEvent)=>{e.preventDefault();try{await api('/admin/guardians',{method:'POST',body:JSON.stringify({...draft,parent_id:Number(draft.parent_id),student_id:Number(draft.student_id)})});notify('Đã lưu mối liên kết và quyền xem.');load()}catch(e){notify((e as Error).message)}};
 const unlink=async(i:any)=>{if(!confirm(`Gỡ liên kết ${i.parent_name} – ${i.student_name}?`))return;try{await api(`/admin/guardians/${i.parent_id}/${i.student_id}`,{method:'DELETE'});notify('Đã gỡ mối liên kết.');load()}catch(e){notify((e as Error).message)}};
 return <Panel><Heading title="Người giám hộ & quyền truy cập" subtitle="Một học sinh có thể có nhiều người giám hộ; từng quyền xem được quản lý riêng."/><form className="guardian-form" onSubmit={save}>
  <label>Phụ huynh<select required value={draft.parent_id} onChange={e=>setDraft({...draft,parent_id:e.target.value})}><option value="">Chọn tài khoản phụ huynh</option>{users.map(u=><option key={u.parent_id} value={u.parent_id}>{u.full_name} · {u.email}</option>)}</select></label>
  <label>Học sinh<select required value={draft.student_id} onChange={e=>setDraft({...draft,student_id:e.target.value})}><option value="">Chọn học sinh</option>{students.map(s=><option key={s.id} value={s.id}>{s.full_name} · {s.class_name}</option>)}</select></label>
  <label>Mối quan hệ<select value={draft.relationship} onChange={e=>setDraft({...draft,relationship:e.target.value})}><option>Mẹ</option><option>Bố</option><option>Người giám hộ</option><option>Ông/bà</option></select></label>
  <label className="permission-check"><input type="checkbox" checked={draft.can_view_grades} onChange={e=>setDraft({...draft,can_view_grades:e.target.checked})}/> Xem điểm</label>
  <label className="permission-check"><input type="checkbox" checked={draft.can_view_attendance} onChange={e=>setDraft({...draft,can_view_attendance:e.target.checked})}/> Xem chuyên cần</label><button className="button primary compact"><Plus size={14}/> Liên kết</button>
 </form><div className="table-scroll"><table><thead><tr><th>NGƯỜI GIÁM HỘ</th><th>HỌC SINH</th><th>QUAN HỆ</th><th>QUYỀN XEM</th><th/></tr></thead><tbody>{items.length?items.map((i:any)=><tr key={`${i.parent_id}-${i.student_id}`}><td><div className="student-cell"><Avatar name={i.parent_name}/><b>{i.parent_name}</b></div></td><td>{i.student_name}</td><td>{i.relationship}</td><td><span className="permission-label">{i.can_view_grades?'Điểm':''}{i.can_view_attendance&&i.can_view_grades?' · ':''}{i.can_view_attendance?'Chuyên cần':''}</span></td><td><button className="button tiny reject" onClick={()=>unlink(i)}>Gỡ liên kết</button></td></tr>):<tr><td colSpan={5}><div className="empty-state"><b>Chưa có liên kết người giám hộ</b></div></td></tr>}</tbody></table></div></Panel>
}
