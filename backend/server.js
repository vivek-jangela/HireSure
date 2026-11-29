const express=require('express'),Database=require('better-sqlite3'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),multer=require('multer'),crypto=require('crypto'),path=require('path'),fs=require('fs');
const SECRET=process.env.JWT_SECRET||'change-me-in-production',PORT=process.env.PORT||3000,K=Number(process.env.K_ANON||3);
const DATA=process.env.DATA_DIR||__dirname; // set DATA_DIR to a persistent disk path in production
fs.mkdirSync(DATA,{recursive:true});
const UP=path.join(DATA,'uploads');fs.mkdirSync(UP,{recursive:true});
const db=new Database(path.join(DATA,'hiresure.db'));
if(process.env.NODE_ENV==='production'&&!process.env.JWT_SECRET)console.warn('WARNING: set JWT_SECRET in production');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,role TEXT,name TEXT,email TEXT UNIQUE,password TEXT,company TEXT,domain TEXT,verified INT DEFAULT 0,created_at TEXT);
CREATE TABLE IF NOT EXISTS offers(id INTEGER PRIMARY KEY,offer_id TEXT UNIQUE,candidate_id INT,candidate_email TEXT,company TEXT,role TEXT,ctc REAL,fixed REAL,variable REAL,status TEXT,verification TEXT,source TEXT,file_name TEXT,file_hash TEXT,file_key TEXT,risk INT,flags TEXT,issuer_id INT,expires_at TEXT,created_at TEXT);
CREATE TABLE IF NOT EXISTS consents(id INTEGER PRIMARY KEY,candidate_id INT,requester_id INT,fields TEXT,status TEXT,expires_at TEXT,created_at TEXT);
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY,reporter_id INT,offer_id TEXT,target_type TEXT,target_name TEXT,reason TEXT,evidence TEXT,status TEXT DEFAULT 'Open',decision_note TEXT,created_at TEXT);
CREATE TABLE IF NOT EXISTS blacklist(id INTEGER PRIMARY KEY,user_id INT,company TEXT,reason TEXT,report_id INT,active INT DEFAULT 1,created_at TEXT);
CREATE TABLE IF NOT EXISTS appeals(id INTEGER PRIMARY KEY,blacklist_id INT,user_id INT,text TEXT,status TEXT DEFAULT 'Pending',note TEXT,created_at TEXT);
CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY,user_id INT,text TEXT,read INT DEFAULT 0,created_at TEXT);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,offer_id TEXT,actor TEXT,action TEXT,detail TEXT,prev TEXT,hash TEXT,ts TEXT);
`);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),now=()=>new Date().toISOString();
const q=(s,...a)=>db.prepare(s).all(...a),one=(s,...a)=>db.prepare(s).get(...a),run=(s,...a)=>db.prepare(s).run(...a);

// ---- tamper-evident audit ledger (hash chain) ----
function audit(offerId,actor,action,detail=''){
  const last=one('SELECT hash FROM audit ORDER BY id DESC LIMIT 1'),prev=last?last.hash:'GENESIS',ts=now();
  offerId=String(offerId);actor=String(actor);detail=String(detail);
  run('INSERT INTO audit(offer_id,actor,action,detail,prev,hash,ts) VALUES(?,?,?,?,?,?,?)',offerId,actor,action,detail,prev,sha(prev+offerId+actor+action+detail+ts),ts);
}
const notify=(uid,text)=>uid&&run('INSERT INTO notifications(user_id,text,created_at) VALUES(?,?,?)',uid,text,now());
const notifyOrg=(company,text)=>q("SELECT id FROM users WHERE role IN('hr','company') AND verified=1 AND lower(company)=lower(?)",company).forEach(u=>notify(u.id,text));
const blocked=u=>!!one('SELECT 1 FROM blacklist WHERE active=1 AND (user_id=? OR (company IS NOT NULL AND lower(company)=lower(?)))',u.id,u.company||'');
const pub=u=>({id:u.id,role:u.role,name:u.name,email:u.email,company:u.company,verified:!!u.verified,blacklisted:blocked(u)});
const session=u=>({token:jwt.sign({id:u.id},SECRET,{expiresIn:'8h'}),user:pub(u)});

// ---- seed: admin + demo company + verified offers (so dashboard works in demo) ----
function addOffer(o){
  const offer_id='HS-'+new Date().getFullYear()+'-'+crypto.randomBytes(3).toString('hex').toUpperCase();
  const r=run(`INSERT INTO offers(offer_id,candidate_id,candidate_email,company,role,ctc,fixed,variable,status,verification,source,file_name,file_hash,file_key,risk,flags,issuer_id,expires_at,created_at) VALUES(${Array(19).fill('?')})`,
    offer_id,o.candidate_id||null,o.email,o.company,o.role,o.ctc,o.fixed||0,o.variable||0,'Offered',o.verification,o.source,o.file_name||null,o.hash||null,o.key||null,o.risk||0,JSON.stringify(o.flags||[]),o.issuer_id||null,o.expires||null,now());
  return {id:r.lastInsertRowid,offer_id};
}
if(!one('SELECT 1 FROM users')){
  run("INSERT INTO users(role,name,email,password,verified,created_at) VALUES('admin','Placement Admin','admin@hiresure.local',?,1,?)",bcrypt.hashSync('Admin@123',10),now());
  const cid=run("INSERT INTO users(role,name,email,password,company,domain,verified,created_at) VALUES('company','TechNova HR','hr@technova.com',?,'TechNova','technova.com',1,?)",bcrypt.hashSync('Demo@123',10),now()).lastInsertRowid;
  let n=0;
  [['Software Engineer',[600000,720000,850000,900000]],['Data Analyst',[500000,550000,640000]]].forEach(([role,list])=>list.forEach(ctc=>{
    const o=addOffer({email:`demo${++n}@mail.com`,company:'TechNova',role,ctc,fixed:ctc*.85,variable:ctc*.15,verification:'Verified',source:'issued',issuer_id:cid});
    audit(o.offer_id,'TechNova HR','ISSUED','seed');
  }));
}

// ---- rich demo data (idempotent) so every section has content ----
function mkUser(role,name,email,company,domain,verified){
  const ex=one('SELECT id FROM users WHERE email=?',email);if(ex)return ex.id;
  return run('INSERT INTO users(role,name,email,password,company,domain,verified,created_at) VALUES(?,?,?,?,?,?,?,?)',role,name,email,bcrypt.hashSync('Demo@123',10),company||null,domain||null,verified?1:0,now()).lastInsertRowid;
}
function seedDemo(){
  if(one("SELECT 1 FROM users WHERE email='hr@infyra.com'"))return;
  const infyra=mkUser('company','Infyra Talent Team','hr@infyra.com','Infyra Systems','infyra.com',1);
  const riya=mkUser('hr','Riya Sharma','riya@infyra.com','Infyra Systems',null,1);
  mkUser('company','Nexa Labs HR','hr@nexalabs.com','Nexa Labs','nexalabs.com',0);
  const quick=mkUser('hr','QuickJobs Recruiter','jobs@quickjobs.in','QuickJobs Pvt Ltd',null,0);
  const priya=mkUser('candidate','Priya Nair','priya@hiresure.local',null,null,1);
  const amit=mkUser('candidate','Amit Verma','amit@hiresure.local',null,null,1);
  const tech=(one("SELECT id FROM users WHERE email='hr@technova.com'")||{}).id;
  const issued=(issuer,company,email,role,ctc,status)=>{
    const c=one("SELECT id FROM users WHERE email=? AND role='candidate'",email),fx=Math.round(ctc*.85);
    const o=addOffer({candidate_id:c&&c.id,email,company,role,ctc,fixed:fx,variable:ctc-fx,verification:'Verified',source:'issued',issuer_id:issuer});
    if(status)run('UPDATE offers SET status=? WHERE id=?',status,o.id);audit(o.offer_id,company,'ISSUED','demo');return o;};
  issued(infyra,'Infyra Systems','priya@hiresure.local','Software Engineer',780000,'Accepted');
  [['d1',700000],['d2',820000],['d3',760000]].forEach(([n,c])=>issued(infyra,'Infyra Systems',n+'@mail.com','Software Engineer',c));
  [['d4',520000],['d5',560000],['d6',610000]].forEach(([n,c])=>issued(infyra,'Infyra Systems',n+'@mail.com','Data Analyst',c));
  if(tech)issued(tech,'TechNova','priya@hiresure.local','Product Engineer',900000);
  // candidate-submitted letters
  const up=(cid,email,company,role,ctc,verification,rk,flags)=>{const fx=Math.round(ctc*.85),o=addOffer({candidate_id:cid,email,company,role,ctc,fixed:fx,variable:ctc-fx,verification,source:'uploaded',risk:rk,flags});audit(o.offer_id,email,'UPLOADED','demo');return o};
  up(amit,'amit@hiresure.local','Infyra Systems','Frontend Developer',500000,'Pending Verification',0,[]);
  const bad=up(amit,'amit@hiresure.local','QuickJobs Pvt Ltd','Business Associate',1500000,'Rejected',90,['Company is blacklisted','Same letter file already used by a DIFFERENT candidate','CTC is over 3x the verified median for this role']);
  audit(bad.offer_id,'system','AUTO_REJECTED','demo');
  // consent: Riya (Infyra HR) has permission, Infyra company account is waiting
  run("INSERT INTO consents(candidate_id,requester_id,fields,status,expires_at,created_at) VALUES(?,?,?,?,?,?)",priya,riya,'["ctc","fixed","variable","status"]','granted',new Date(Date.now()+7*864e5).toISOString(),now());
  run("INSERT INTO consents(candidate_id,requester_id,fields,status,created_at) VALUES(?,?,'[]','pending',?)",priya,infyra,now());
  // fraud cases
  run("INSERT INTO reports(reporter_id,offer_id,target_type,target_name,reason,evidence,status,decision_note,created_at) VALUES(?,?,?,?,?,?,?,?,?)",priya,null,'company','QuickJobs Pvt Ltd','Asked for registration fee','Recruiter asked for Rs 5,000 refundable registration fee on WhatsApp and sent an offer from a Gmail address.','Blacklisted','Evidence reviewed: fee demand + fake domain confirmed by two reports.',now());
  const rid=one("SELECT id FROM reports WHERE target_name='QuickJobs Pvt Ltd'").id;
  const bl=run("INSERT INTO blacklist(user_id,company,reason,report_id,active,created_at) VALUES(NULL,?,?,?,1,?)",'QuickJobs Pvt Ltd','Collected fees from candidates; fake offer letters',rid,now()).lastInsertRowid;
  run("INSERT INTO appeals(blacklist_id,user_id,text,created_at) VALUES(?,?,?,?)",bl,quick,'We have stopped the fee practice and request a review of this decision with our updated process document.',now());
  run("INSERT INTO reports(reporter_id,offer_id,target_type,target_name,reason,evidence,status,created_at) VALUES(?,?,?,?,?,?,?,?)",amit,null,'company','FastHire Consultancy','Fake offer letter','Offer letter salary differs from what was promised on call; company has no website or registered address.','Open',now());
  run("INSERT INTO reports(reporter_id,offer_id,target_type,target_name,reason,evidence,status,created_at) VALUES(?,?,?,?,?,?,?,?)",riya,null,'candidate','ghost.candidate@mail.com','Edited offer letter','Candidate submitted a letter with edited CTC that does not match our records for this offer ID.','Investigating',now());
  notify(priya,'Infyra Systems requested to view your verified compensation');
}
seedDemo();

// ---- fraud risk engine (explainable rules) ----
function risk({company,role,ctc,fixed,variable,hash,email,exclude=0}){
  let score=0;const flags=[];
  if(hash){const d=q('SELECT candidate_email FROM offers WHERE file_hash=? AND id!=?',hash,exclude);
    if(d.length){const other=d.some(x=>x.candidate_email!==email);score+=other?60:40;flags.push(other?'Same letter file already used by a DIFFERENT candidate':'Duplicate: this exact file was already uploaded')}}
  if(one('SELECT 1 FROM offers WHERE candidate_email=? AND lower(company)=lower(?) AND lower(role)=lower(?) AND id!=?',email,company,role,exclude)){score+=30;flags.push('Duplicate offer for same company + role')}
  if(one('SELECT 1 FROM blacklist WHERE active=1 AND lower(company)=lower(?)',company)){score+=60;flags.push('Company is blacklisted')}
  if(!one("SELECT 1 FROM users WHERE verified=1 AND role IN('company','hr') AND lower(company)=lower(?)",company)){score+=25;flags.push('Company is not a verified organization on HireSure')}
  if(Math.abs((fixed||0)+(variable||0)-ctc)>1){score+=20;flags.push('Fixed + Variable does not equal CTC')}
  const peers=q("SELECT ctc FROM offers WHERE verification='Verified' AND lower(role)=lower(?)",role).map(x=>x.ctc).sort((a,b)=>a-b);
  if(peers.length>=3){const med=peers[Math.floor(peers.length/2)];if(ctc>3*med){score+=20;flags.push('CTC is over 3x the verified median for this role')}}
  return {score:Math.min(100,score),flags};
}

// ---- express setup ----
const DIST=path.join(__dirname,'..','frontend','dist'); // React build output (frontend/dist)
const app=express();app.set('trust proxy',1); // behind Render/Heroku proxy: correct client IP for login rate-limit
app.get('/healthz',(req,res)=>res.json({ok:true}));
app.use(express.json({limit:'1mb'}));app.use(express.static(DIST)); // React build (npm run build)
app.use((req,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'});next()});
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024}});
const h=fn=>(req,res)=>{try{fn(req,res)}catch(e){res.status(400).json({error:e.message})}};
const auth=(...roles)=>(req,res,next)=>{
  try{const t=(req.headers.authorization||'').replace('Bearer ','');const {id}=jwt.verify(t,SECRET);const u=one('SELECT * FROM users WHERE id=?',id);if(!u)throw 0;
    if(roles.length&&!roles.includes(u.role))return res.status(403).json({error:'Not allowed for your role'});req.user=u;next();}
  catch(e){res.status(401).json({error:'Please log in'})}};
const orgOK=(req,res,next)=>{const u=req.user;
  if(!u.verified)return res.status(403).json({error:'Your organization is awaiting admin verification'});
  if(blocked(u))return res.status(403).json({error:'Account is blacklisted. Submit an appeal.'});next()};
const notBlocked=(req,res,next)=>blocked(req.user)?res.status(403).json({error:'Account is blacklisted. Submit an appeal.'}):next();
const sameOrg=(u,o)=>u.role==='admin'||(['hr','company'].includes(u.role)&&u.verified&&(u.company||'').toLowerCase()===o.company.toLowerCase());
const canSee=(u,o)=>sameOrg(u,o)||(u.role==='candidate'&&(o.candidate_id===u.id||o.candidate_email===u.email));
function saveFile(f){
  if(!f)return {};const ext=path.extname(f.originalname).toLowerCase();
  if(!['.pdf','.png','.jpg','.jpeg','.txt'].includes(ext))throw new Error('Only PDF, PNG, JPG or TXT files are allowed');
  const hash=crypto.createHash('sha256').update(f.buffer).digest('hex');fs.writeFileSync(path.join(UP,hash+ext),f.buffer);
  return {hash,name:f.originalname,key:hash+ext};
}

// ---- auth ----
app.post('/api/signup',h((req,res)=>{
  const {role,name,password,company,domain}=req.body,email=String(req.body.email||'').toLowerCase().trim();
  if(!['candidate','hr','company'].includes(role)||!name||!email||!password||password.length<8)return res.status(400).json({error:'Fill all fields (password min 8 characters)'});
  if(role!=='candidate'&&!company)return res.status(400).json({error:'Company name is required'});
  if(one('SELECT 1 FROM users WHERE email=?',email))return res.status(409).json({error:'Email already registered'});
  let verified=role==='candidate'?1:0;
  if(role==='hr'&&one("SELECT 1 FROM users WHERE role='company' AND verified=1 AND lower(company)=lower(?) AND domain=?",company,email.split('@')[1]))verified=1; // auto-verify HR by company email domain
  const r=run('INSERT INTO users(role,name,email,password,company,domain,verified,created_at) VALUES(?,?,?,?,?,?,?,?)',role,name,email,bcrypt.hashSync(password,10),company||null,(domain||'').toLowerCase()||null,verified,now());
  run('UPDATE offers SET candidate_id=? WHERE candidate_email=? AND candidate_id IS NULL',r.lastInsertRowid,email);
  res.json(session(one('SELECT * FROM users WHERE id=?',r.lastInsertRowid)));
}));
const tries={};
app.post('/api/login',h((req,res)=>{
  const email=String(req.body.email||'').toLowerCase().trim(),key=email+'|'+req.ip,t=tries[key];
  if(t&&t.n>=5&&Date.now()<t.until)return res.status(429).json({error:'Too many failed attempts. Try again in 15 minutes.'});
  const u=one('SELECT * FROM users WHERE email=?',email);
  if(!u||!bcrypt.compareSync(req.body.password||'',u.password)){tries[key]={n:(t?t.n:0)+1,until:Date.now()+15*60000};return res.status(401).json({error:'Wrong email or password'})}
  delete tries[key];res.json(session(u));
}));
app.get('/api/me',auth(),(req,res)=>res.json(pub(req.user)));

// ---- public offer verification (no salary exposed) ----
app.get('/api/verify/:offerId',(req,res)=>{
  const o=one('SELECT * FROM offers WHERE offer_id=?',req.params.offerId.trim().toUpperCase());
  if(!o)return res.json({valid:false,message:'No offer with this ID exists on HireSure. Treat it as suspicious.'});
  res.json({valid:o.verification==='Verified',offer_id:o.offer_id,company:o.company,role:o.role,verification:o.verification,status:o.status,issued_on:o.created_at.slice(0,10)});
});

// ---- offers ----
app.get('/api/offers',auth(),(req,res)=>{
  const u=req.user;run("UPDATE offers SET verification='Expired' WHERE expires_at IS NOT NULL AND expires_at<? AND verification IN('Verified','Pending Verification')",now().slice(0,10));
  let rows;
  if(u.role==='candidate')rows=q('SELECT * FROM offers WHERE candidate_id=? OR candidate_email=? ORDER BY id DESC',u.id,u.email);
  else if(u.role==='admin')rows=q('SELECT * FROM offers ORDER BY id DESC');
  else rows=u.verified?q('SELECT * FROM offers WHERE lower(company)=lower(?) ORDER BY id DESC',u.company):[];
  res.json(rows.map(o=>({...o,flags:JSON.parse(o.flags||'[]'),has_file:!!o.file_key})));
});
app.post('/api/offers/upload',auth('candidate'),notBlocked,upload.single('file'),h((req,res)=>{
  const u=req.user,{company,role}=req.body,ctc=+req.body.ctc,fixed=+req.body.fixed||0,variable=+req.body.variable||0;
  if(!company||!role||!ctc||!req.file)return res.status(400).json({error:'Company, role, CTC and the letter file are required'});
  const f=saveFile(req.file);
  const match=one("SELECT * FROM offers WHERE source='issued' AND candidate_email=? AND lower(company)=lower(?) AND lower(role)=lower(?) AND abs(ctc-?)<1",u.email,company,role,ctc);
  const rk=risk({company,role,ctc,fixed,variable,hash:f.hash,email:u.email,exclude:match?match.id:0});
  if(match){ // candidate letter matches a company-issued record -> claimed + verified
    const flags=['Matches company-issued record '+match.offer_id,...rk.flags];
    run('UPDATE offers SET candidate_id=?,file_name=?,file_hash=?,file_key=?,risk=?,flags=? WHERE id=?',u.id,f.name,f.hash,f.key,rk.score,JSON.stringify(flags),match.id);
    audit(match.offer_id,u.email,'CLAIMED','Candidate letter matched company record');
    return res.json({offer_id:match.offer_id,verification:'Verified',message:'Matched an official company record - auto-verified!'});
  }
  const verification=rk.score>=80?'Rejected':'Pending Verification';
  const o=addOffer({candidate_id:u.id,email:u.email,company,role,ctc,fixed,variable,verification,source:'uploaded',file_name:f.name,hash:f.hash,key:f.key,risk:rk.score,flags:rk.flags});
  audit(o.offer_id,u.email,'UPLOADED',`risk=${rk.score}`);
  if(verification==='Rejected')audit(o.offer_id,'system','AUTO_REJECTED',rk.flags.join('; '));
  else notifyOrg(company,`New candidate-submitted letter ${o.offer_id} needs verification`);
  res.json({offer_id:o.offer_id,verification,flags:rk.flags,message:verification==='Rejected'?'Auto-rejected as high risk':'Submitted - waiting for the company to verify'});
}));
app.post('/api/offers/issue',auth('hr','company'),orgOK,upload.single('file'),h((req,res)=>{
  const u=req.user,email=String(req.body.candidateEmail||'').toLowerCase().trim(),{role}=req.body,ctc=+req.body.ctc,fixed=+req.body.fixed||0,variable=+req.body.variable||0;
  if(!email||!role||!ctc)return res.status(400).json({error:'Candidate email, role and CTC are required'});
  const f=saveFile(req.file),cand=one("SELECT id FROM users WHERE email=? AND role='candidate'",email);
  const rk=risk({company:u.company,role,ctc,fixed,variable,hash:f.hash,email});
  const o=addOffer({candidate_id:cand&&cand.id,email,company:u.company,role,ctc,fixed,variable,verification:'Verified',source:'issued',file_name:f.name,hash:f.hash,key:f.key,risk:rk.score,flags:rk.flags,issuer_id:u.id,expires:req.body.expiresAt||null});
  audit(o.offer_id,u.email,'ISSUED',`${u.company} issued to ${email}`);
  if(cand)notify(cand.id,`${u.company} issued you a verified offer (${o.offer_id})`);
  res.json(o);
}));
app.post('/api/offers/:id/verify',auth('hr','company','admin'),h((req,res)=>{
  const o=one('SELECT * FROM offers WHERE id=?',req.params.id);if(!o||!sameOrg(req.user,o))return res.status(403).json({error:'Not allowed'});
  const {decision,note}=req.body;if(!['Verified','Rejected'].includes(decision))return res.status(400).json({error:'Invalid decision'});
  run('UPDATE offers SET verification=?,risk=? WHERE id=?',decision,decision==='Verified'?Math.max(0,o.risk-40):o.risk,o.id);
  audit(o.offer_id,req.user.email,decision.toUpperCase(),note||'');notify(o.candidate_id,`Your offer ${o.offer_id} was ${decision.toLowerCase()}${note?': '+note:''}`);
  res.json({ok:1});
}));
app.post('/api/offers/:id/status',auth(),h((req,res)=>{
  const o=one('SELECT * FROM offers WHERE id=?',req.params.id),{status}=req.body;
  if(!o||!canSee(req.user,o))return res.status(403).json({error:'Not allowed'});
  const allowed=req.user.role==='candidate'?['Accepted','Declined','Joined']:['Offered','Withdrawn','Joined','Accepted','Declined'];
  if(!allowed.includes(status))return res.status(400).json({error:'Status not allowed for your role'});
  run('UPDATE offers SET status=? WHERE id=?',status,o.id);audit(o.offer_id,req.user.email,'STATUS',status);
  if(req.user.role==='candidate')notifyOrg(o.company,`Candidate marked ${o.offer_id} as ${status}`);else notify(o.candidate_id,`${o.company} updated ${o.offer_id} to ${status}`);
  res.json({ok:1});
}));
app.get('/api/offers/:id/audit',auth(),(req,res)=>{
  const o=one('SELECT * FROM offers WHERE id=?',req.params.id);if(!o||!canSee(req.user,o))return res.status(403).json({error:'Not allowed'});
  res.json(q('SELECT actor,action,detail,ts,hash FROM audit WHERE offer_id=? ORDER BY id',o.offer_id));
});
app.get('/api/offers/:id/file',auth(),(req,res)=>{
  const o=one('SELECT * FROM offers WHERE id=?',req.params.id);if(!o||!o.file_key||!canSee(req.user,o))return res.status(404).json({error:'No file'});
  res.sendFile(path.join(UP,o.file_key));
});

// ---- consent-based sharing ----
const validConsent=c=>c&&c.status==='granted'&&c.expires_at>now();
app.post('/api/consents/request',auth('hr','company'),orgOK,h((req,res)=>{
  const email=String(req.body.email||'').toLowerCase().trim(),c=one("SELECT id FROM users WHERE email=? AND role='candidate'",email);
  if(!c)return res.status(404).json({error:'No candidate registered with this email'});
  const ex=one('SELECT * FROM consents WHERE candidate_id=? AND requester_id=? ORDER BY id DESC LIMIT 1',c.id,req.user.id);
  if(ex&&(ex.status==='pending'||validConsent(ex)))return res.json({status:ex.status});
  run("INSERT INTO consents(candidate_id,requester_id,fields,status,created_at) VALUES(?,?,'[]','pending',?)",c.id,req.user.id,now());
  notify(c.id,`${req.user.name} (${req.user.company}) requested to view your verified compensation`);
  audit('CONSENT-'+c.id,req.user.email,'REQUESTED','');res.json({status:'pending'});
}));
app.get('/api/consents',auth(),(req,res)=>{
  const u=req.user;
  res.json(u.role==='candidate'?q('SELECT c.*,r.name rname,r.company rcompany FROM consents c JOIN users r ON r.id=c.requester_id WHERE candidate_id=? ORDER BY c.id DESC',u.id)
    :q('SELECT c.*,r.name rname FROM consents c JOIN users r ON r.id=c.candidate_id WHERE requester_id=? ORDER BY c.id DESC',u.id));
});
app.post('/api/consents/:id/respond',auth('candidate'),h((req,res)=>{
  const c=one('SELECT * FROM consents WHERE id=? AND candidate_id=?',req.params.id,req.user.id);if(!c)return res.status(404).json({error:'Not found'});
  const {decision,fields=[],days=7}=req.body;
  if(decision==='grant'){const f=fields.filter(x=>['ctc','fixed','variable','status'].includes(x));
    run("UPDATE consents SET status='granted',fields=?,expires_at=? WHERE id=?",JSON.stringify(f),new Date(Date.now()+Math.min(+days||7,90)*864e5).toISOString(),c.id);
    notify(c.requester_id,'Candidate granted you access to verified compensation');}
  else{run("UPDATE consents SET status='denied' WHERE id=?",c.id);notify(c.requester_id,'Candidate declined your access request');}
  audit('CONSENT-'+c.id,req.user.email,decision.toUpperCase(),'');res.json({ok:1});
}));
app.post('/api/consents/:id/revoke',auth('candidate'),h((req,res)=>{
  run("UPDATE consents SET status='revoked' WHERE id=? AND candidate_id=?",req.params.id,req.user.id);audit('CONSENT-'+req.params.id,req.user.email,'REVOKED','');res.json({ok:1});
}));
app.get('/api/hr/check',auth('hr','company'),orgOK,h((req,res)=>{
  const u=req.user,email=String(req.query.email||'').toLowerCase().trim(),c=one("SELECT id,name FROM users WHERE email=? AND role='candidate'",email);
  if(!c)return res.json({found:false});
  const cs=one('SELECT * FROM consents WHERE candidate_id=? AND requester_id=? ORDER BY id DESC LIMIT 1',c.id,u.id);
  if(!validConsent(cs))return res.json({found:true,name:c.name,consent:cs?(cs.status==='granted'?'expired':cs.status):'none'});
  const f=JSON.parse(cs.fields),offers=q("SELECT * FROM offers WHERE candidate_id=? AND verification='Verified' AND lower(company)!=lower(?)",c.id,u.company).map(o=>({
    offer_id:o.offer_id,company:o.company,role:o.role,...(f.includes('ctc')&&{ctc:o.ctc}),...(f.includes('fixed')&&{fixed:o.fixed}),...(f.includes('variable')&&{variable:o.variable}),...(f.includes('status')&&{status:o.status})}));
  audit('CONSENT-'+cs.id,u.email,'VIEWED',`${offers.length} offers`);
  res.json({found:true,name:c.name,consent:'granted',expires_at:cs.expires_at,holdsOtherOffer:offers.length>0,offers});
}));

// ---- transparency dashboard (k-anonymity: groups smaller than K are hidden) ----
const median=a=>{a=[...a].sort((x,y)=>x-y);return a[Math.floor(a.length/2)]};
app.get('/api/transparency',auth(),(req,res)=>{
  const rows=q("SELECT company,role,ctc FROM offers WHERE verification='Verified'"),by={},byRole={};
  rows.forEach(r=>{const k=r.company.toLowerCase()+'|'+r.role.toLowerCase();(by[k]=by[k]||{company:r.company,role:r.role,v:[]}).v.push(r.ctc);(byRole[r.role.toLowerCase()]=byRole[r.role.toLowerCase()]||{role:r.role,v:[]}).v.push(r.ctc)});
  const fmt=g=>({company:g.company,role:g.role,count:g.v.length,min:Math.min(...g.v),median:median(g.v),max:Math.max(...g.v),avg:Math.round(g.v.reduce((a,b)=>a+b,0)/g.v.length)});
  res.json({k:K,byCompany:Object.values(by).filter(g=>g.v.length>=K).map(fmt),byRole:Object.values(byRole).filter(g=>g.v.length>=K).map(fmt),hidden:Object.values(by).filter(g=>g.v.length<K).length});
});

// ---- fraud reports, blacklist, appeals ----
app.post('/api/reports',auth(),notBlocked,h((req,res)=>{
  const {offerId,targetType,targetName,reason,evidence}=req.body;
  if(!['candidate','hr','company'].includes(targetType)||!targetName||!reason||!evidence||evidence.length<15)return res.status(400).json({error:'Target, reason and written evidence (min 15 chars) are required'});
  run('INSERT INTO reports(reporter_id,offer_id,target_type,target_name,reason,evidence,created_at) VALUES(?,?,?,?,?,?,?)',req.user.id,offerId||null,targetType,targetName.trim(),reason,evidence,now());
  if(offerId)audit(offerId,req.user.email,'REPORTED',reason);
  q("SELECT id FROM users WHERE role='admin'").forEach(a=>notify(a.id,`New fraud report against ${targetName}`));res.json({ok:1});
}));
app.get('/api/reports',auth(),(req,res)=>res.json(req.user.role==='admin'?q('SELECT r.*,u.email reporter FROM reports r JOIN users u ON u.id=r.reporter_id ORDER BY r.id DESC'):q('SELECT * FROM reports WHERE reporter_id=? ORDER BY id DESC',req.user.id)));
app.post('/api/reports/:id/decide',auth('admin'),h((req,res)=>{
  const r=one('SELECT * FROM reports WHERE id=?',req.params.id),{decision,note}=req.body;
  if(!r)return res.status(404).json({error:'Not found'});
  if(!['Investigating','Dismissed','Blacklisted'].includes(decision)||!note)return res.status(400).json({error:'Decision and a written reason are required'});
  if(decision==='Blacklisted'){
    let uid=null,comp=null;
    if(r.target_type==='company')comp=r.target_name;else{const t=one('SELECT id FROM users WHERE email=?',r.target_name.toLowerCase());if(!t)return res.status(400).json({error:'Target user not found (use registered email as target)'});uid=t.id}
    run('INSERT INTO blacklist(user_id,company,reason,report_id,active,created_at) VALUES(?,?,?,?,1,?)',uid,comp,note,r.id,now());
    if(comp){run("UPDATE offers SET verification='Rejected' WHERE lower(company)=lower(?) AND verification='Pending Verification'",comp);notifyOrg(comp,'Your company was blacklisted: '+note)}else notify(uid,'You were blacklisted: '+note+'. You may appeal.');
    audit(r.offer_id||'REPORT-'+r.id,req.user.email,'BLACKLISTED',`${r.target_name}: ${note}`);
  }
  run('UPDATE reports SET status=?,decision_note=? WHERE id=?',decision,note,r.id);notify(r.reporter_id,`Your report #${r.id} is now: ${decision}`);res.json({ok:1});
}));
app.get('/api/blacklist',auth(),(req,res)=>{
  const u=req.user;res.json(u.role==='admin'?q('SELECT * FROM blacklist ORDER BY id DESC'):q('SELECT * FROM blacklist WHERE user_id=? OR (company IS NOT NULL AND lower(company)=lower(?)) ORDER BY id DESC',u.id,u.company||''));
});
app.post('/api/appeals',auth(),h((req,res)=>{
  const b=one('SELECT * FROM blacklist WHERE id=? AND active=1',req.body.blacklistId),u=req.user;
  if(!b||!(b.user_id===u.id||(b.company&&u.company&&b.company.toLowerCase()===u.company.toLowerCase())))return res.status(403).json({error:'Not your blacklist entry'});
  if(!req.body.text||req.body.text.length<15)return res.status(400).json({error:'Please explain your appeal (min 15 chars)'});
  run('INSERT INTO appeals(blacklist_id,user_id,text,created_at) VALUES(?,?,?,?)',b.id,u.id,req.body.text,now());res.json({ok:1});
}));
app.get('/api/appeals',auth(),(req,res)=>res.json(req.user.role==='admin'?q('SELECT a.*,b.reason bl_reason,u.email FROM appeals a JOIN blacklist b ON b.id=a.blacklist_id JOIN users u ON u.id=a.user_id ORDER BY a.id DESC'):q('SELECT * FROM appeals WHERE user_id=? ORDER BY id DESC',req.user.id)));
app.post('/api/appeals/:id/decide',auth('admin'),h((req,res)=>{
  const a=one('SELECT * FROM appeals WHERE id=?',req.params.id),{decision,note}=req.body;
  if(!a||!['Approved','Rejected'].includes(decision)||!note)return res.status(400).json({error:'Decision and reason required'});
  run('UPDATE appeals SET status=?,note=? WHERE id=?',decision,note,a.id);if(decision==='Approved')run('UPDATE blacklist SET active=0 WHERE id=?',a.blacklist_id);
  notify(a.user_id,`Your appeal was ${decision.toLowerCase()}: ${note}`);audit('APPEAL-'+a.id,req.user.email,decision.toUpperCase(),note);res.json({ok:1});
}));

