import io, os, re, sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(BASE + '/deploy/lux.html', encoding='utf-8').read()
extra_css = open(BASE + '/build2/extra.css', encoding='utf-8').read()
slider_js = open(BASE + '/build2/slider.js', encoding='utf-8').read()
portrait_js = open(BASE + '/build2/portrait_card.js', encoding='utf-8').read()

def rep(old, new, count=1):
    global src
    assert src.count(old) == count, 'expected %d of %r, found %d' % (count, old[:60], src.count(old))
    src = src.replace(old, new)

src = src.replace('255,90,43','248,184,0')

# ---------- 0. the organisations wall ----------
start = src.index('<div class="logos fade">')
end = src.index('</section>', start) + len('</section>')
_wall = open(BASE + '/build2/orgs_wall.html', encoding='utf-8').read()
_spans = re.findall(r'<span.*?</span>', _wall, re.S)
_tail = _wall[_wall.rindex('</span>')+len('</span>'):]
_r1, _r2 = _spans[:8], _spans[8:16]
_marq = ('<div class="marq fade"><div class="track">' + ''.join(_r1) + ''.join(_r1) + '</div></div>\n      '
         '<div class="marq rev fade"><div class="track">' + ''.join(_r2) + ''.join(_r2) + '</div></div>\n      ' + _tail.strip())
src = src[:start] + _marq + src[end:]


src = src.replace('assets/photos/portrait-cut.png','assets/photos/portrait-frame.png')


# ---------- 0c. timeline: sticky heading + scroll-drawn line ----------
src = src.replace('<div><h2 class="big rv" data-k="s3t">From', '<div class="tlsticky"><h2 class="big rv" data-k="s3t">From',1)
src = src.replace('</body>', """<script>
(function(){var tl=document.querySelector('#track .tl');if(!tl)return;
 var rm=matchMedia('(prefers-reduced-motion: reduce)');
 function paint(){if(rm.matches){tl.style.setProperty('--p','1');return;}
  var r=tl.getBoundingClientRect(),vh=innerHeight;
  var p=(vh*0.75-r.top)/Math.max(1,r.height);
  tl.style.setProperty('--p',Math.max(0,Math.min(1,p)).toFixed(3));}
 addEventListener('scroll',paint,{passive:true});addEventListener('resize',paint);paint();
})();
</script>
<script>
(function(){var rows=[].slice.call(document.querySelectorAll('.tl .row'));
 if(!('IntersectionObserver' in window)){rows.forEach(function(r){r.classList.add('in')});return;}
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -12% 0px'});
 rows.forEach(function(r){io.observe(r)});})();
</script>
</body>""",1)


# ---------- 0d. navbar rebuilt ----------
src = src.replace('<a class="brand lockup" href="#top" aria-label="Mahmoud Abo Gabal"><span class="lk">Mahmoud Abo Gabal</span><i class="lk-dot"></i></a>',
 '<a class="brand lockup" href="#top" aria-label="Mahmoud Abo Gabal"><span class="lk">Mahmoud Abo Gabal</span><span class="nk-sub">Professional trainer</span></a>',1)
src = src.replace('<a class="langpill" href="#" aria-label="Language">العربية</a>',
 '<a class="langpill" href="#" aria-label="Language"><b class="on">EN</b><i></i><b>AR</b></a>',1)
src = src.replace('</body>', """<script>
(function(){var h=document.querySelector('header');if(!h)return;
 function u(){h.classList.toggle('scrolled',scrollY>24);}
 addEventListener('scroll',u,{passive:true});u();
 var nav=h.querySelector('nav'),links=[].slice.call(nav.querySelectorAll('a'));
 var secs=links.map(function(a){return document.querySelector(a.getAttribute('href'))});
 function cur(){var y=scrollY+innerHeight*0.3,k=-1;secs.forEach(function(s,i){if(s&&s.offsetTop<=y)k=i});
  links.forEach(function(a,i){a.classList.toggle('cur',i===k)})}
 addEventListener('scroll',cur,{passive:true});cur();})();
</script>
</body>""",1)


