(() => {
  const root = document.getElementById('root');
  const time = ['00:00','02:00','08:00','24:00'];
  const shots = ['spices','simmer','braise','pour'];
  const cn = document.documentElement.lang === 'zh-Hant';
  const chapters = cn ? [
    ['香料','喚醒香氣。','八角、花椒與乾辣椒經過輕炒，為高湯揭開濃郁風味的序幕。'],
    ['熬湯','細火熬湯。','牛骨與香料慢慢融入湯中，鮮甜滋味隨時間浮現。'],
    ['慢燉','時間的滋味。','牛肉經過慢火燉煮，吸收醬汁與香料的香氣。'],
    ['完成','一碗好味。','將熱湯淋在麵條與牛肉上，以青菜和蔥花點綴。']
  ] : [
    ['Gia vị','Đánh thức hương thơm.','Hoa hồi, xuyên tiêu và ớt khô được rang nhẹ, mở đầu cho vị sâu của nước dùng.'],
    ['Nước dùng','Vị ngọt từ lửa nhỏ.','Xương bò và gia vị từ từ hòa vào nước. Vị ngọt ngày càng rõ.'],
    ['Hầm thịt','Mềm qua thời gian.','Thịt bò hầm chậm đến khi mềm, thấm vị tương và thảo mộc.'],
    ['Hoàn thành','Hợp thành một tô mì.','Nước dùng nóng được chan lên mì và thịt bò, kết lại cùng rau xanh và hành thơm.']
  ];
  const clamp = n => Math.max(0,Math.min(1,n));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'); // Keep user-controlled video enabled; only soften text/transition motion.
  function mount() {
    const section=root.querySelector('#story'), original=section?.querySelector('.tv-story-feature');
    if (!original || section.querySelector('.tv-film')) return !!original;
    const oldTimeline=section.querySelector('.tv-timeline');
    const film=document.createElement('div');
    film.className='tv-film';
    film.innerHTML='<div class="tv-film-stage"><div class="tv-film-media" aria-hidden="true"></div><div class="tv-film-shade"></div><div class="tv-film-top"><span> TASTEVERSE / 24H </span><span class="tv-film-index"></span></div><div class="tv-film-copy"><div class="tv-film-time"></div><div class="tv-film-kicker"></div><h3></h3><p></p></div><div class="tv-film-bottom"><nav class="tv-film-nav" aria-label="'+(cn?'烹調時間':'Mốc nấu ăn')+'"></nav><div class="tv-film-controls"><span class="tv-film-hint">'+(cn?'滑動控制影片 · 點選時間播放':'Cuộn để tua · Bấm mốc để phát')+'</span><button class="tv-film-play" type="button"></button><button class="tv-film-audio" type="button" aria-pressed="false"></button></div></div></div>';
    const q=s=>film.querySelector(s), media=q('.tv-film-media'), copy=q('.tv-film-copy');
    const videos=shots.map((name,i)=>{
      const layer=document.createElement('div');layer.className='tv-film-shot';
      const img=document.createElement('img');img.src='./assets/story/'+name+'.webp?v=2';img.alt='';
      const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='none';v.poster=img.src;v.dataset.src='./assets/story/'+name+'.mp4?v=2';v.setAttribute('aria-hidden','true');
      v.addEventListener('loadeddata',()=>{v.classList.add('ready');schedule()});
      v.addEventListener('seeked',()=>schedule());layer.append(img,v);media.append(layer);
      return {v,layer};
    });
    const nav=q('.tv-film-nav'), buttons=chapters.map((c,i)=>{
      const b=document.createElement('button');b.type='button';b.innerHTML='<i></i><b>'+time[i]+'</b><span>'+c[0]+'</span>';
      b.onclick=()=>playChapter(i,true);nav.append(b);return b;
    });
    const audio=q('.tv-film-audio');
    function syncAudio(){const old=original.querySelector('.tv-sound-button');if(!old){audio.hidden=true;return}audio.hidden=false;audio.setAttribute('aria-pressed',old.getAttribute('aria-pressed')||'false');audio.innerHTML=old.innerHTML;}
    audio.onclick=()=>{original.querySelector('.tv-sound-button')?.click();requestAnimationFrame(syncAudio)};
    new MutationObserver(syncAudio).observe(original,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});syncAudio();
    original.hidden=true;if(oldTimeline)oldTimeline.hidden=true;section.classList.add('tv-film-enabled');section.append(film);
    let current=-1, frame=0, manual=null, lastSeek=0, lastProgress=-1, lastLabel="";
    const playButton=q('.tv-film-play');
    function show(i,t){
      if(i!==current){
        current=i;oldTimeline?.querySelectorAll('button')[i]?.click();const c=chapters[i];q('.tv-film-index').textContent='0'+(i+1)+' / 04';q('.tv-film-time').textContent=time[i];q('.tv-film-kicker').textContent=c[0];q('h3').textContent=c[1];q('.tv-film-copy p').textContent=c[2];
        buttons.forEach((b,j)=>b.setAttribute('aria-current',i===j?'step':'false'));
        videos.forEach((a,j)=>a.layer.classList.toggle('active',i===j));
      }
      const visible=reduce.matches?1:Math.max(.15,clamp((t-.12)/.30)*clamp((1.05-t)/.18));
      copy.style.opacity=visible;copy.style.transform=reduce.matches?'none':'translate3d(0,'+((1-visible)*16)+'px,0)';
      load(i);load(i+1);
      const v=videos[i].v;
      if(!manual && Number.isFinite(v.duration)&&v.duration>0){
        const target=clamp(t)*Math.max(0,v.duration-.05);
        if(!v.seeking&&Math.abs(v.currentTime-target)>.075&&performance.now()-lastSeek>=65){lastSeek=performance.now();v.currentTime=target;}
      }
      const progress=Math.round((i+t)*250)/1000;if(progress!==lastProgress){lastProgress=progress;nav.style.setProperty('--film-progress',String(progress));}
      setPlayLabel();
    }
    function load(i){const v=videos[i]?.v;if(v&&!v.getAttribute('src')){v.src=v.dataset.src;v.preload='auto';v.load()}}
    function setPlayLabel(){
      const playing=manual && !videos[manual.i].v.paused;
      const label=playing?(cn?'Ⅱ 暫停':'Ⅱ Tạm dừng'):(cn?'▶  播放影片':'▶  Phát video');if(label===lastLabel)return;lastLabel=label;playButton.textContent=label;
      playButton.setAttribute('aria-pressed',String(!!playing));
    }
    function stopManual(){if(manual){videos[manual.i].v.pause();manual=null;setPlayLabel()}}
    function playChapter(i,fromStart){
      if(i<0)i=0;
      const stage=q('.tv-film-stage'), distance=film.offsetHeight-stage.offsetHeight;
      stopManual();load(i);
      if(fromStart){
        const target=window.scrollY+film.getBoundingClientRect().top-parseFloat(getComputedStyle(stage).top)+(i/4)*distance+1;
        window.scrollTo({top:target,behavior:'instant'});
      }
      const v=videos[i].v;
      manual={i,y:window.scrollY};
      if(fromStart || v.ended){try{v.currentTime=0}catch{}}
      show(i,fromStart?0:(v.currentTime/(v.duration||1)));
      v.play().catch(()=>{if(manual?.i===i)setPlayLabel()});
      setPlayLabel();
    }
    playButton.onclick=()=>{
      if(manual && !videos[manual.i].v.paused){videos[manual.i].v.pause();setPlayLabel();return;}
      playChapter(current,false);
    };
    videos.forEach(({v},i)=>{
      v.addEventListener('timeupdate',()=>{if(manual?.i===i)show(i,clamp(v.currentTime/(v.duration||1)))});
      ['play','pause','ended'].forEach(name=>v.addEventListener(name,setPlayLabel));
    });
    function update(){
      frame=0;const stage=q('.tv-film-stage'), rect=film.getBoundingClientRect(), distance=film.offsetHeight-stage.offsetHeight;
      if(manual){if(Math.abs(window.scrollY-manual.y)<2){setPlayLabel();return}stopManual();}
      if(rect.bottom<0||rect.top>innerHeight*1.2)return;
      const p=clamp((parseFloat(getComputedStyle(stage).top)-rect.top)/Math.max(1,distance))*4;
      const i=Math.min(3,Math.floor(p));show(i,p-i);
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(update)}
    let idle=0;addEventListener('scroll',()=>{schedule();clearTimeout(idle);idle=setTimeout(()=>{lastSeek=0;schedule()},100)},{passive:true});addEventListener('resize',schedule,{passive:true});reduce.addEventListener?.('change',schedule);
    schedule();return true;
  }
  const observer=new MutationObserver(()=>{if(mount())observer.disconnect()});observer.observe(root,{childList:true,subtree:true});if(mount())observer.disconnect();
})();