// ---- notifications + admin ----
app.get('/api/notifications',auth(),(req,res)=>res.json(q('SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 50',req.user.id)));
app.post('/api/notifications/read',auth(),(req,res)=>{run('UPDATE notifications SET read=1 WHERE user_id=?',req.user.id);res.json({ok:1})});
app.get('/api/admin/stats',auth('admin'),(req,res)=>res.json({
  offers:q('SELECT verification k,COUNT(*) n FROM offers GROUP BY verification'),
  users:q('SELECT role k,COUNT(*) n FROM users GROUP BY role'),
  openReports:one("SELECT COUNT(*) n FROM reports WHERE status IN('Open','Investigating')").n,
  blacklisted:one('SELECT COUNT(*) n FROM blacklist WHERE active=1').n,
  highRisk:one('SELECT COUNT(*) n FROM offers WHERE risk>=60').n}));
app.get('/api/admin/users',auth('admin'),(req,res)=>res.json(q('SELECT id,role,name,email,company,domain,verified,created_at FROM users ORDER BY id DESC')));
app.post('/api/admin/users/:id/verify',auth('admin'),(req,res)=>{run('UPDATE users SET verified=? WHERE id=?',req.body.verified?1:0,req.params.id);notify(+req.params.id,req.body.verified?'Your organization was verified':'Your verification was removed');res.json({ok:1})});
app.get('/api/audit/verify',auth('admin'),(req,res)=>{
  let prev='GENESIS',ok=true,bad=null,n=0;
  for(const a of q('SELECT * FROM audit ORDER BY id')){n++;if(a.prev!==prev||sha(a.prev+a.offer_id+a.actor+a.action+a.detail+a.ts)!==a.hash){ok=false;bad=a.id;break}prev=a.hash}
  res.json({intact:ok,entries:n,brokenAt:bad});
});