src = re.sub(r'<a class="brand lockup".*?</a>',
 '<a class="brand lockup" href="#top" aria-label="Mahmoud Abo Gabal"><span class="lk">Mahmoud Abo Gabal</span><span class="nk-sub">Professional trainer</span></a>',
 src, count=1, flags=re.S)


# ---------- 0e. remove the unverified testimonial ----------
drop_liza = True
import re as _re
src = _re.sub(r'<article class="wslide"><p class="wq" data-k="q2".*?</article>', '', src, count=1, flags=_re.S)
src = src.replace('<b id="wnow">01</b> <span>/ 04</span>', '<b id="wnow">01</b> <span>/ 03</span>')

# ---------- 0b. fixed side index (desktop) ----------
_idx = [('about','About'),('numbers','Numbers'),('track','Track'),('programmes','Programmes'),('said','Words'),('rooms','Rooms'),('orgs','Orgs'),('contact','Contact')]
_nav = '\n'.join('<a href="#%s"><i></i><span>%s</span></a>' % (i,l) for i,l in _idx)
# side index removed at the user's request (rejected as noise)
# src = src.replace('</body>', '<nav class="sideidx" aria-label="Index">\n' + _nav + '\n</nav>\n<script>\n(function(){var a=[].slice.call(document.querySelectorAll(".sideidx a"));var t=a.map(function(x){return document.querySelector(x.getAttribute("href"))});function u(){var y=window.scrollY+window.innerHeight*0.35,k=-1;t.forEach(function(e,i){if(e&&e.offsetTop<=y)k=i});a.forEach(function(x,i){x.classList.toggle("on",i===k)})}window.addEventListener("scroll",u,{passive:true});u()})();\n</script>\n</body>')

# ---------- 1. hero: the photo becomes a displaced relief ----------
rep('<div class="portrait"><img src="assets/photos/portrait-sun.jpg" alt="Mahmoud Abo Gabal"></div>',
    '<div class="portrait" id="p3dwrap">\n'
    '    <div class="pcard" id="pcard">\n'
    '      <img src="assets/photos/portrait-sun.jpg" alt="Mahmoud Abo Gabal" width="1100" height="1100">\n'
    '      <span class="psweep" aria-hidden="true"></span>\n'
    '      <span class="pvig" aria-hidden="true"></span>\n'
    '    </div>\n'
    '  </div>')

# ---------- 2. hero stats move down into the monument ----------
rep('''      <div class="stats">
        <div><b class="pn"><span data-to="25000">25,000</span><i>+</i></b><span data-k="st1">trained</span></div>
        <div><b class="pn">8<i>+</i></b><span data-k="st2">years</span></div>
        <div><b>61.2K</b><span data-k="st3">on Instagram</span></div>
      </div>
''', '')

# ---------- 3. numbers as a monument ----------
start = src.index('<section class="sec" id="numbers"')
end = src.index('<section class="sec" id="track"')
src = src[:start] + '''<section class="sec" id="numbers" style="padding-top:0">
  <div class="wrap">
    <div class="snum"><b>02</b><i></i><span data-k="s2k">Documented numbers</span></div>
    <h2 class="big rv" data-k="s2t">The numbers are not <span class="it">decoration</span></h2>
    <div class="mrow rv">
      <div class="mnum"><b><span data-to="25000" data-dur="2800">25,000</span><i>+</i></b><span data-k="st1">trained</span></div>
      <div class="mnum"><b><span data-to="8" data-dur="2000">8</span><i>+</i></b><span data-k="st2">years</span></div>
      <div class="mnum"><b><span data-to="61.2" data-dec="1" data-dur="2400">61.2</span><i>K</i></b><span data-k="st3">on Instagram</span></div>
    </div>
    <div class="msub fade">
      <div><b><span data-to="200">200</span><i>+</i></b><p data-k="n200p">trainers through the 2024 TOT programme.</p></div>
      <div><b><span data-to="600">600</span></b><p data-k="n600p">students in summer 2025 with NTI and Career 180, 100 sessions.</p></div>
      <div><b><span data-to="3000">3,000</span><i>+</i></b><p data-k="n3kp">through the MCIT grants programme.</p></div>
    </div>
  </div>
</section>

''' + src[end:]

