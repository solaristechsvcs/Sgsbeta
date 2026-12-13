const events={
 project_created:['New project created',0x57f287],
 build_replaced:['Project build updated',0x5865f2],
 feedback_submitted:['New project feedback',0xfee75c],
 build_reset:['Project reset',0xe67e22],
 build_deleted:['Project build removed',0xe67e22],
 account_deleted:['Account offboarded',0xed4245],
 project_deleted:['Project permanently deleted',0xed4245],
 archive_deleted_early:['Archived project permanently removed early',0xed4245],
 archive_purged:['Retention expired — archive deleted',0xed4245]
};
module.exports=function({q,config}){
 let running=false;
 async function run(){
  if(running)return;running=true;
  try{
   const cfg=await q('SELECT webhook_url,last_id FROM discord_settings WHERE id=1');
   if(!cfg[0]?.webhook_url)return;
   const url=new URL(cfg[0].webhook_url);
   if(url.origin!=='https://discord.com'||!/^\/api\/webhooks\/\d+\/[\w-]+$/.test(url.pathname)||url.search||url.hash||url.username||url.password)return;
   const rows=await q('SELECT l.*,u.username,p.name AS project_name FROM audit_logs l LEFT JOIN users u ON u.id=l.actor_id LEFT JOIN projects p ON p.id=l.target_id WHERE l.id>? ORDER BY l.id LIMIT 100',[cfg[0].last_id]);
   for(const row of rows){
    const event=events[row.action];
    if(event){
     const d=typeof row.details==='string'?JSON.parse(row.details):row.details||{};
     const fields=[];
     const add=(name,value)=>{if(value!==undefined&&value!==null&&String(value)!=='')fields.push({name,value:String(value).slice(0,1024),inline:true})};
     add('Project',row.project_name||d.name||(row.action!=='account_deleted'?row.target_id:null));
     add('Performed by',row.username||'System');
     if(row.action==='account_deleted'){add('Former account',d.username);add('Projects archived',d.projects);add('Retention','30 calendar days');}
     if(row.action==='project_deleted'){add('Retention','Not applicable');add('Status','Permanently removed from the portal');add('File cleanup','Automatic cleanup; failed file removals are retried.');}
     if(row.action==='archive_deleted_early'){add('Retention','Ended early by administrator');add('File cleanup','Automatic cleanup; failed file removals are retried.');}
     add('Version',d.version);add('Previous version',d.previous);
     if(row.action==='build_deleted'||row.action==='build_reset')add('Note','Portal state updated; disk cleanup may require administrator attention.');
     const res=await fetch(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({allowed_mentions:{parse:[]},embeds:[{title:event[0],color:event[1],fields,timestamp:new Date(row.created_at).toISOString(),footer:{text:'SGS Dev Portal • Event '+row.id}}]}),signal:AbortSignal.timeout(10000)});
     if(!res.ok){console.error('Discord notification delivery failed: HTTP '+res.status);break;}
    }
    const result=await q('UPDATE discord_settings SET last_id=? WHERE id=1 AND webhook_url=? AND last_id<?',[row.id,cfg[0].webhook_url,row.id]);if(!result.affectedRows)break;
   }
  }catch(e){console.error('Discord notification worker failed:',e.code||e.name)}finally{running=false}
 }
 return run;
};