// ---- Scam Shield: public rule-based analyzer for offer messages ----
const FREE=['gmail.com','yahoo.com','yahoo.in','outlook.com','hotmail.com','rediffmail.com','proton.me','protonmail.com','live.com'];
app.post('/api/scamshield',h((req,res)=>{
  const text=String(req.body.text||'').slice(0,5000),email=String(req.body.email||'').toLowerCase().trim(),company=String(req.body.company||'').trim();
  if(text.length<20&&!email&&!company)return res.status(400).json({error:'Paste the offer message/letter text (min 20 characters) or enter sender email/company'});
  let score=0;const reasons=[];
  const rule=(re,pts,msg)=>{if(re.test(text)){score+=pts;reasons.push(msg)}};
  rule(/(registration|security|training|processing|joining|kit|laptop|interview|document)\s*(fee|fees|amount|deposit|charges?)|refundable|pay\s*(rs\.?|inr|₹)|send (the )?money|gift card|paytm|google ?pay|phonepe/i,40,'Asks you to PAY money - genuine employers never charge candidates');
  rule(/aadhaar|aadhar|pan card|bank account|account number|\botp\b|password|cvv/i,25,'Asks for sensitive identity or bank details before a verified joining process');
  rule(/without (any )?interview|no interview|direct (joining|selection)|guaranteed (job|placement)|100% (job|placement)/i,25,'Promises a job without interview or with a guarantee');
  rule(/within 24 hours|immediately|last chance|today only|urgent(ly)?|limited (seats|slots)/i,10,'Creates artificial urgency');
  rule(/whatsapp|telegram/i,15,'Pushes communication to WhatsApp/Telegram instead of official email');
  rule(/work from home.{0,60}(\d{2,3}[, ]?\d{3}|lakh|lpa)|earn\s*(rs\.?|₹)?\s*\d/i,10,'Unrealistic earning claims for easy work');
  const d=email.split('@')[1]||'';
  if(d){
    if(FREE.includes(d)){score+=20;reasons.push('Sent from a free email provider ('+d+'), not a company domain')}
    const reg=company&&one("SELECT domain FROM users WHERE role='company' AND verified=1 AND lower(company)=lower(?) AND domain IS NOT NULL",company);
    if(reg){if(d===reg.domain||d.endsWith('.'+reg.domain)){score-=20;reasons.push('✔ Email domain matches the verified domain of '+company+' on HireSure')}else{score+=35;reasons.push('Email domain does not match the verified domain of '+company+' (possible impersonation)')}}
  }
  if(company){
    if(one('SELECT 1 FROM blacklist WHERE active=1 AND lower(company)=lower(?)',company)){score+=50;reasons.push('Company is on the HireSure blacklist')}
    else if(one("SELECT 1 FROM users WHERE verified=1 AND role IN('company','hr') AND lower(company)=lower(?)",company)){score-=10;reasons.push('✔ Company is a verified organization on HireSure')}
    else{score+=10;reasons.push('Company is not registered on HireSure - verify independently')}
  }
  score=Math.max(0,Math.min(100,score));
  const level=score>=60?'HIGH RISK':score>=30?'SUSPICIOUS':'LOW RISK';
  res.json({score,level,reasons,advice:score>=30?['Do NOT pay any money or share Aadhaar/PAN/bank details','Verify the company on its official website and call the number listed there','Ask the sender for a HireSure Offer ID and verify it on the HireSure home page','Report it using Report Fraud inside HireSure or at cybercrime.gov.in']:['Looks fine, but always confirm the Offer ID on HireSure before joining']});
}));