# ---------- 3b. the numbers sit directly under the hero ----------
start = src.index('<section class="sec" id="numbers"')
end = src.index('<section class="sec" id="track"')
block = src[start:end]
src = src[:start] + src[end:]
anchor_about = src.index('<section class="sec" id="about"')
src = src[:anchor_about] + block + src[anchor_about:]

# ---------- 4. words: one at a time, dragged ----------
start = src.index('<section class="sec" id="said"')
end = src.index('<section class="sec" id="rooms"')
src = src[:start] + '''<section class="sec" id="said" style="padding-top:0">
  <div class="wrap">
    <div class="snum"><b>06</b><i></i><span data-k="s5k">In their words</span></div>
    <h2 class="big rv" data-k="s5t">People who <span class="it">trained</span></h2>
    <div class="words" id="words" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Testimonials">
      <div class="wtrack" id="wtrack">
        <article class="wslide"><p class="wq" data-k="q1">"Before his training I struggled with severe social anxiety and thought speaking in front of an audience was nearly impossible. In a short period he got me to speak in front of over 1,000 people with total confidence."</p><div class="who" data-k="w1">Zeyad Emara · engineering student, Damanhour</div></article>
        <article class="wslide"><p class="wq" data-k="q3">"When I attended the course things started to line up in my head. Not just information. I came out with a clear route instead of moving at random."</p><div class="who" data-k="w3">Nermeen Hashem · mobile app developer</div></article>
        <article class="wslide"><p class="wq" data-k="q4">"Thank you, our teacher Mahmoud Abo Gabal, for your time, your effort, and information that made a difference for all of us."</p><div class="who" data-k="w4">Mohamed Abdou Hissan · organiser team, Innovation University</div></article>
      </div>
      <div class="wfoot">
        <div class="wcount"><b id="wnow">01</b> <span>/ 04</span></div>
        <div class="wbar"><i id="wbar"></i></div>
        <div class="wbtns"><button class="prev" type="button" aria-label="Previous">←</button><button class="next" type="button" aria-label="Next">→</button></div>
      </div>
    </div>
  </div>
</section>

''' + src[end:]

# ---------- 5. styles ----------
rep('</style>', extra_css + '\n</style>')

# ---------- 6. counters: slower, per element, reduced-motion safe ----------
old_counters = '''  /* counters */
  var counted=false;
  function runCount(){
    if(counted) return; counted=true;
    [].slice.call(document.querySelectorAll('[data-to]')).forEach(function(el){
      var to=parseFloat(el.getAttribute('data-to')), dec=parseInt(el.getAttribute('data-dec')||'0',10);
      var t0=null, dur=1400;
      function step(ts){ if(!t0) t0=ts; var p=Math.min((ts-t0)/dur,1); var e=1-Math.pow(1-p,3);
        var v=to*e; el.textContent = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
        if(p<1) requestAnimationFrame(step); }
      requestAnimationFrame(step);
    });
  }
  var panel=document.querySelector('.panel');
  if(panel){ new IntersectionObserver(function(es,o){ es.forEach(function(e){ if(e.isIntersecting){ runCount(); o.disconnect(); } }); },{threshold:.3}).observe(panel); }'''
