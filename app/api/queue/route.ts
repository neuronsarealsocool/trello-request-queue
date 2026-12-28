import {env} from "cloudflare:workers"
const board="https://api.trello.com/1/boards/6b2481e209ce60c0313583c9"
const hiddenIds=new Set(["6b29fc05306a25344a09b5f0","6b30e1ff8286aa851991543b"])
const hiddenNames=new Set(["build","designer site studio"])
async function readBoard(){
 const res=await fetch(board+"?fields=name,shortUrl&lists=open&list_fields=name&cards=open&card_fields=name,idList,shortUrl,pos",{signal:AbortSignal.timeout(4200)})
 if(!res.ok)return null
 return await res.json() as any
}
export async function GET(){
 const [live,rows]=await Promise.all([readBoard().catch(()=>null),env.DB!.prepare("SELECT title,card,created FROM requests ORDER BY id DESC LIMIT 200").all()])
 const local=rows.results.filter(r=>!r.card)
 const queueId=(env as any).TRELLO_LIST_ID||"6b2481e209ce60c0313583e2"
 const lists=live?.lists.filter((l:any)=>!hiddenIds.has(l.id) && !hiddenNames.has(l.name.trim().toLowerCase())).map((l:any)=>{
  const cards=live.cards.filter((c:any)=>c.idList===l.id).sort((a:any,b:any)=>a.pos-b.pos)
  const items=[]
  let i=0
  for(const c of cards){
   // Preserve Trello's manual ordering while placing unsynced requests by creation time.
   if(l.id===queueId){
    const created=parseInt(c.id.slice(0,8),16)*1000
    while(i<local.length && Number(local[i].created)>=created) items.push({title:local[i++].title})
   }
   items.push({title:c.name,url:c.shortUrl})
  }
  if(l.id===queueId) items.push(...local.slice(i).map(r=>({title:r.title})))
  return {id:l.id,name:l.name,items}
 })||[]
 if(!lists.some((l:any)=>l.id===queueId)&&(local.length||!lists.length))
  lists.unshift({name:live?"Site queue":"Queue",items:local.map(r=>({title:r.title}))})
 return Response.json({lists,url:live?.shortUrl,name:live?.name},{headers:{"Cache-Control":"no-store"}})
}
export async function POST(req:Request){
 if(!req.headers.get("content-type")?.startsWith("application/json")||Number(req.headers.get("content-length"))>2000)return new Response(null,{status:400})
 const body=await req.json().catch(()=>null) as any
 const title=typeof body?.title==="string"?body.title.trim().replace(/\s+/g," "):""
 if(!title||title.length>160)return new Response(null,{status:400})
 const now=Date.now()
 const row=await env.DB!.prepare("INSERT INTO requests(title,created) SELECT ?,? WHERE NOT EXISTS(SELECT 1 FROM requests WHERE title=? AND created>?) AND (SELECT COUNT(*) FROM requests WHERE created>?)<20 RETURNING id").bind(title,now,title,now-60000,now-60000).first()
 if(!row)return new Response(null,{status:429})
 const {TRELLO_KEY:key,TRELLO_TOKEN:token,TRELLO_LIST_ID:idList="6b2481e209ce60c0313583e2"}=env as any
 if(key&&token&&idList)try{
 const live=await readBoard()
 if(live?.lists.some((l:any)=>l.id===idList)){
 const result=await fetch("https://api.trello.com/1/cards",{method:"POST",body:new URLSearchParams({key,token,idList,name:title,pos:"top"}),signal:AbortSignal.timeout(5000)})
 if(result.ok){
 const card=await result.json() as any
 await env.DB!.prepare("UPDATE requests SET card=? WHERE id=?").bind(card.id,row.id).run()
 return Response.json({trello:true})
 }
 }
 }catch{}
 return Response.json({trello:false})
}