// ---- Verified Offer Passport: candidate-controlled shareable link (no salary shown) ----
db.exec("CREATE TABLE IF NOT EXISTS passports(token TEXT PRIMARY KEY,candidate_id INT,expires_at TEXT,revoked INT DEFAULT 0,created_at TEXT)");
app.post('/api/passport',auth('candidate'),h((req,res)=>{
  const token=crypto.randomBytes(9).toString('hex'),days=Math.min(Math.max(+req.body.days||14,1),90);
  run('INSERT INTO passports(token,candidate_id,expires_at,created_at) VALUES(?,?,?,?)',token,req.user.id,new Date(Date.now()+days*864e5).toISOString(),now());
  audit('PASSPORT-'+token,req.user.email,'PASSPORT_CREATED',days+' days');res.json({token});
}));
app.get('/api/passport',auth('candidate'),(req,res)=>res.json(q('SELECT * FROM passports WHERE candidate_id=? ORDER BY created_at DESC',req.user.id)));
app.post('/api/passport/:token/revoke',auth('candidate'),(req,res)=>{run('UPDATE passports SET revoked=1 WHERE token=? AND candidate_id=?',req.params.token,req.user.id);res.json({ok:1})});
app.get('/api/passport/:token',(req,res)=>{
  const p=one('SELECT * FROM passports WHERE token=?',req.params.token);
  if(!p||p.revoked||p.expires_at<now())return res.status(404).json({error:'This passport link has expired or was revoked'});
  const c=one('SELECT name FROM users WHERE id=?',p.candidate_id);
  res.json({name:c.name,expires_at:p.expires_at,offers:q("SELECT offer_id,company,role,status,created_at FROM offers WHERE candidate_id=? AND verification='Verified' ORDER BY id DESC",p.candidate_id)});
});
app.get('/p/:token',(req,res)=>res.sendFile(path.join(DIST,'index.html')));
// ---- one-click sample data for the logged-in candidate ----
app.post('/api/demo/load',auth('candidate'),h((req,res)=>{
  const u=req.user;
  if(one("SELECT 1 FROM offers WHERE candidate_id=? AND role='Product Engineer'",u.id))return res.json({ok:1,already:1});
  const id=e=>(one('SELECT id FROM users WHERE email=?',e)||{}).id;
  const inf=id('hr@infyra.com'),tech=id('hr@technova.com'),riya=id('riya@infyra.com');
  const mk=(company,role,ctc,o)=>{const fx=Math.round(ctc*.85),r=addOffer({candidate_id:u.id,email:u.email,company,role,ctc,fixed:fx,variable:ctc-fx,...o});audit(r.offer_id,o.source==='issued'?company:u.email,o.source==='issued'?'ISSUED':'UPLOADED','sample');return r};
  mk('Infyra Systems','Product Engineer',850000,{verification:'Verified',source:'issued',issuer_id:inf});
  const a=mk('TechNova','Data Analyst',640000,{verification:'Verified',source:'issued',issuer_id:tech});run("UPDATE offers SET status='Accepted' WHERE id=?",a.id);
  const p=mk('Infyra Systems','QA Engineer',480000,{verification:'Pending Verification',source:'uploaded',risk:0,flags:[]});notifyOrg('Infyra Systems',`New candidate-submitted letter ${p.offer_id} needs verification`);
  mk('QuickJobs Pvt Ltd','Business Associate',1500000,{verification:'Rejected',source:'uploaded',risk:90,flags:['Company is blacklisted','Same letter file already used by a DIFFERENT candidate','CTC is over 3x the verified median for this role']});
  if(riya)run("INSERT INTO consents(candidate_id,requester_id,fields,status,created_at) VALUES(?,?,'[]','pending',?)",u.id,riya,now());
  if(tech)run("INSERT INTO consents(candidate_id,requester_id,fields,status,expires_at,created_at) VALUES(?,?,?,?,?,?)",u.id,tech,'["ctc","status"]','granted',new Date(Date.now()+7*864e5).toISOString(),now());
  run("INSERT INTO reports(reporter_id,offer_id,target_type,target_name,reason,evidence,status,created_at) VALUES(?,?,?,?,?,?,?,?)",u.id,null,'company','FastHire Consultancy','Asked for fee','Recruiter asked for a refundable joining fee before sharing the offer letter.','Investigating',now());
  notify(u.id,'Infyra Systems issued you a verified offer');notify(u.id,'Riya Sharma (Infyra Systems) requested to view your verified compensation');notify(u.id,'Your offer for Business Associate was auto-rejected as high risk');
  res.json({ok:1});
}));
app.listen(PORT,'0.0.0.0',()=>console.log(`HireSure running on http://localhost:${PORT}`));