new_counters = '''  /* counters: slow, and each number starts when it arrives */
  function countOne(el){
    var to=parseFloat(el.getAttribute('data-to')), dec=parseInt(el.getAttribute('data-dec')||'0',10);
    var dur=parseInt(el.getAttribute('data-dur')||'2200',10);
    var fmt=function(v){ return dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US'); };
    if(rm){ el.textContent = fmt(to); return; }
    var t0=null, done=false;
    function finish(){ if(done) return; done=true; el.textContent = fmt(to); }
    function step(ts){ if(done) return; if(!t0) t0=ts; var p=Math.min((ts-t0)/dur,1); var e=1-Math.pow(1-p,3);
      if(p>=1){ finish(); return; }
      el.textContent = fmt(to*e);
      requestAnimationFrame(step); }
    requestAnimationFrame(step);
    setTimeout(finish, dur + 500);
  }
  var nums=[].slice.call(document.querySelectorAll('[data-to]'));
  if(nums.length && 'IntersectionObserver' in window){
    var cio=new IntersectionObserver(function(es,o){
      es.forEach(function(e){ if(e.isIntersecting){ countOne(e.target); o.unobserve(e.target); } });
    },{threshold:.2,rootMargin:'0px 0px -8% 0px'});
    nums.forEach(function(el){ cio.observe(el); });
  } else { nums.forEach(countOne); }'''
rep(old_counters, new_counters)

# ---------- 7. new script: the relief and the words slider ----------
rep('</body>', '<script>\n' + portrait_js + '\n</script>\n'
    '<script>\n' + slider_js + '\n</script>\n</body>')

# ---------- 8. arabic keys for anything new ----------
rep('"h01": "الفهرس"};', '"h01": "الفهرس", "s2t": "الأرقام مش <span class=\\"it\\">ديكور</span>", "wdrag": "اسحب"};')


# ---------- 9. identity: gold + deep purple, outline lockup, signature, socials ----------
rep('<div class="brand"><span data-k="brand">Mahmoud Abo Gabal</span><i>.</i></div>',
    '<a class="brand lockup" href="#top" aria-label="Mahmoud Abo Gabal">'
    '<span class="lk">Mahmoud Abo Gabal</span><i class="lk-dot"></i></a>')

rep('<span data-k="f1">Mahmoud Abo Gabal \u00b7 Trainer</span>',
    '<span class="lockup-foot"><span class="lk">Mahmoud Abo Gabal</span><i class="lk-dot"></i></span>')

rep('''      <a class="btn solid" href="mailto:mahmoudhamdy7122@gmail.com">mahmoudhamdy7122@gmail.com</a>
      <a class="btn" href="tel:+201274129589">+20 127 412 9589</a>
    </div>''',
    '''      <a class="btn solid" href="mailto:mahmoudhamdy7122@gmail.com">mahmoudhamdy7122@gmail.com</a>
      <a class="btn" href="tel:+201274129589">+20 127 412 9589</a>
    </div>
    <div class="socials">
      <a href="https://www.linkedin.com/in/bugabal/" target="_blank" rel="noopener" aria-label="LinkedIn"><svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-.95 1.83-1.95 3.77-1.95 4.03 0 4.78 2.5 4.78 5.75V21h-4v-5.6c0-1.34-.02-3.06-1.9-3.06-1.9 0-2.2 1.45-2.2 2.96V21H9z"/></svg><span>LinkedIn</span></a>
      <a href="https://www.instagram.com/abogabal_career/" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/></svg><span>Instagram</span></a>
    </div>''')

# ---------- 10. the room: all seven frames, one editorial grid ----------
old_rooms = '''    <div class="rooms">
      <figure class="tall rv"><img src="assets/photos/theatre-red.jpg" alt="On stage in a theatre hall"><figcaption data-k="c2">On stage \u00b7 theatre hall</figcaption></figure>
      <figure class="small rv"><img src="assets/photos/mic.jpg" alt="With a mic, mid-session"><figcaption data-k="c3">With a mic \u00b7 mid-session</figcaption></figure>
    </div>'''
