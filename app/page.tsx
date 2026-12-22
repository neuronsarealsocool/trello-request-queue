"use client"
import {useEffect,useState} from "react"
export default function Page(){
 const [board,set]=useState<any>(),[msg,status]=useState(""),[busy,lock]=useState(false),[failed,error]=useState(false)
 async function refresh(){try{const r=await fetch("/api/queue");if(!r.ok)throw Error();set(await r.json());error(false)}catch{error(true)}}
 useEffect(()=>{refresh();const t=setInterval(refresh,30000);return()=>clearInterval(t)},[])
 return <main><header><h1><i aria-hidden="true"/>Request queue</h1></header>

 <form onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;const title=String(new FormData(f).get("title")).trim();if(!title)return status("Enter a request first.");lock(true);status("");try{
 const r=await fetch("/api/queue",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title})})
 if(r.status===429)return status("Duplicate or too many requests. Please wait a minute.")
 if(!r.ok)throw Error()
 status((await r.json() as any).trello?"Added to the queue in Trello.":"Saved to the site queue. Trello sync is unavailable.");f.reset();await refresh()
 }catch{status("Could not confirm submission. Check the queue before retrying.")}finally{lock(false)}}}>
 <label htmlFor="title">What would you like to add?</label>
 <div className="row"><input id="title" name="title" required maxLength={160} readOnly={busy} placeholder="Describe a request or report a bug"/><button disabled={busy}>{busy?"Saving…":"Add to queue"}</button></div>
 <footer>Requests are public. Leave out personal or sensitive information.</footer><strong role="status">{msg}</strong></form>
 <section aria-label="My Trello board">
 {failed?<p>Unable to refresh. <button onClick={refresh}>Retry</button></p>:!board?<p>Loading board…</p>:!board.url?<p>Trello is unavailable. Showing site requests.</p>:null}
 <div className="grid">{board?.lists.map((l:any,j:number)=><article key={j}><h2>{l.name}<small>{l.items.length}</small></h2>
 {l.items.map((c:any,k:number)=>c.url?<a key={k} href={c.url} target="_blank" rel="noopener">{c.title}</a>:<div className="item" key={k}>{c.title}<small>Site request</small></div>)}
 {!l.items.length&&<div className="empty">{l.id==="6b2481e209ce60c0313583e2"?"No requests yet":"No cards yet"}</div>}</article>)}</div></section></main>
}

