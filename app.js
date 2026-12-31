import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const SUPABASE_URL='https://yvycanrmtfeophiinbxq.supabase.co';
const SUPABASE_KEY='sb_publishable_BlkaKfEKGfvXHdY1nvDCpQ_G-LIbgPu';
const db=createClient(SUPABASE_URL,SUPABASE_KEY);
let user=null,profile=null,role=null,authMode='login';
const $=s=>document.querySelector(s);
const toast=m=>{const t=$('#toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',2800)};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function showAuth(mode){authMode=mode;$('#auth-modal').classList.remove('hidden');$('#auth-title').textContent=mode==='login'?'Welcome back!':'Join the community';$('#auth-submit').textContent=mode==='login'?'Log In':'Create Account';document.querySelectorAll('[data-auth]').forEach(b=>b.classList.toggle('selected',b.dataset.auth===mode));$('#auth-message').textContent='';}
function closeAuth(){$('#auth-modal').classList.add('hidden')}
async function refresh(){
 const {data:{session}}=await db.auth.getSession();user=session?.user||null;
 role=null;profile=null;
 if(user){
  const [p,r]=await Promise.all([db.from('revival_profiles').select('*').eq('id',user.id).maybeSingle(),db.from('revival_staff').select('role').eq('user_id',user.id).maybeSingle()]);
  profile=p.data;role=r.data?.role||null;
 }
 renderAccount();await loadBadges();await loadGames();await loadProfile();
 if(role==='owner'||role==='admin'||role==='moderator'){$('#admin-panel').classList.remove('hidden');await adminView('staff')}
 else $('#admin-panel').classList.add('hidden');
}
function renderAccount(){
 $('#accountbar').innerHTML=user?'<span class="signed">Hi, '+esc(profile?.display_name||user.email.split('@')[0])+'</span> <button class="small light" id="logout">Log Out</button>':'<button class="small light" id="open-login">Log In</button><button class="small yellow" id="open-signup">Sign Up</button>';
 $('#auth-panel').classList.toggle('hidden',!!user);
}
async function loadGames(){
 const {data,error}=await db.from('revival_games').select('id,title,description,status').eq('status','published').order('created_at',{ascending:false}).limit(12);
 const root=$('#games-list');if(error||!data?.length){root.innerHTML='<div class="empty">No published games yet. Be the first creator!</div>';return}
 root.innerHTML=data.map(g=>'<article class="gamecard"><div class="thumb">🎮</div><h3>'+esc(g.title)+'</h3><p>'+esc(g.description||'A community creation.')+'</p></article>').join('');
}
async function loadBadges(){
 const [{data:badges},{data:earned}]=await Promise.all([db.from('revival_badges').select('id,name,description,icon').order('created_at'),user?db.from('revival_user_badges').select('badge_id').eq('user_id',user.id):Promise.resolve({data:[]})]);
 const got=new Set((earned||[]).map(x=>x.badge_id));
 $('#badge-list').innerHTML=(badges||[]).map(b=>'<div class="badgecard"><div class="badgeicon">'+esc(b.icon||'🏅')+'</div><div><b>'+esc(b.name)+'</b><p>'+esc(b.description)+(got.has(b.id)?' · <strong>Earned</strong>':'')+'</p></div></div>').join('')||'<div class="empty">Badges are being prepared.</div>';
}
async function loadProfile(){
 const root=$('#profile-panel');if(!user){root.innerHTML='<h3>Your Profile</h3><p class="muted">Sign in to see your profile and badges.</p>';return}
 const {data}=await db.from('revival_user_badges').select('badge_id,awarded_at,revival_badges(name,icon)').eq('user_id',user.id);
 root.innerHTML='<h3>'+esc(profile?.display_name||'Player')+'</h3><p class="muted">@'+esc(profile?.username||'')+' · '+esc(role||'Member')+'</p><b>🏅 Badges ('+(data?.length||0)+')</b><div class="earned">'+(data||[]).map(x=>'<div class="staffrow"><span>'+(x.revival_badges?.icon||'🏅')+' '+esc(x.revival_badges?.name||x.badge_id)+'</span><span class="muted">'+new Date(x.awarded_at).toLocaleDateString()+'</span></div>').join('')+'</div>';
}
async function adminView(view){
 document.querySelectorAll('[data-admin]').forEach(b=>b.classList.toggle('selected',b.dataset.admin===view));
 const root=$('#admin-content');
 if(view==='staff'){
  if(role!=='owner'){root.innerHTML='<p class="muted">Only the owner can appoint staff.</p>';return}
  const {data,error}=await db.rpc('revival_owner_list_staff');if(error){root.textContent=error.message;return}
  root.innerHTML='<h4>Staff team</h4>'+(data||[]).map(s=>'<div class="staffrow"><span>'+esc(s.email)+'<br><b>'+esc(s.role)+'</b></span></div>').join('')+'<h4>Appoint staff</h4><form id="staff-form" class="adminform"><input id="staff-email" type="email" placeholder="Player email" required><select id="staff-role"><option value="admin">Administrator</option><option value="moderator">Moderator</option><option value="remove">Remove staff</option></select><button class="button blue">Save Staff Role</button></form>';
  $('#staff-form').onsubmit=async e=>{e.preventDefault();const {error}=await db.rpc('revival_owner_manage_staff',{target_email:$('#staff-email').value,new_role:$('#staff-role').value});if(error)toast(error.message);else{toast('Staff role updated');await adminView('staff')}};
 }else if(view==='badges'){
  root.innerHTML='<h4>Create a badge</h4><form id="badge-form" class="adminform"><input id="badge-id" placeholder="Badge ID (e.g. super_builder)" required pattern="[a-z0-9_]+"><input id="badge-name" placeholder="Badge name" maxlength="50" required><input id="badge-icon" placeholder="Icon emoji" value="🏅" maxlength="8"><input id="badge-desc" placeholder="Description" maxlength="240"><button class="button blue">Create Badge</button></form><h4>Award a badge</h4><form id="award-form" class="adminform"><input id="award-email" type="email" placeholder="Player email" required><select id="award-id"></select><button class="button yellow">Award Badge</button></form>';
  const {data}=await db.from('revival_badges').select('id,name').order('name');$('#award-id').innerHTML=(data||[]).map(b=>'<option value="'+esc(b.id)+'">'+esc(b.name)+'</option>').join('');
  $('#badge-form').onsubmit=async e=>{e.preventDefault();const row={id:$('#badge-id').value,name:$('#badge-name').value,icon:$('#badge-icon').value||'🏅',description:$('#badge-desc').value};const {error}=await db.from('revival_badges').insert(row);if(error)toast(error.message);else{toast('Badge created');await adminView('badges');await loadBadges()}};
  $('#award-form').onsubmit=async e=>{e.preventDefault();const {error}=await db.rpc('revival_award_badge_by_email',{target_email:$('#award-email').value,badge_key:$('#award-id').value});if(error)toast(error.message);else toast('Badge awarded!')};
 }else{
  root.innerHTML='<p class="muted">Player management tools are being built. Staff can currently award badges and manage staff roles.</p>';
 }
}
$('#open-login').onclick=()=>showAuth('login');$('#open-signup').onclick=()=>showAuth('signup');$('#side-login').onclick=()=>showAuth('login');$('#side-signup').onclick=()=>showAuth('signup');$('#close-modal').onclick=closeAuth;
document.querySelectorAll('[data-auth]').forEach(b=>b.onclick=()=>showAuth(b.dataset.auth));
document.querySelectorAll('[data-admin]').forEach(b=>b.onclick=()=>adminView(b.dataset.admin));
$('#auth-form').onsubmit=async e=>{e.preventDefault();const email=$('#auth-email').value.trim(),password=$('#auth-password').value;$('#auth-message').textContent='Please wait…';let result;
 if(authMode==='signup')result=await db.auth.signUp({email,password});
 else result=await db.auth.signInWithPassword({email,password});
 if(result.error){$('#auth-message').textContent=result.error.message;return}
 if(authMode==='signup'&&!result.data.session){$('#auth-message').textContent='Check your email to confirm your account, then log in here.';return}
 closeAuth();toast(authMode==='signup'?'Account created!':'Welcome back!');await refresh();
};
document.addEventListener('click',async e=>{if(e.target.id==='logout'){await db.auth.signOut();toast('Signed out');await refresh()}});
$('#game-form').onsubmit=async e=>{e.preventDefault();if(!user){showAuth('login');return}const {error}=await db.from('revival_games').insert({owner_id:user.id,title:$('#game-title').value,description:$('#game-desc').value,status:'draft'});if(error)toast(error.message);else{toast('Game draft created');$('#game-form').reset()}};
db.auth.onAuthStateChange(()=>setTimeout(refresh,0));
await refresh();