new_rooms = '''    <div class="rooms2">
      <figure class="a rv"><img src="assets/photos/rooms/hall.jpg" alt="A full hall, seen from the stage"><figcaption data-k="c1">The hall, from the stage</figcaption></figure>
      <figure class="b rv"><img src="assets/photos/rooms/volunteer.jpg" alt="Presenting a volunteering session"><figcaption data-k="c6">Volunteering session</figcaption></figure>
      <figure class="c rv"><img src="assets/photos/rooms/stage.jpg" alt="On stage under the lights"><figcaption data-k="c2">On stage \u00b7 theatre hall</figcaption></figure>
      <figure class="d rv"><img src="assets/photos/rooms/mic.jpg" alt="With a mic, mid-session"><figcaption data-k="c3">With a mic \u00b7 mid-session</figcaption></figure>
      <figure class="e rv"><img src="assets/photos/rooms/workshop.jpg" alt="A workshop in front of the screen"><figcaption data-k="c5">Workshop \u00b7 in front of the screen</figcaption></figure>
      <figure class="f rv"><img src="assets/photos/rooms/freelance.jpg" alt="A freelancing session"><figcaption data-k="c4">Freelancing session</figcaption></figure>
      <figure class="g rv"><img src="assets/photos/rooms/white.jpg" alt="Speaking beside a flip chart"><figcaption data-k="c7">Workshop \u00b7 flip chart</figcaption></figure>
    </div>'''
rep(old_rooms, new_rooms)

# ---------- 11. the portrait: head shot in About, cut-out at the close ----------
rep('''      <figure class="fade plx" style="margin:0;border-radius:20px;overflow:hidden;border:1px solid var(--line)">
        <img src="assets/photos/hall-dark.jpg" alt="The hall from the back" style="width:100%;height:100%;object-fit:cover;min-height:340px">
      </figure>''',
    '''      <figure class="fade pshot"><img src="assets/photos/mic.jpg" alt="Mahmoud Abo Gabal speaking with a mic"></figure>''')

rep('''    <h2 class="rv" data-k="ct">Let it <span class="it">happen</span></h2>''',
    '''    <div class="close">
    <div>
    <h2 class="rv" data-k="ct">Let it <span class="it">happen</span></h2>''')
rep('''<span>Instagram</span></a>
    </div>''',
    '''<span>Instagram</span></a>
    </div>
    </div>
    <figure class="pcut"><img src="assets/photos/portrait-frame.png" alt="Mahmoud Abo Gabal"></figure>
    </div>''')

open(BASE + '/deploy/index.html', 'w', encoding='utf-8').write(src)
print('index.html written:', len(src), 'bytes')

# ---------- 12-14. nav cleanup, contact availability line, section numbers ----------
_p = BASE + '/deploy/index.html'
_src = open(_p, encoding='utf-8').read()

_a = '''  <div class="hgroup">
    <span class="badge"><span class="dot"></span><span data-k="avail">Available for 2026 programmes</span></span>
    <a class="langpill" href="#" aria-label="Language"><b class="on">EN</b><i></i><b>AR</b></a>
    <div class="mnav">'''
_b = '''  <div class="hgroup">
    <div class="mnav">'''
assert _a in _src, 'header block not found'
_src = _src.replace(_a, _b)

_a2 = '''    </div>
    </div>
    <figure class="pcut">'''
_b2 = '''    </div>
    <p class="availnote">Available for 2026 programmes</p>
    </div>
    <figure class="pcut">'''
assert _a2 in _src, 'contact block not found'
_src = _src.replace(_a2, _b2, 1)

_src = _re.sub(r"\n  var AR = \{.*?\};\n", "\n", _src, count=1, flags=_re.S)
_src = _re.sub(r"  var els = \[\]\.slice\.call\(document\.querySelectorAll\('\[data-k\]'\)\);\n.*?  document\.addEventListener\('click', function\(e\)\{\n    var t = e\.target;\n    if\(!t \|\| !t\.closest\) return;\n",
  "  document.addEventListener('click', function(e){\n    var t = e.target;\n    if(!t || !t.closest) return;\n", _src, count=1, flags=_re.S)
