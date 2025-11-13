  async function shareRecipe(id){
    const approved = read(LS.approved, []); const pending = read(LS.pendingRecipes, []);
    const r = approved.find(x=>x.id===id) || pending.find(x=>x.id===id);
    if(!r) return;
    // Build a robust URL that works on file:// and http(s)://
    const url = new URL('recipe_detail.html?id=' + id, location.href).href;
    const title = r.title || 'Recipe';
    const text = r.desc || 'Check out this recipe on RecipeMo';
    try{
      if(navigator.share){ await navigator.share({ title, text, url }); }
      else{
        await navigator.clipboard.writeText(url);
        alert('Link copied to clipboard');
      }
    }catch(e){
      try{ await navigator.clipboard.writeText(url); alert('Link copied to clipboard'); }catch(_){ alert('Unable to share. Copy this link:\n' + url); }
    }
  }
const NAV_TOPICS = [
  {
    label:'Meals',
    items:[
      { label:'All Meals', cat:'all' },
      { label:'Breakfast & Brunch', cat:'breakfast' },
      { label:'Lunch', cat:'lunch' },
      { label:'Dinner', cat:'dinner' },
      { label:'Dessert', cat:'dessert' },
      { label:'Quick & Easy', cat:'quick' },
      { label:'Vegan', cat:'vegan' }
    ]
  },
  {
    label:'Ingredients',
    items:[
      'Chicken','Beef','Seafood','Vegetarian','Pasta','Grains'
    ]
  },
  {
    label:'Features',
    items:[
      'Editors Picks','Healthy Eating','Budget Friendly'
    ]
  },
  {
    label:'About Us',
    href:'#'
  }
];

