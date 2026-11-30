import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { ptBR } from 'date-fns/locale';
import { CalendarClock, CheckCircle2, Loader2, Send, Pencil, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Guard, PageHeader, Panel, PanelHeader, PlatformMark, EmptyState } from '@/components/app/common';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/store/app-store';
import { publicationError, scheduleError } from '@/lib/publication-rules';
import { fmtDateTime } from '@/lib/sim';
import type { Publication } from '@/lib/types';

export const Route = createFileRoute('/_authenticated/publicacoes')({
 head: () => ({meta: [
 {title:'Publicação e agenda — Venda Inteligente com IA'},
 {name:'description',content:'Publique conteúdos aprovados, agende posts e gerencie seu calendário.'},
 {property:'og:title',content:'Publicação e agenda — Venda Inteligente com IA'},
 {property:'og:description',content:'Agendamento e publicação de campanhas aprovadas.'},
 {property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component: () => <Guard permission="publish.view"><PublicationsPage /></Guard>,
});
function localDate(d: Date) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,16); }
function PublicationsPage(){
 const s=useAppStore();
 const [contentId,setContentId]=useState(''); const [accountId,setAccountId]=useState('');
 const [when,setWhen]=useState(localDate(new Date(Date.now()+86400000)));
 const [selectedDay,setSelectedDay]=useState<Date|undefined>(new Date());
 const [busy,setBusy]=useState(false); const [error,setError]=useState<string|null>(null);
 const [editing,setEditing]=useState<Publication|null>(null); const [newWhen,setNewWhen]=useState('');
 const [success,setSuccess]=useState<string|null>(null);
 const approved=s.contents.filter(c=>c.status==='approved');
 const accounts=s.accounts.filter(a=>['instagram','youtube','tiktok'].includes(a.platform));
 const scheduled=s.publications.filter(p=>p.status==='scheduled');
 async function execute(schedule: boolean){
  const c=s.contents.find(x=>x.id===contentId), a=s.accounts.find(x=>x.id===accountId);
  const err=publicationError(c,a,s.role,s.currentUser?.id) || (schedule?scheduleError(when):null);
  setError(err); if(err)return;
  setBusy(true);
  if(schedule){s.schedule(contentId,accountId,new Date(when).toISOString());toast.success('Publicação agendada');}
  else {await s.publishNow(contentId,accountId);setSuccess(a?.accountName??'');toast.success('Publicado com Sucesso');}
  setBusy(false);
 }
 return <div>
 <PageHeader eyebrow="Módulo 07 · Distribuição" title="Publicação & agenda" description="Conteúdo aprovado, destino escolhido. Sua próxima publicação está pronta." />
 <div className="grid gap-5 xl:grid-cols-[350px_minmax(0,1fr)]">
 <Panel className="h-fit"><PanelHeader title="Preparar publicação" icon={<Send className="size-4"/>}/><div className="space-y-4 p-5">
 <div><Label>Conteúdo aprovado</Label><Select value={contentId} onValueChange={setContentId}><SelectTrigger className="mt-2 w-full"><SelectValue placeholder="Selecionar conteúdo"/></SelectTrigger><SelectContent>{approved.map(c=><SelectItem key={c.id} value={c.id}>{c.params.title}</SelectItem>)}</SelectContent></Select>{!approved.length&&<p className="mt-2 text-xs text-muted-foreground">Nenhum conteúdo aprovado ainda.</p>}</div>
 <div><Label>Conta de destino</Label><Select value={accountId} onValueChange={setAccountId}><SelectTrigger className="mt-2 w-full"><SelectValue placeholder="Selecionar conta"/></SelectTrigger><SelectContent>{accounts.map(a=><SelectItem key={a.id} value={a.id} disabled={a.status!=='connected'}>{a.accountName} {a.status!=='connected'?'· desconectada':''}</SelectItem>)}</SelectContent></Select></div>
 <Button variant="glow" className="h-11 w-full" disabled={busy||!s.can('publish.execute')} onClick={()=>execute(false)}>{busy?<Loader2 className="animate-spin"/>:<Send/>} Publicar agora</Button>
 <div className="border-t pt-4"><Label htmlFor="schedule">Data e hora do agendamento</Label><Input id="schedule" type="datetime-local" className="mt-2" value={when} onChange={e=>setWhen(e.target.value)}/></div>
 <Button variant="outline" className="w-full" disabled={busy||!s.can('publish.execute')} onClick={()=>execute(true)}><CalendarClock/> Agendar publicação</Button>
 {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </div></Panel>
 <div className="space-y-5"><Panel><PanelHeader title="Calendário de publicações" description={`${scheduled.length} agendamentos pendentes`}/><div className="grid gap-4 p-5 md:grid-cols-[auto_1fr]">
 <Calendar mode="single" locale={ptBR} selected={selectedDay} onSelect={setSelectedDay} modifiers={{scheduled: scheduled.flatMap(p=>p.scheduledFor?[new Date(p.scheduledFor)]:[])}} modifiersClassNames={{scheduled:'bg-primary-soft font-bold text-primary'}}/>
 <div><h3 className="mb-3 text-sm font-semibold">{selectedDay?.toLocaleDateString('pt-BR',{day:'numeric',month:'long'})}</h3>{scheduled.filter(p=>p.scheduledFor&&new Date(p.scheduledFor).toDateString()===selectedDay?.toDateString()).map(p=><PostRow key={p.id} publication={p} onEdit={()=>{setEditing(p);setNewWhen(p.scheduledFor?localDate(new Date(p.scheduledFor)):'');}}/>)}{!scheduled.some(p=>p.scheduledFor&&new Date(p.scheduledFor).toDateString()===selectedDay?.toDateString())&&<p className="text-sm text-muted-foreground">Nenhuma publicação para este dia.</p>}</div>
 </div></Panel>
 <Panel><PanelHeader title="Todas as publicações" description="Agendadas, publicadas e canceladas"/><div className="divide-y">{s.publications.map(p=><PostRow key={p.id} publication={p} onEdit={()=>{setEditing(p);setNewWhen(p.scheduledFor?localDate(new Date(p.scheduledFor)):'');}}/>)}</div>{!s.publications.length&&<EmptyState icon={<CalendarClock/>} title="Nenhuma publicação"/>}</Panel></div>
 </div>
 <Dialog open={!!editing} onOpenChange={o=>{if(!o){setEditing(null);setError(null);}}}><DialogContent><DialogHeader><DialogTitle>Remarcar publicação</DialogTitle></DialogHeader><Input aria-label="Nova data e hora" type="datetime-local" value={newWhen} onChange={e=>setNewWhen(e.target.value)}/>{error&&<p role="alert" className="text-destructive">{error}</p>}<DialogFooter><Button variant="outline" onClick={()=>setEditing(null)}>Cancelar</Button><Button onClick={()=>{const e=scheduleError(newWhen);setError(e);if(e||!editing)return;s.updatePublication(editing.id,{scheduledFor:new Date(newWhen).toISOString()});setEditing(null);toast.success('Agendamento atualizado');}}>Salvar alteração</Button></DialogFooter></DialogContent></Dialog>
 <Dialog open={success!==null} onOpenChange={()=>setSuccess(null)}><DialogContent><DialogHeader><CheckCircle2 className="size-10 text-success"/><DialogTitle>Publicado com Sucesso</DialogTitle></DialogHeader><p className="text-muted-foreground">Seu conteúdo foi publicado em {success} na simulação.</p><DialogFooter><Button onClick={()=>setSuccess(null)}>Concluir</Button></DialogFooter></DialogContent></Dialog>
 </div>;
}
function PostRow({publication:p,onEdit}:{publication:Publication;onEdit:()=>void}){
 const s=useAppStore();const c=s.contents.find(c=>c.id===p.contentId),a=s.accounts.find(a=>a.id===p.accountId);
 const labels={scheduled:'Agendado',published:'Publicado',failed:'Falhou',cancelled:'Cancelado'};
 return <div className="flex flex-wrap items-center gap-3 p-4">{a&&<PlatformMark platform={a.platform}/>}<div className="min-w-0 flex-1"><div className="text-sm font-medium">{c?.params.title}</div><div className="text-xs text-muted-foreground">{a?.accountName} · {(p.scheduledFor||p.publishedAt)?fmtDateTime(p.scheduledFor??p.publishedAt??''):''}</div></div><Badge variant={p.status==='published'?'success':p.status==='scheduled'?'warning':'muted'}>{labels[p.status]}</Badge>{p.status==='scheduled'&&s.can('publish.execute')&&<div className="flex gap-1"><Button variant="ghost" size="icon" aria-label="Remarcar" onClick={onEdit}><Pencil/></Button><Button variant="ghost" size="icon" aria-label="Cancelar agendamento" onClick={()=>{s.updatePublication(p.id,{status:'cancelled'});toast('Agendamento cancelado');}}><X/></Button></div>}</div>;
}
