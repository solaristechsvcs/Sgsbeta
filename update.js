'use strict';
const fs=require('node:fs'), path=require('node:path'), {execFileSync}=require('node:child_process');
const root=__dirname, repo='https://github.com/solaristechsvcs/Sgsbeta.git';
const base=path.join(root,'.sgs-releases'), active=path.join(base,'active');
const run=(cmd,args,cwd)=>execFileSync(cmd,args,{cwd,stdio:'inherit',timeout:600000});
const log=m=>console.log('[SGS updater] '+m);
function main(){
  const config=require(path.join(root,'config.js'));
  if(config.updater?.enabled===false){log('Disabled');return;}
  fs.mkdirSync(base,{recursive:true});
  const remote=execFileSync('git',['ls-remote',repo,'refs/heads/main'],{encoding:'utf8',timeout:30000}).trim().split(/\s+/)[0];
  if(!/^[a-f0-9]{40}$/.test(remote))throw Error('Invalid remote revision');
  const target=path.join(base,remote);
  if(!fs.existsSync(path.join(target,'.ready'))){
    const stage=fs.mkdtempSync(path.join(base,'stage-'));
    try{
      log('Preparing '+remote);
      run('git',['init','-q'],stage);
      run('git',['fetch','--depth=1',repo,remote],stage);
      run('git',['checkout','--detach','FETCH_HEAD'],stage);
      if(execFileSync('git',['rev-parse','HEAD'],{cwd:stage,encoding:'utf8'}).trim()!==remote)throw Error('Revision mismatch');
      if(fs.existsSync(path.join(stage,'config.js')))throw Error('Release contains config.js');
      fs.symlinkSync(path.join(root,'config.js'),path.join(stage,'config.js'));
      run('npm',['install','--omit=dev'],stage);
      for(const name of ['server.js','setup.js','upload.js','update.js'])if(fs.existsSync(path.join(stage,name)))run(process.execPath,['--check',name],stage);
      fs.writeFileSync(path.join(stage,'.ready'),remote);
      fs.renameSync(stage,target);
    }finally{fs.rmSync(stage,{recursive:true,force:true});}
  }
  const next=path.join(base,'active-next-'+process.pid);
  fs.symlinkSync(target,next);
  fs.renameSync(next,active);
  log('Ready '+remote);
  // Keep the active release and one previous prepared release.
  const others=fs.readdirSync(base).filter(n=>/^[a-f0-9]{40}$/.test(n)&&n!==remote).sort((a,b)=>fs.statSync(path.join(base,b)).mtimeMs-fs.statSync(path.join(base,a)).mtimeMs);
  for(const n of others.slice(1))fs.rmSync(path.join(base,n),{recursive:true,force:true});
}
try{main()}catch(e){log('Update failed: '+e.message);process.exitCode=1;}