_src = _src.replace("""    if(t.closest('.langpill')){ e.preventDefault();
      apply(document.documentElement.lang === 'ar' ? 'en' : 'ar'); return; }
""", "")
_src = _src.replace('<div class="snum"><b>02</b><i></i><span data-k="s1k">About</span></div>',
                    '<div class="snum"><b>03</b><i></i><span data-k="s1k">About</span></div>')
assert 'var AR =' not in _src, 'AR dict still present'
assert 'class="badge"' not in _src, 'badge still present'
assert 'class="langpill"' not in _src, 'toggle still present'
assert 'apply(' not in _src, 'apply() still referenced'
open(_p, 'w', encoding='utf-8').write(_src)
print('post pass written:', len(_src))

# ---------- 15. hero: video-intro stage ----------
_hstage = '''<section class="hero hstage" id="top">
  <div class="hglow" aria-hidden="true"></div>
  <canvas class="hcanvas" aria-hidden="true"></canvas>
  <p class="heye">Trainer &middot; Egypt &middot; Since 2017</p>
  <h1 class="hname"><span class="l1">Mahmoud</span><span class="l2">Abo Gabal</span></h1>
  <figure class="hfig"><img src="assets/photos/portrait-frame.png" srcset="assets/photos/portrait-frame.png 1x, assets/photos/portrait-frame@2x.png 2x" data-hires="assets/photos/portrait-frame@2x.png" alt="Mahmoud Abo Gabal" width="634" height="929"></figure>
  <div class="scrollcue"><i></i><span>Scroll</span></div>
</section>'''
_src = _re.sub(r'<section class="hero">.*?</section>', _hstage, _src, count=1, flags=_re.S)
assert 'hstage' in _src, 'hero not replaced'