// RecipeMo front-end single script
const App = (function(){
  const LS = {
    users: 'rm_users_v1',
    session: 'rm_session_v1',
    pendingUsers: 'rm_pending_users_v1',
    pendingRecipes: 'rm_pending_recipes_v1',
    approved: 'rm_approved_recipes_v1'
  };

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const read = (k,d)=> JSON.parse(localStorage.getItem(k) || JSON.stringify(d));
  const write = (k,v)=> localStorage.setItem(k, JSON.stringify(v));
  const uid = (p='id')=> p+'_'+Math.random().toString(36).slice(2,9);

  function seed(){
    const users = read(LS.users, []);
    if(!users.find(u=>u.username==='admin')){
      users.push({id:uid('u'), username:'admin', password:'admin123', name:'Administrator', email:'', role:'admin', status:'approved', avatar:'', favorites:[]});
      users.push({id:uid('u'), username:'demo', password:'demo123', name:'Demo User', email:'demo@local', role:'user', status:'approved', avatar:'', favorites:[]});
      write(LS.users, users);
    }
    if(!localStorage.getItem(LS.pendingUsers)) write(LS.pendingUsers, []);
    if(!localStorage.getItem(LS.pendingRecipes)) write(LS.pendingRecipes, []);
    if(!localStorage.getItem(LS.approved)) write(LS.approved, []);
  }

  /* ---------------- AUTH PAGE ---------------- */
  function initAuthPage(){
    seed();
    const tabLogin = $('#tab-login'), tabSignup = $('#tab-signup');
    const loginForm = $('#login-form'), signupForm = $('#signup-form'), suCancel = $('#su-cancel');

    if(tabLogin && tabSignup){
      tabLogin.onclick = ()=> { tabLogin.classList.add('active'); tabSignup.classList.remove('active'); loginForm.classList.remove('hidden'); signupForm.classList.add('hidden'); };
      tabSignup.onclick = ()=> { tabSignup.classList.add('active'); tabLogin.classList.remove('active'); signupForm.classList.remove('hidden'); loginForm.classList.add('hidden'); };
    }

    if(suCancel) suCancel.onclick = ()=> tabLogin.click();

    if(signupForm){
      signupForm.onsubmit = e => {
        e.preventDefault();
        const name = $('#su-name').value.trim(), username = $('#su-username').value.trim(), email = $('#su-email').value.trim(), pass = $('#su-pass').value;
        if(!name||!username||!pass) return alert('Fill fields');
        const users = read(LS.users, []);
        if(users.find(u=>u.username===username) || read(LS.pendingUsers,[]).find(u=>u.username===username)) return alert('Username taken');
        const pending = read(LS.pendingUsers, []);
        pending.push({id:uid('u'), username, password:pass, name, email, role:'user', status:'pending', avatar:''});
        write(LS.pendingUsers, pending);
        alert('Account created. Await admin approval to publish recipes.');
        signupForm.reset(); tabLogin.click();
      };
    }

    if(loginForm){
      loginForm.onsubmit = e => {
        e.preventDefault();
        const username = $('#login-username').value.trim(), password = $('#login-pass').value, asAdmin = $('#login-admin').checked;
        const users = read(LS.users, []);
        const found = users.find(u=>u.username===username && u.password===password);
        if(!found) return alert('Invalid credentials');
        if(asAdmin && found.role!=='admin') return alert('Not an admin');
        write(LS.session, found);
        location.href = (found.role==='admin') ? 'admin.html' : 'home.html';
      };
    }
  }

  /* --------------- NAV + PROFILE CARD --------------- */
  let dropdownListenerAttached = false;

  function initNav(){
    seed();
    const nav = $('#nav'); if(!nav) return;
    const menuHtml = NAV_TOPICS.map(topic=>{
      if(topic.items && topic.items.length){
        const dropdownLinks = topic.items.map(item=>{
          if(typeof item === 'string'){
            return `<a href="#">${item}</a>`;
          }
          const text = item.label || item.text || '';
          const href = item.href || '#';
          const dataCat = item.cat ? ` data-cat="${item.cat}"` : '';
          return `<a href="${href}"${dataCat}>${text}</a>`;
        }).join('');
        return `<div class="nav-item has-dropdown"><button class="nav-link" type="button">${topic.label}</button><div class="nav-dropdown">${dropdownLinks}</div></div>`;
      }
      const href = topic.href || '#';
      return `<div class="nav-item"><a class="nav-link nav-link--solo" href="${href}">${topic.label}</a></div>`;
    }).join('');
    nav.innerHTML = `<header class="rm-header"><div class="container"><div class="header-row"><div class="nav-primary"><a href="home.html" class="brand">RecipeMo</a><div class="nav-search"><input id="nav-search" class="input" placeholder="Find a recipe or ingredient"></div><div class="nav-actions"><button id="nav-logout" class="btn btn-ghost">Logout</button></div></div><nav class="nav-menu">${menuHtml}</nav></div></div></header>`;
    nav.querySelectorAll('.nav-item.has-dropdown > .nav-link').forEach(btn=>{
      btn.addEventListener('click',e=>{
        e.preventDefault();
        const item = btn.closest('.nav-item');
        const willOpen = !item.classList.contains('open');
        nav.querySelectorAll('.nav-item.open').forEach(el=>{ if(el!==item) el.classList.remove('open'); });
        if(willOpen) item.classList.add('open'); else item.classList.remove('open');
      });
    });
    if(!dropdownListenerAttached){
      document.addEventListener('click',evt=>{
        document.querySelectorAll('.nav-item.open').forEach(el=>{
          if(!el.contains(evt.target)) el.classList.remove('open');
        });
      });
      dropdownListenerAttached = true;
    }
    nav.querySelectorAll('.nav-dropdown a[data-cat]').forEach(link=>{
      link.addEventListener('click',e=>{
        e.preventDefault();
        const cat = link.dataset.cat || 'all';
        renderFeedGrid('', cat);
        nav.querySelectorAll('.nav-item.open').forEach(el=> el.classList.remove('open'));
      });
    });
    $('#nav-logout').onclick = ()=> { localStorage.removeItem(LS.session); location.href='index.html'; };
    const ns = $('#nav-search'); if(ns) ns.oninput = e => { const q = e.target.value.trim().toLowerCase(); if(location.pathname.endsWith('home.html')) renderFeedGrid(q); else location.href='home.html'; };
    renderProfileCard();
  }

  function currentUser(){ return JSON.parse(localStorage.getItem(LS.session) || 'null'); }
  function requireAuthRedirect(){ if(!currentUser()){ location.href='index.html'; return false; } return true; }
  function requireAdminRedirect(){ const u=currentUser(); if(!u||u.role!=='admin'){ alert('Admin only'); location.href='home.html'; return false; } return true; }

  function renderProfileCard(){
    const pc = $('#profile-card'); if(!pc) return;
    const sess = currentUser();
    if(!sess){ pc.innerHTML = `<div style="padding:12px">Not signed in</div>`; return; }
    const users = read(LS.users, []); const me = users.find(u=>u.id===sess.id) || sess;
    pc.innerHTML = `<div style="display:flex;gap:12px;align-items:center"><div class="avatar">${me.avatar?'<img src="'+me.avatar+'" style="width:64px;height:64px;border-radius:50%;object-fit:cover">':(me.name?me.name[0]:'U')}</div><div><div style="font-weight:700">${escape(me.name)}</div><div class="muted small">${escape(me.username)} • ${me.status||'pending'}</div></div></div>`;
    // If admin, hide Add Recipe link in side menu to avoid duplication/unnecessary option
    if(me.role==='admin'){ const addLink = document.querySelector('a[href="add_recipe.html"]'); if(addLink) addLink.style.display = 'none'; }
  }

  /* --------------- HOME / FEED --------------- */
  function renderHome(){
    seed(); initNav(); renderProfileCard(); renderFeedGrid();
    const s = $('#global-search'); if(s) s.oninput = e => renderFeedGrid(e.target.value.trim().toLowerCase());
  }

  function renderFeedGrid(q='', cat='all'){
    const approved = read(LS.approved, []);
    let items = approved.slice().reverse();
    if(cat && cat!=='all') items = items.filter(r=>r.cat===cat);
    if(q) items = items.filter(r => (r.title + r.desc + r.creatorName + (r.ingredients||[]).map(i=>i.name).join(' ')).toLowerCase().includes(q));
    const feed = $('#feed-grid'); if(!feed) return;
    if(items.length===0){ feed.innerHTML = `<div class="muted">No recipes found</div>`; return; }
    feed.innerHTML = items.map(r=>postCardHtml(r)).join('');
    $$('.post-media').forEach(div=>{
      const v = div.querySelector('video');
      if(v){ div.onmouseenter = ()=> { try{ v.play(); }catch(e){} }; div.onmouseleave = ()=> { try{ v.pause(); }catch(e){} }; }
      div.onclick = ()=> location.href = `recipe_detail.html?id=${div.dataset.id}`;
    });
    $$('.heart-btn').forEach(b=> b.onclick = e => { e.stopPropagation(); toggleReact(b.dataset.id); renderFeedGrid(q, cat); });
    $$('.save-btn').forEach(b=> b.onclick = e => { e.stopPropagation(); toggleFavorite(b.dataset.id); alert('Saved to favorites'); });
    $$('.share-btn').forEach(b=> b.onclick = e => { e.stopPropagation(); shareRecipe(b.dataset.id); });
  }

  function postCardHtml(r){
    const reacts = r.reacts? r.reacts.length : 0;
    return `<article class="card">
      <div class="post-media" data-id="${r.id}">${r.cover?`<img src="${r.cover}" alt="">`:`<div style="height:200px;background:#f2efe8"></div>`}<video src="${r.video}" muted loop preload="metadata" style="display:none"></video></div>
      <div class="post-body"><div class="meta"><div class="username">${escape(r.creatorName)}</div></div><h3 style="margin:8px 0">${escape(r.title)}</h3><p class="desc">${escape(r.desc)}</p></div>
      <div style="padding:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn heart-btn" data-id="${r.id}">${reacts? '❤ ' + reacts : '♡'}</button><button class="btn btn-ghost save-btn" data-id="${r.id}">★ Save to favorites</button><button class="btn btn-ghost share-btn" data-id="${r.id}">↗ Share</button></div>
    </article>`;
  }

  /* --------------- ADD RECIPE --------------- */
  function initAddRecipePage(){
    seed(); initNav(); renderProfileCard();
    const addIngBtn = $('#add-ing');
    if(addIngBtn) addIngBtn.onclick = addIngredientRow; // legacy fallback if button exists
    $('#add-step').onclick = addStepRow;
    addStepRow();
    $('#recipe-form').onsubmit = submitRecipe;
  }

  async function submitRecipe(e){
    e.preventDefault();
    const sess = currentUser(); if(!sess){ alert('Sign in'); location.href='index.html'; return; }
    const title = $('#r-title').value.trim(), desc = $('#r-desc').value.trim(), cat = $('#r-cat').value;
    const coverFile = $('#r-cover').files[0], videoFile = ($('#r-video').files||[])[0];
    if(!title||!desc||!coverFile) return alert('Fill required fields');
    try{
      // Check file sizes to avoid localStorage quota issues (approx 4-5MB typical limit per origin)
      const maxBytes = 4 * 1024 * 1024; // 4MB
      if(coverFile.size > maxBytes) return alert('Cover image is too large. Please use an image under 4MB.');
      if(videoFile && videoFile.size > maxBytes) alert('Video is large and will not be embedded to avoid storage limits. You can add it later.');
      const cover = await readFileAsDataURL(coverFile);
      // Do not embed video in localStorage; store a placeholder flag
      const video = '';
      // Bulk ingredients parsing: split lines, attempt to split qty and name (simple heuristic)
      let ingredients = [];
      const bulk = document.getElementById('r-ings-bulk');
      if(bulk){
        ingredients = bulk.value.split(/\n+/).map(l=>l.trim()).filter(Boolean).map(line=>{
          // heuristic: qty is the first token(s) until letters appear, rest is name
          const match = line.match(/^(\d+[\/\d\s\w\.-]*?)\s+(.+)$/);
          if(match) return { qty: match[1].trim(), name: match[2].trim() };
          return { qty: '', name: line };
        });
      } else {
        ingredients = Array.from($('#ings').children)
          .map(div=>({ name: div.querySelector('.i-name').value.trim(), qty: div.querySelector('.i-qty').value.trim() }))
          .filter(i=>i.name);
      }
      // Steps: include optional media per step (lightweight only)
      const stepRows = Array.from($('#steps').children);
      const steps = [];
      for(const div of stepRows){
        const text = (div.querySelector('.s-text')?.value || '').trim();
        if(!text) continue;
        const f = div.querySelector('.s-file')?.files?.[0];
        let media = '';
        if(f){
          if(f.size <= maxBytes){
            try{ media = await readFileAsDataURL(f); }catch(_){ media = ''; }
          } else {
            alert('One of the step media files is over 4MB and will be skipped.');
          }
        }
        steps.push({ text, media });
      }
      const recipe = { id: uid('r'), title, desc, cat, cover, video, ingredients, steps, creatorId: sess.id, creatorName: sess.name, prep: $('#r-prep').value.trim(), serves: $('#r-serves').value.trim(), status:'pending', createdAt: Date.now(), reacts: [] };
      const pend = read(LS.pendingRecipes, []); pend.push(recipe); write(LS.pendingRecipes, pend);
      alert('Recipe submitted for admin approval');
      location.href = 'home.html';
    }catch(err){
      console.error(err);
      alert('There was a problem adding the recipe. Please try again.');
    }
  }

  function addIngredientRow(data={name:'',qty:''}){
    const c = $('#ings'); if(!c) return;
    const div = document.createElement('div'); div.className='list-row';
    div.innerHTML = `<input class="i-name" placeholder="Ingredient name" value="${escape(data.name)}" required><input class="i-qty" placeholder="Quantity" value="${escape(data.qty)}" style="width:140px"><button class="btn btn-ghost small">✕</button>`;
    c.appendChild(div); div.querySelector('button').onclick = ()=> div.remove();
  }

  function addStepRow(data={text:'',media:''}){
    const c = $('#steps'); if(!c) return;
    const div = document.createElement('div'); div.className='list-row';
    div.innerHTML = `<textarea class="s-text" placeholder="Step description" rows="2" required>${escape(data.text)}</textarea><input class="s-file" type="file" accept="image/*,video/*"><button class="btn btn-ghost small">✕</button>`;
    c.appendChild(div); div.querySelector('button').onclick = ()=> div.remove();
  }

  /* --------------- DETAIL --------------- */
  function initRecipeDetailPage(){
    seed(); initNav(); renderProfileCard();
    const params = new URLSearchParams(location.search); const id = params.get('id'); if(!id) return location.href='home.html';
    renderRecipeDetail(id);
  }

  function renderRecipeDetail(id){
    const approved = read(LS.approved, []); const pending = read(LS.pendingRecipes, []);
    const r = approved.find(x=>x.id===id) || pending.find(x=>x.id===id);
    if(!r) return $('#detail-card') && ($('#detail-card').innerHTML = '<div class="muted">Recipe not found</div>');
    const html = `<article style="background:#fff;border:1px solid var(--border);border-radius:18px;box-shadow:var(--shadow);overflow:hidden">
      <header style="position:relative"><img src="${r.cover}" style="width:100%;height:420px;object-fit:cover">${r.video?`<video src="${r.video}" controls style="width:100%;display:block"></video>`:''}</header>
      <section style="padding:18px 18px 6px 18px"><h2 style="margin:0">${escape(r.title)}</h2><div class="muted small">by ${escape(r.creatorName)} • ${timeAgo(r.createdAt)} • ${escape(r.cat||'')}</div><p style="margin-top:12px">${escape(r.desc)}</p>
        <div style="display:flex;gap:20px;margin-top:12px;flex-wrap:wrap"><div><strong>Prep:</strong> ${escape(r.prep||'—')}</div><div><strong>Serves:</strong> ${escape(r.serves||'—')}</div></div>
      </section>
      <hr style="margin:12px 0;border:none;border-top:1px solid var(--border)">
      <section style="display:flex;gap:28px;flex-wrap:wrap;padding:0 18px 18px 18px">
        <div style="flex:1;min-width:260px"><h4>Ingredients</h4><ul>${(r.ingredients||[]).map(i=>`<li>${escape(i.qty || '')} ${escape(i.name || '')}</li>`).join('')}</ul></div>
        <div style="flex:2;min-width:300px"><h4>Instructions</h4><ol class="steps-list">${(r.steps||[]).map(s=>{
          const hasImg = s.media && s.media.startsWith('data:image');
          const hasVid = s.media && s.media.startsWith('data:video');
          const mediaHtml = hasImg ? `<img class=\"steps-media\" src=\"${s.media}\" alt=\"step\">` : (hasVid ? `<video class=\"steps-media\" src=\"${s.media}\" controls></video>` : '');
          return `<li><p>${escape(s.text)}</p>${mediaHtml}</li>`;
        }).join('')}</ol></div>
      </section>
      <footer style="padding:12px 18px;display:flex;gap:12px;flex-wrap:wrap"><button class="btn btn-primary heart-detail" data-id="${r.id}">${(r.reacts && r.reacts.length)?'❤':'♡'}</button><button class="btn btn-ghost save-detail" data-id="${r.id}">Save to favorites</button><button class="btn btn-ghost share-detail" data-id="${r.id}">Share</button></footer>
    </article>`;
    $('#detail-card').innerHTML = html;
    document.querySelector('.heart-detail') && document.querySelector('.heart-detail').addEventListener('click', ()=> { toggleReact(r.id); renderRecipeDetail(id); });
    document.querySelector('.save-detail') && document.querySelector('.save-detail').addEventListener('click', ()=> { toggleFavorite(r.id); alert('Saved to favorites'); });
    document.querySelector('.share-detail') && document.querySelector('.share-detail').addEventListener('click', ()=> shareRecipe(r.id));
  }

  /* --------------- PROFILE --------------- */
  function initProfilePage(){
    seed(); initNav(); renderProfileCard();
    const sess = currentUser(); if(!sess) return location.href='index.html';
    $('#profile-form').onsubmit = saveProfile;
    displayMyPosts(); displayFavs();
    $('#p-name').value = sess.name || ''; $('#p-email').value = sess.email || '';
    // Fill hero info
    const users = read(LS.users, []); const me = users.find(u=>u.id===sess.id) || sess;
    const initials = (me.name||'U').trim()[0] || 'U';
    const avatarSlot = document.getElementById('profile-avatar-slot'); if(avatarSlot){ avatarSlot.textContent = initials; if(me.avatar){ avatarSlot.innerHTML = '<img src="'+me.avatar+'" style="width:100%;height:100%;object-fit:cover;border-radius:50%">'; } }
    const pn = document.getElementById('profile-name'); if(pn) pn.textContent = me.name || 'User';
    const pu = document.getElementById('profile-username'); if(pu) pu.textContent = '@' + (me.username||'user');
    const coverWrap = document.querySelector('.profile-cover'); if(coverWrap){ coverWrap.innerHTML = me.cover ? '<img src="'+me.cover+'">' : coverWrap.innerHTML; }
    // Cover change button
    const btnCover = document.getElementById('btn-cover'); const pCover = document.getElementById('p-cover');
    if(btnCover && pCover){ btnCover.onclick = ()=> pCover.click(); pCover.onchange = async ()=> { const f = pCover.files[0]; if(!f) return; const users2 = read(LS.users, []); const idx2 = users2.findIndex(u=>u.id===me.id); if(idx2===-1) return; users2[idx2].cover = await readFileAsDataURL(f); write(LS.users, users2); write(LS.session, users2[idx2]); if(coverWrap) coverWrap.innerHTML = '<img src="'+users2[idx2].cover+'">'; }; }
    // Tabs behavior
    document.querySelectorAll('.p-tab').forEach(btn=> btn.addEventListener('click', ()=>{
      document.querySelectorAll('.p-tab').forEach(b=> b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      document.querySelectorAll('.p-panel').forEach(p=> p.classList.remove('active'));
      const panel = document.getElementById('tab-'+tab); if(panel) panel.classList.add('active');
    }));
  }

  async function saveProfile(e){
    e.preventDefault();
    const sess = currentUser(); if(!sess) return;
    const users = read(LS.users, []); const idx = users.findIndex(u=>u.id===sess.id); if(idx===-1) return;
    users[idx].name = $('#p-name').value.trim(); users[idx].email = $('#p-email').value.trim();
    const file = $('#p-avatar').files[0]; if(file) users[idx].avatar = await readFileAsDataURL(file);
    const coverFile = ($('#p-cover-edit') && $('#p-cover-edit').files && $('#p-cover-edit').files[0]) ? $('#p-cover-edit').files[0] : null;
    if(coverFile){ try{ users[idx].cover = await readFileAsDataURL(coverFile); }catch(_){} }
    write(LS.users, users); write(LS.session, users[idx]); renderProfileCard(); alert('Profile saved'); displayMyPosts(); displayFavs();
    // Update hero visuals if present
    const coverWrap = document.querySelector('.profile-cover'); if(coverWrap && users[idx].cover){ coverWrap.innerHTML = '<img src="'+users[idx].cover+'">'; }
    const avatarSlot = document.getElementById('profile-avatar-slot'); if(avatarSlot && users[idx].avatar){ avatarSlot.innerHTML = '<img src="'+users[idx].avatar+'" style="width:100%;height:100%;object-fit:cover;border-radius:50%">'; }
  }

  function displayMyPosts(){
    const sess = currentUser(); if(!sess) return;
    const posts = read(LS.approved, []).filter(r=>r.creatorId===sess.id).reverse();
    const c = $('#myposts'); if(!c) return; c.innerHTML = posts.length ? posts.map(r=>postCardHtml(r)).join('') : '<div class="muted">No published posts</div>';
  }

  function displayFavs(){
    const sess = currentUser(); if(!sess) return;
    const users = read(LS.users, []); const me = users.find(u=>u.id===sess.id) || sess;
    const favSet = new Set((me.favorites||[]));
    const favs = read(LS.approved, []).filter(r=> favSet.has(r.id)).reverse();
    const c = $('#fav-grid'); if(!c) return; c.innerHTML = favs.length ? favs.map(r=>postCardHtml(r)).join('') : '<div class="muted">No favorites yet</div>';
  }

  /* --------------- ADMIN --------------- */
  function initAdminPage(){
    seed(); if(!requireAdminRedirect()) return; initNav(); renderProfileCard(); renderQueue();
  }

  function renderQueue(){
    // Migration: move any users with status 'pending' in main users list to pending queue
    try {
      const usersAll = read(LS.users, []);
      const pendingInUsers = usersAll.filter(u=>u.status==='pending');
      if(pendingInUsers.length){
        let pendUsers = read(LS.pendingUsers, []);
        // avoid duplicates by username
        const existingUsernames = new Set(pendUsers.map(u=>u.username));
        pendingInUsers.forEach(u=>{ if(!existingUsernames.has(u.username)) pendUsers.push(u); });
        // remove from main users list
        const remainingUsers = usersAll.filter(u=>u.status!=='pending');
        write(LS.pendingUsers, pendUsers);
        write(LS.users, remainingUsers);
      }
    } catch(e){}

    const pendingUsers = read(LS.pendingUsers, []); const pu = $('#pending-users'); if(!pu) return;
    pu.innerHTML = pendingUsers.length ? pendingUsers.map(u=>`<div class="card"><div style="padding:12px"><strong>${escape(u.name)}</strong><div class="muted small">${escape(u.username)} • ${escape(u.email)}</div></div><div style="display:flex;gap:8px;padding:12px"><button class="btn btn-primary approve-user" data-id="${u.id}">Approve</button><button class="btn btn-ghost deny-user" data-id="${u.id}">Deny</button></div></div>`).join('') : '<div class="muted">No pending accounts</div>';
    pu.querySelectorAll && pu.querySelectorAll('.approve-user').forEach(b=> b.onclick = ()=> { approveUser(b.dataset.id); renderQueue(); });
    pu.querySelectorAll && pu.querySelectorAll('.deny-user').forEach(b=> b.onclick = ()=> { denyUser(b.dataset.id); renderQueue(); });

    const pending = read(LS.pendingRecipes, []); const q = $('#queue-grid'); if(!q) return;
    q.innerHTML = pending.length ? pending.map(r=>`<div class="card">${postCardHtml(r)}<div style="display:flex;gap:8px;padding:12px"><button class="btn btn-primary approve-rec" data-id="${r.id}">Approve</button><button class="btn btn-ghost deny-rec" data-id="${r.id}">Deny</button></div></div>`).join('') : '<div class="muted">No pending recipes</div>';
    q.querySelectorAll && q.querySelectorAll('.approve-rec').forEach(b=> b.onclick = ()=> { approveRecipe(b.dataset.id); renderQueue(); });
    q.querySelectorAll && q.querySelectorAll('.deny-rec').forEach(b=> b.onclick = ()=> { denyRecipe(b.dataset.id); renderQueue(); });
  }

  function approveUser(uid){
    let pending = read(LS.pendingUsers, []); const idx = pending.findIndex(u=>u.id===uid); if(idx===-1) return;
    const user = pending.splice(idx,1)[0]; write(LS.pendingUsers, pending);
    const users = read(LS.users, []);
    // prevent duplicates by username
    const existsIdx = users.findIndex(u=>u.username===user.username);
    const approvedUser = {...user, status:'approved'};
    if(existsIdx>-1) users[existsIdx] = approvedUser; else users.push(approvedUser);
    write(LS.users, users);
    alert(`${user.username} approved`);
  }
  function denyUser(uid){ let pending = read(LS.pendingUsers, []); pending = pending.filter(u=>u.id!==uid); write(LS.pendingUsers, pending); alert('User removed'); }

  function approveRecipe(rid){
    let pending = read(LS.pendingRecipes, []); const idx = pending.findIndex(r=>r.id===rid); if(idx===-1) return;
    const rec = pending.splice(idx,1)[0]; rec.status='approved';
    const app = read(LS.approved, []); app.push(rec); write(LS.approved, app); write(LS.pendingRecipes, pending);
    alert('Recipe approved');
  }
  function denyRecipe(rid){ let pending = read(LS.pendingRecipes, []); pending = pending.filter(r=>r.id!==rid); write(LS.pendingRecipes, pending); alert('Recipe denied'); }

  /* --------------- ACTIONS --------------- */
  function toggleReact(rid){
    const sess = currentUser(); if(!sess){ alert('Sign in'); location.href='index.html'; return; }
    const app = read(LS.approved, []); const idx = app.findIndex(r=>r.id===rid); if(idx===-1) return;
    app[idx].reacts = app[idx].reacts || [];
    if(app[idx].reacts.includes(sess.id)) app[idx].reacts = app[idx].reacts.filter(x=>x!==sess.id); else app[idx].reacts.push(sess.id);
    write(LS.approved, app);
  }

  function toggleFavorite(rid){
    const sess = currentUser(); if(!sess){ alert('Sign in'); location.href='index.html'; return; }
    const users = read(LS.users, []); const idx = users.findIndex(u=>u.id===sess.id);
    users[idx].favorites = users[idx].favorites || [];
    if(users[idx].favorites.includes(rid)) users[idx].favorites = users[idx].favorites.filter(x=>x!==rid); else users[idx].favorites.push(rid);
    write(LS.users, users); write(LS.session, users[idx]);
    renderProfileCard();
    // If we're on profile page, refresh favorites grid immediately
    if(document.getElementById('fav-grid')) displayFavs();
  }

  /* --------------- UTIL --------------- */
  function readFileAsDataURL(file){ return new Promise((res,rej)=>{ if(!file) return res(''); const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.onerror=rej; fr.readAsDataURL(file); }); }
  function escape(s){ return String(s||'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function timeAgo(ts){ if(!ts) return ''; const d=Math.floor((Date.now()-ts)/1000); if(d<60) return d+'s'; if(d<3600) return Math.floor(d/60)+'m'; if(d<86400) return Math.floor(d/3600)+'h'; return Math.floor(d/86400)+'d'; }
  function capitalize(s){ return s && s[0].toUpperCase()+s.slice(1); }

  // expose APIs
  seed();
  return {
    initAuthPage, initNav, renderHome, initAddRecipePage, initRecipeDetailPage, initProfilePage, initAdminPage,
    requireAuthRedirect, requireAdminRedirect, currentUser, toggleReact, toggleFavorite
  };
})();
