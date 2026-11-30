import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { UserPlus,ShieldCheck,Check,X } from 'lucide-react';
import { toast } from 'sonner';
import { Guard,PageHeader,Panel,PanelHeader } from '@/components/app/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select,SelectTrigger,SelectContent,SelectItem,SelectValue } from '@/components/ui/select';
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogFooter } from '@/components/ui/dialog';
import { useAppStore } from '@/store/app-store';
import { ROLE_LABELS,ROLE_DESCRIPTIONS,ALL_PERMISSIONS,PERMISSION_LABELS,can } from '@/lib/rbac';
import type { Role } from '@/lib/types';
export const Route=createFileRoute('/_authenticated/usuarios')({
 head:()=>({meta:[{title:'Usuários e papéis — Venda Inteligente com IA'},{name:'description',content:'Gerencie usuários e permissões dos perfis Administrador, Operador, Revisor e Visualizador.'},{property:'og:title',content:'Usuários e papéis — Venda Inteligente com IA'},{property:'og:description',content:'Administração de acessos e permissões.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <Guard permission="users.manage"><UsersPage/></Guard>,
});
const roles=Object.keys(ROLE_LABELS) as Role[];
function UsersPage(){
 const s=useAppStore();const [open,setOpen]=useState(false);const [name,setName]=useState('');const [email,setEmail]=useState('');const [role,setRole]=useState<Role>('operator');const [error,setError]=useState('');
 function invite(){if(name.trim().length<2||!/^\S+@\S+\.\S+$/.test(email)){setError('Informe um nome e um e-mail válido.');return;}if(s.users.some(u=>u.email.toLowerCase()===email.trim().toLowerCase())){setError('Este e-mail já está cadastrado.');return;}s.inviteUser(name.trim(),email.trim(),role);setOpen(false);setName('');setEmail('');setError('');toast.success('Usuário adicionado à demonstração');}
 return <div><PageHeader eyebrow="Módulo 01 · Administração" title="Usuários & papéis" description="Controle quem opera, revisa e acompanha sua operação." actions={<Button variant="glow" onClick={()=>setOpen(true)}><UserPlus/>Adicionar usuário</Button>}/>
 <Panel className="overflow-hidden"><PanelHeader title="Equipe" description={`${s.users.length} usuários`}/><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b bg-surface text-left text-xs text-muted-foreground"><th className="p-4">Usuário</th><th className="p-4">E-mail</th><th className="p-4">Papel</th><th className="p-4">Ativo</th></tr></thead><tbody>{s.users.map(u=><tr key={u.id} className="border-b"><td className="p-4 font-medium">{u.name}</td><td className="p-4 text-muted-foreground">{u.email}</td><td className="p-4"><Select value={u.role} disabled={u.id===s.currentUser?.id} onValueChange={v=>{s.updateUser(u.id,{role:v as Role});toast.success('Papel atualizado');}}><SelectTrigger className="w-48"><SelectValue/></SelectTrigger><SelectContent>{roles.map(r=><SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}</SelectContent></Select></td><td className="p-4"><Switch aria-label={`Ativar ${u.name}`} checked={u.active} disabled={u.id===s.currentUser?.id} onCheckedChange={v=>s.updateUser(u.id,{active:v})}/></td></tr>)}</tbody></table></div></Panel>
 <Panel className="mt-5 overflow-hidden"><PanelHeader title="Matriz de permissões" icon={<ShieldCheck className="size-4"/>}/><div className="grid gap-4 border-b p-5 md:grid-cols-4">{roles.map(r=><div key={r}><h3 className="text-sm font-semibold">{ROLE_LABELS[r]}</h3><p className="mt-1 text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[r]}</p></div>)}</div><div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b"><th className="p-4 text-left">Ação</th>{roles.map(r=><th key={r} className="p-4">{ROLE_LABELS[r]}</th>)}</tr></thead><tbody>{ALL_PERMISSIONS.map(p=><tr key={p} className="border-b"><td className="px-4 py-2">{PERMISSION_LABELS[p]}</td>{roles.map(r=><td key={r} className="px-4 py-2">{can(r,p)?<Check className="mx-auto size-4 text-success"/>:<X className="mx-auto size-4 text-muted-foreground"/>}</td>)}</tr>)}</tbody></table></div></Panel>
 <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Adicionar usuário</DialogTitle></DialogHeader><div className="space-y-4"><div><Label htmlFor="new-name">Nome</Label><Input id="new-name" value={name} onChange={e=>setName(e.target.value)}/></div><div><Label htmlFor="new-email">E-mail</Label><Input id="new-email" type="email" value={email} onChange={e=>setEmail(e.target.value)}/></div><Select value={role} onValueChange={v=>setRole(v as Role)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{roles.map(r=><SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">Senha de demonstração: 123456</p>{error&&<p role="alert" className="text-destructive">{error}</p>}</div><DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancelar</Button><Button onClick={invite}>Adicionar</Button></DialogFooter></DialogContent></Dialog>
 </div>;
}