_hfit = '''<script>
(function(){var n=document.querySelector('.hstage .hname');if(!n)return;
 var lines=[].slice.call(n.children), i=0;
 /* split each line into letters so they can arrive one after another */
 lines.forEach(function(line){
  var t=line.textContent, html='';
  for(var k=0;k<t.length;k++){
   var ch=t.charAt(k);
   html += ch===' ' ? '<span class="lt sp"> </span>' : '<span class="lt" style="--i:'+(i++)+'">'+ch+'</span>';
  }
  line.innerHTML=html;
 });
 function fit(){var w=innerWidth*(innerWidth<900?0.92:0.94);
  var hero=document.querySelector('.hstage'), eye=document.querySelector('.hstage .heye');
  var top=0, bot=innerHeight;
  if(hero){bot=hero.getBoundingClientRect().height-28;}
  if(eye){top=eye.getBoundingClientRect().bottom+14;}
  var maxFS=(bot-top)/1.78;
  var capped=false;
  lines.forEach(function(el){el.style.fontSize='100px';
   var cw=el.getBoundingClientRect().width; if(cw>0){
    var byW=100*w/cw, fs=Math.min(byW,maxFS);
    if(fs<byW-0.5) capped=true;
    el.style.fontSize=fs.toFixed(2)+'px';}});
  n.style.top = capped ? (((top+bot)/2) + (maxFS*0.04)).toFixed(1)+'px' : '50%';
  n.style.lineHeight = capped ? '0.74' : '';}
 fit(); addEventListener('resize',fit); addEventListener('orientationchange',fit);
 if(document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

 var rm=window.matchMedia('(prefers-reduced-motion: reduce)');
 if(rm.matches) return;                       /* static hero, nothing runs */
 if(document.documentElement.classList.contains('h3d')) return;  /* the three stage owns the motion */
 var hero=document.querySelector('.hstage'), fig=document.querySelector('.hstage .hfig');
 if(!hero||!fig) return;
 var nameTx=0,nameTy=0,figTx=0,figTy=0;        /* current */
 var tNameTx=0,tNameTy=0,tFigTx=0,tFigTy=0;    /* target */
 var raf=null, visible=true;
 function paint(){
  raf=null;
  nameTx+=(tNameTx-nameTx)*0.14; nameTy+=(tNameTy-nameTy)*0.14;
  figTx+=(tFigTx-figTx)*0.14;    figTy+=(tFigTy-figTy)*0.14;
  n.style.transform='translateY(calc(-50% + '+nameTy.toFixed(2)+'px)) translateX('+nameTx.toFixed(2)+'px)';
  fig.style.transform='translateX(calc(-50% + '+figTx.toFixed(2)+'px)) translateY('+figTy.toFixed(2)+'px)';
  if(Math.abs(tNameTy-nameTy)>0.05||Math.abs(tNameTx-nameTx)>0.05||
     Math.abs(tFigTy-figTy)>0.05||Math.abs(tFigTx-figTx)>0.05){ if(!raf) raf=requestAnimationFrame(paint); }
 }
 function kick(){ if(!raf) raf=requestAnimationFrame(paint); }
 function onScroll(){
  if(!visible) return;
  var y=Math.min(window.pageYOffset||document.documentElement.scrollTop||0,600);
  tNameTy=y*0.07;                 /* the name lags the photo by 7% of the scroll */
  kick();
 }
 function onMove(e){
  if(!visible) return;
  var r=hero.getBoundingClientRect();
  var mx=((e.clientX-r.left)/r.width-0.5)*2, my=((e.clientY-r.top)/r.height-0.5)*2;
  tNameTx=-mx*8; tNameTy=(Math.min(window.pageYOffset||0,600)*0.07)-my*5;
  tFigTx=mx*4;   tFigTy=-my*3;
  kick();
 }
 function onLeave(){ tNameTx=0; tFigTx=0; tFigTy=0; onScroll(); }
 addEventListener('scroll',onScroll,{passive:true});
 hero.addEventListener('mousemove',onMove,{passive:true});
 hero.addEventListener('mouseleave',onLeave,{passive:true});
 if('IntersectionObserver' in window){
  new IntersectionObserver(function(es){ visible=es[0].isIntersecting; },{threshold:0}).observe(hero);
 }
 onScroll();
})();
</script>
</body>'''
_src = _src.replace('</body>', _hfit, 1)
open(_p, 'w', encoding='utf-8').write(_src)
print('hero stage written:', len(_src))

# ---------- 15b. the three stage: pre-check, preload, loader ----------
_hpre = '''<script>
(function(){try{
 var d=document.documentElement;
 if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 var c=document.createElement('canvas');
 if(!(c.getContext('webgl2')||c.getContext('webgl')))return;
 d.classList.add('h3d');
 setTimeout(function(){ if(!window.__h3dOn) d.classList.remove('h3d'); },1500);
}catch(e){}})();
</script>
<link rel="preload" as="script" href="assets/js/hero3d.min.js">
</head>'''
_src = _src.replace('</head>', _hpre, 1)
assert 'h3d' in _src, 'pre-check not injected'

_hload = '''<script>
(function(){var d=document.documentElement;
 if(!d.classList.contains('h3d'))return;
 function off(){d.classList.remove('h3d');}
 var s=document.createElement('script'); s.src='assets/js/hero3d.min.js'; s.async=true;
 s.onload=function(){ try{ if(window.Hero3D&&Hero3D.start) Hero3D.start(); else off(); }catch(e){ off(); } };
 s.onerror=off;
 document.head.appendChild(s);
})();
</script>
</body>'''
_src = _src.replace('</body>', _hload, 1)
assert 'hero3d.min.js' in _src, 'loader not injected'
open(_p, 'w', encoding='utf-8').write(_src)
print('three stage written:', len(_src))

# passes 16-18 disabled: counters and contact photo stay exactly as published in 71d0620

