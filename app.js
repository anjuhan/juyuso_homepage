'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const art=window.ART, img=(id,thumb=false)=>'assets/'+id+(thumb?'-thumb':'')+'.webp';
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('juyuso-'+key))??fallback}catch{return fallback}};
const write=(key,val)=>{try{localStorage.setItem('juyuso-'+key,JSON.stringify(val))}catch{}};
let collected=new Set(read('collection',[]).filter(id=>art.some(a=>a.id===id)));
let soundOn=read('sound',false), powered=true, current='home', selected=0, timer=null, animation=0, feedbackTimer=null;
let category='전체', query='', page=0, onlyCollected=false, dialogIds=[], artIndex=0, game='menu';
let petCharacter='juhan', arcade=null, drawResultIds=[];
const nav=[['home','⌂','홈','HOME'],['characters','♙','인물','CHARACTER'],['story','▤','이야기','STORY'],['gallery','▧','앨범','GALLERY'],['games','◇','게임','EXTRA'],['profile','♧','성향표','PROFILE']];
const carts=[['story',2740,'STORY','두 사람의 이야기','#d9e9f8'],['characters',2750,'CHARACTER','인물 도감','#e4effc'],['gallery',2778,'MEMORY BOOK','커미션 앨범','#f5deeb'],['games',2743,'MINI GAMES','게임 센터','#e0ecf6'],['profile',2756,'PLAYER DATA','성향표','#e9e0f5']];
const content=$('#content');
const section=(title,eng)=>'<div class="section-title"><h2>'+title+'</h2><small>'+eng+'</small></div>';
const button=(label,cls='',attrs='')=>'<button class="pixel-btn '+cls+'" '+attrs+'>'+label+'</button>';
function beep(type='click'){if(!soundOn)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;let ctx=beep.ctx|| (beep.ctx=new AC());if(ctx.state==='suspended')ctx.resume();const o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.value=type==='win'?760:480;g.gain.setValueAtTime(.025,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.09);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.1)}catch{}}
function toast(text){const t=$('#toast');t.textContent=text;t.hidden=false;clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>t.hidden=true,2600)}
function updateCount(){const n=collected.size;$('#collectedCount').textContent=n+' / '+art.length;$('#collectionMeter').style.width=100*n/art.length+'%'}
function collect(id,quiet=false){if(collected.has(id))return false;collected.add(id);write('collection',[...collected]);updateCount();if(!quiet)toast('♥ 새로운 추억을 수집했어요!');return true}
function shuffled(items){const deck=[...items];for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}return deck}
function reward(){let choices=art.filter(a=>!collected.has(a.id));if(!choices.length){toast('이미 모든 추억을 수집했어요!');return}const a=choices[Math.floor(Math.random()*choices.length)];collect(a.id,true);beep('win');toast('새로운 추억: '+a.title);openArt(a.id,art.map(a=>a.id))}
function syncNav(){ $('#mainNav').innerHTML=nav.map(([id,icon,label],i)=>'<button class="nav-item '+(current===id?'active':'')+(selected===i?' selected':'')+'" data-go="'+id+'" '+(current===id?'aria-current="page"':'')+'><span>'+icon+'</span>'+label+'</button>').join('');$('#cartridges').innerHTML=carts.map(([id,pic,en,ko,color])=>'<button class="cartridge '+(current===id?'active':'')+'" style="--cart:'+color+'" data-go="'+id+'"><span class="cart-icon"><img src="'+img(pic,true)+'" alt=""></span><span><span class="cart-name">'+en+'</span><span class="cart-sub">'+ko+'</span></span></button>').join('')}
function stopGame(){clearInterval(timer);timer=null;cancelAnimationFrame(animation);animation=0;if(arcade)arcade.running=false;cancelPetDrag();clearTimeout(petReactionTimer);petReactionTimer=0}
function go(id,hash=true){if(!['home','characters','story','gallery','games','profile','credits'].includes(id))id='home';if(!powered)setPower(true,false);stopGame();current=id;let idx=nav.findIndex(n=>n[0]===id);if(idx>=0)selected=idx;if(id==='games')game='menu';if(hash&&location.hash!=='#'+id)history.replaceState(null,'','#'+id);syncNav();render();beep();if(hash)content.focus({preventScroll:true})}
function render(){switch(current){case 'home':home();break;case 'characters':characters();break;case 'story':story();break;case 'gallery':gallery();break;case 'games':games();break;case 'profile':profile();break;case 'credits':credits();break}}
const lines=[['주한이','왔어? 편하게 둘러보고 가.','2751'],['유리','…오빠 말고 나부터 인사해.','2752'],['주한이','농구 한 판 할래?','2742'],['유리','앨범은 소중히 봐 줘.','2741']];
let lineIndex=0;
function home(){content.innerHTML=homePetPanel()+'<div class="home-hero"><div class="hero-copy"><div class="label">◆ PRESS START</div><h1>주유소<b>♡</b></h1><p class="subtitle">주한유리소중해 · POCKET WORLD</p><p class="welcome">같은 집, 서로 다른 두 사람.<br>주한이와 유리가 사는 작은 세상에 놀러 와!</p>'+juyusoTags()+'<div class="hero-actions">'+button('게임 시작','','data-go="games"')+button('앨범 보기','secondary','data-go="gallery"')+'</div></div><div><div class="room"><img src="'+img(2746)+'" alt="도트 미니룸에 나란히 서 있는 주한이와 유리"><button class="hotspot h1" data-go="characters" data-character="juhan" aria-label="주한 프로필">♡<span class="hot-label">주한</span></button><button class="hotspot h2" data-go="characters" data-character="yuri" aria-label="유리 프로필">♡<span class="hot-label">유리</span></button><button class="hotspot h3" data-go="story" aria-label="책장, 이야기">▤<span class="hot-label">이야기</span></button><button class="hotspot h4" data-go="gallery" aria-label="액자, 앨범">▧<span class="hot-label">앨범</span></button><button class="hotspot h5" data-go="games" aria-label="별, 미니게임">★<span class="hot-label">미니게임</span></button></div><div class="room-caption">TAP THE ROOM · 방 안을 터치해 봐!</div></div></div><div class="dialogue-strip"><img id="lineImg" src="'+img(lines[lineIndex][2],true)+'" alt=""><p><b id="lineName">'+lines[lineIndex][0]+'</b><span id="lineText">'+lines[lineIndex][1]+'</span></p><button data-action="next-line" aria-label="다음 대사">▶</button></div>';}
const CHARACTER_PROFILES=[
  {
    "key": "juhan",
    "en": "AN JUHAN",
    "name": "안주한",
    "pic": 2768,
    "tags": [
      "29세",
      "193cm",
      "고등학교 체육교사",
      "호랑이"
    ],
    "intro": "평생 농구만 바라보다 열여덟 살에 재능의 한계를 마주한 전 히키코모리. 유리 덕분에 다시 세상으로 나왔으며, 지금은 동네 어르신들에게 인기 많은 체육교사이자 유리에게 장난기 넘치는 오빠.",
    "facts": [
      [
        "외모",
        "베이지빛 더티블론드, 푸른 눈, 가늘고 날렵한 눈매, 서글서글한 인상"
      ],
      [
        "성격",
        "음기 쾌남 · 불안정형에서 안정형으로. 장난이 많고 유리에게는 늘 져 주는 편."
      ],
      [
        "패션",
        "흰 셔츠 위에 파란 져지 셋업"
      ],
      [
        "호칭",
        "우리 애기, 유리야아, 율이"
      ],
      [
        "말투",
        "오예, 나이스 같은 감탄사. 덩치에 안 맞는 호들갑과 장난기. 욕설은 하지 않음."
      ],
      [
        "취미",
        "괴식 도전(민트초코 국밥 등), 아재 입맛 맛집 발굴"
      ]
    ]
  },
  {
    "key": "yuri",
    "en": "HAN YURI",
    "name": "한유리",
    "pic": 2769,
    "tags": [
      "23세",
      "163cm",
      "대학생",
      "전 아이돌 연습생",
      "흑호"
    ],
    "intro": "열두 살에 주한을 구원했던 새 여동생. 평생 꿈꿨던 아이돌 데뷔가 스폰서 요구를 거절한 뒤 취소되었다. 대학에 진학했지만 꿈을 잃고 진로를 찾아 방황한다.",
    "facts": [
      [
        "외모",
        "긴 흑발, 한쪽 눈을 가리는 앞머리, 푸른 눈, 여린 인상"
      ],
      [
        "성격",
        "음기 쾌녀 · 츤데레와 쿨데레 사이. 까칠하고 냉소적이지만 장난기가 있으며 속마음을 숨기는 편. 안정형에서 불안정형으로."
      ],
      [
        "패션",
        "스포티 Y2K, 검정 져지와 치마 셋업"
      ],
      [
        "호칭",
        "오빠, 바보, 장난스러운 매도"
      ],
      [
        "말투",
        "나른하고 애살 있으면서도 절묘하게 까칠한 말투"
      ],
      [
        "취미",
        "주한과 드라이브. 운전면허는 없고 기능시험에도 고전했던 운전치."
      ]
    ]
  }
];
function characterCard(p){return '<article class="profile-panel '+(p.key==='yuri'?'yuri':'')+'" id="'+p.key+'"><div class="portrait"><img src="'+img(p.pic)+'" alt="'+p.name+'"></div><div class="name-en">'+p.en+'</div><h3>'+p.name+'</h3><div class="tags">'+p.tags.map(t=>'<span class="tag">'+escapeHTML(t)+'</span>').join('')+'</div><p class="character-intro">'+escapeHTML(p.intro)+'</p><dl class="character-facts">'+p.facts.map(([label,value])=>'<div><dt>'+escapeHTML(label)+'</dt><dd>'+escapeHTML(value)+'</dd></div>').join('')+'</dl></article>'}
function characters(){content.innerHTML=section('캐릭터 도감','CHARACTER DATA')+'<div class="character-heading"><h3>오빠 좀 도와줘!</h3><span class="label">MAIN STORY</span></div><div class="profile-grid character-grid">'+CHARACTER_PROFILES.map(characterCard).join('')+'</div><div class="relationship"><img src="'+img(2740,true)+'" alt="나란히 바라보는 두 사람"><div><h3>주한유리소중해♡</h3><p>부모님의 재혼으로 만난 의붓남매. 꿈을 잃었던 주한을 유리가, 무대를 잃은 유리를 주한이 일으켜 세우고, 마지막에는 두 사람이 함께 서로의 상처를 봉합하는 삼단구원의 이야기.</p>'+juyusoTags()+'</div></div><div class="character-heading turnover-heading"><h3>턴오버</h3><span class="label">IF · TURNOVER</span></div><div class="profile-grid character-grid turnover-profiles"><article class="profile-panel"><h3>안주한</h3><div class="tags"><span class="tag">25세</span><span class="tag">국가대표 파워포워드</span></div><p>농구를 포기하지 않고 꿈을 이루었으나 결과와 자신의 실력에 대한 불안, 우울과 번아웃으로 힘겨운 삶을 살아간다. 무채색 패션과 검정 져지. 유리는 고등학생 시절 첫사랑이자 재혼으로 다시 만난 의붓동생.</p></article><article class="profile-panel yuri"><h3>한유리</h3><div class="tags"><span class="tag">23세</span><span class="tag">전 아이돌 연습생</span></div><p>스폰서 요구를 거절해 데뷔가 취소되고 꿈을 잃었다. 주한의 이별 통보 후 자기파괴적인 만남을 이어 가다가 부모님의 재혼으로 주한과 가족이 된다. 주한의 경기를 분석해 독려하며 서로에게 과도하게 의존한다.</p></article></div><p class="turnover-caution">턴오버는 꿈의 좌절, 우울, 자기파괴적인 관계와 비극을 다루는 별개의 세계선입니다.</p>'+button('턴오버 이야기 읽기','secondary','data-go="story" data-open-route="turnover"')+imagePrompts()}
const MAIN_CHAPTERS=[
  [
    "PROLOGUE",
    "잿빛의 열여덟, 빛나던 열두 살",
    "평생 농구만 바라보았던 안주한은 열여덟 살에 재능의 벽에 부딪혔다. 부모님의 이혼과 방치까지 겹쳐 등교를 거부하고 방에 틀어박혔다. 아버지의 재혼으로 열두 살 한유리가 새 여동생이 되어 찾아온다.",
    2740
  ],
  [
    "RESCUE 01 · 유리 → 주한",
    "다시 세상으로",
    "언젠가 오빠처럼 멋진 사람에게 시집가겠다고 말하던 어린 유리. 자신을 믿고 바라봐 주는 작은 존재에게 더 이상 부끄러운 모습을 보이고 싶지 않았던 주한은 방 밖으로 나온다. 농구선수의 꿈을 내려놓고 공부해 체대에 진학한 뒤 고등학교 체육교사가 된다.",
    2753
  ],
  [
    "CHAPTER 02",
    "사라진 무대",
    "유리는 아이돌 연습생으로 오랫동안 데뷔를 꿈꿨다. 그러나 스폰서 요구를 거절하자 데뷔가 취소된다. 자신의 의지로 포기한 꿈도, 노력으로 극복할 수 있는 좌절도 아니었다. 대학에 진학했지만 삶의 목표였던 무대를 잃고 진로와 열등감 사이에서 방황한다.",
    2769
  ],
  [
    "RESCUE 02 · 주한 → 유리",
    "이제는 내가 너를",
    "스물셋이 된 유리가 괜찮은 척하며 속으로 무너지는 모습을 본 스물아홉의 주한은 과거의 자신을 떠올린다. 어린 유리가 그를 일으켜 세웠듯, 이제는 주한이 유리의 손을 잡아 줄 차례다. 꿈을 이루지 못했다고 해서 유리의 삶까지 실패한 것은 아니라는 것을 함께 확인해 나간다.",
    2768
  ],
  [
    "RESCUE 03 · 주한 ↔ 유리",
    "서로의 상처를 봉합하는 일",
    "한 번씩 구원했다고 모든 상처가 사라진 것은 아니다. 두 사람은 각자 놓아야 했던 꿈과 아직 남은 미련을 함께 마주하며, 성취와 무관하게 서로를 존중한다. 일방적인 구원을 넘어 서로의 삶을 지지하는 관계가 되어 마침내 세 번째 구원을 완성한다.",
    2746
  ],
  [
    "EPILOGUE",
    "평범하고 소중한 내일",
    "꿈을 이루지 못한 과거와 별개로 두 사람은 각자의 삶을 살아간다. 서로의 행복을 응원하며 가족을 이루고, 딸 안주희와 함께 평범하고 소중한 일상을 꾸리는 해피엔딩이다.",
    2805
  ]
];
const TURNOVER_CHAPTERS=[
  [
    "PROLOGUE",
    "코트에서 시작된 첫사랑",
    "이 세계선에서 안주한과 한유리는 고등학생 시절 처음 만난다. 아직 가족이 아니었던 두 사람은 서로의 첫사랑이 되어 연인으로 지낸다. 주한은 본편과 달리 농구를 끝까지 놓지 않는다.",
    3055
  ],
  [
    "CHAPTER 01",
    "끝내 서지 못한 무대",
    "턴오버의 유리 역시 아이돌 연습생이었다. 오랫동안 꿈꾼 데뷔를 앞두고 스폰서 요구를 거절하면서 데뷔가 취소된다. 평생 바라본 미래가 무너진 유리는 꿈을 잃은 채 방황한다.",
    2749
  ],
  [
    "CHAPTER 02",
    "끝내 원하지 않았던 이별",
    "유리는 주한과 헤어지고 싶지 않았지만, 주한으로부터 이별을 통보받으면서 두 사람의 연애가 끝난다. 이별은 부모님의 재혼보다 먼저 일어난다. 유리는 쉽게 마음을 정리하지 못한다.",
    3288
  ],
  [
    "CHAPTER 03",
    "잃어버린 방향",
    "꿈과 첫사랑을 잃은 유리는 틴더를 통해 자기파괴적인 만남을 이어 가며 살아간다. 자신의 결핍과 상실감을 제대로 마주하지 못한 채 방황하는 시간이다.",
    3278
  ],
  [
    "CHAPTER 04",
    "다시 만난, 가족이라는 이름",
    "부모님의 재혼으로 전 연인이었던 두 사람은 뒤늦게 의붓남매가 된다. 헤어진 첫사랑이 이제는 가족이 되어 다시 삶에 들어온다. 두 사람이 끊어 내지 못한 감정과 미련이 더욱 복잡하게 얽힌다.",
    3289
  ],
  [
    "CHAPTER 05",
    "꿈을 이루었지만",
    "스물다섯의 주한은 국가대표 파워포워드가 되었으나 실력에 대한 불안과 우울, 번아웃에 시달린다. 스물셋의 유리는 그의 경기를 분석하고 독려하면서도 자신의 상처를 돌보지 못한다. 서로에게 의지하지만 서로를 온전히 구하지 못하는 공의존 관계로 기울어 간다.",
    2997
  ],
  [
    "EPILOGUE",
    "성취와 행복은 같은 말이 아니다",
    "본편에서는 꿈을 놓았던 주한과 유리가 서로의 상처를 봉합한다. 턴오버에서는 국가대표가 된 주한조차 행복을 손에 넣지 못하고, 두 사람의 관계는 비극으로 향한다. 어느 직업과 인생도 성공과 실패로 서열화할 수 없으며, 꿈을 이룬 것만으로 행복이 보장되지는 않는다.",
    3290
  ]
];
let storyRoute='main',storyIndex=0;
function storyChapters(){return storyRoute==='turnover'?TURNOVER_CHAPTERS:MAIN_CHAPTERS}
function story(){
  const chapters=storyChapters(),c=chapters[storyIndex],main=storyRoute==='main';
  content.innerHTML=section('두 사람의 이야기','STORY MODE')+
  '<div class="route-tabs" aria-label="세계선 선택">'+button('본편 · 삼단구원',main?'':'secondary','data-route="main" aria-pressed="'+main+'"')+button('TURNOVER',main?'secondary':'','data-route="turnover" aria-pressed="'+(!main)+'"')+'</div>'+
  '<div class="route-intro '+(main?'':'turnover-intro')+'"><div class="label">'+(main?'MAIN STORY':'TURNOVER · ANOTHER WORLD')+'</div><h3>'+(main?'서로를 세 번 구원하는 이야기':'꿈을 이루었다면, 행복했을까?')+'</h3><p>'+(main?'한 번은 유리가 주한을, 한 번은 주한이 유리를. 마지막에는 두 사람이 함께 서로를 구원한다.':'농구를 포기한 본편과 꿈을 이룬 턴오버. 고등학생 시절 첫사랑이었던 두 사람은 이별 뒤 부모님의 재혼으로 가족이 된다. 꿈의 성취와 행복을 대비하는 비극적 세계선.')+'</p>'+(main?'<div class="rescue-map"><span><b>01</b>유리 → 주한</span><span><b>02</b>주한 → 유리</span><span><b>03</b>주한 ↔ 유리</span></div>':'')+'</div>'+
  '<div class="story-play narrative"><div class="label">'+c[0]+' · '+(storyIndex+1)+' / '+chapters.length+'</div><div class="story-stage"><img src="'+img(c[3],true)+'" alt=""><div><h3>'+c[1]+'</h3><p>'+c[2]+'</p></div></div>'+(!main&&storyIndex===chapters.length-1?'<details class="story-spoiler"><summary>결말 스포일러 열기</summary><p>겨울 바다를 보러 가던 길에 교통사고로 유리가 사망하고, 주한은 이후 실종된다.</p></details>':'')+'<div class="choices">'+button('이전','secondary','data-action="story-prev" '+(storyIndex===0?'disabled':''))+(storyIndex===chapters.length-1?(main?button('추억 수집','pink','data-action="story-end"'):button('본편 읽기','pink','data-route="main"')):button('다음','','data-action="story-next"'))+'</div></div>'+
  '<div class="story-index"><h3>CHAPTER SELECT</h3>'+chapters.map((ch,i)=>'<button class="story-index-row '+(i===storyIndex?'active':'')+'" data-chapter="'+i+'" aria-current="'+(i===storyIndex?'step':'false')+'"><img loading="lazy" src="'+img(ch[3],true)+'" alt=""><span><small>'+ch[0]+'</small><b>'+ch[1]+'</b></span><span aria-hidden="true">▶</span></button>').join('')+'</div>';
}
function filteredArts(){return art.filter(a=>(category==='전체'||a.category===category)&&(!onlyCollected||collected.has(a.id))&&(!query||[a.title,a.category,String(a.id),a.artist].join(' ').toLowerCase().includes(query.toLowerCase())))}
function gallery(){content.innerHTML=section('커미션 앨범','MEMORY BOOK')+'<div class="gallery-tools"><input id="gallerySearch" type="search" placeholder="작품 검색" aria-label="작품 검색" value="'+escapeHTML(query)+'">'+button('추억 가챠','pink','data-action="draw"')+'<button class="pixel-btn secondary" data-action="toggle-collected" aria-pressed="'+onlyCollected+'">'+(onlyCollected?'♥ 수집만':'♡ 전체 보기')+'</button></div><div class="filter" id="filters">'+['전체','일상','SD','동물화','음식','의상','추억','만화'].map(c=>'<button class="'+(c===category?'active':'')+'" data-category="'+c+'">'+c+'</button>').join('')+'</div><div id="galleryList"></div>';renderGalleryList();$('#gallerySearch').addEventListener('input',e=>{query=e.target.value;page=0;renderGalleryList()})}
function renderGalleryList(){let all=filteredArts(), totalPages=Math.max(1,Math.ceil(all.length/12));page=Math.max(0,Math.min(page,totalPages-1));$('#galleryList').innerHTML='<p class="caption-note" style="margin:0 0 9px">'+all.length+'개 작품 · 수집 '+collected.size+'/'+art.length+'</p>'+(all.length?'<div class="gallery-grid">'+all.slice(page*12,page*12+12).map(a=>'<button class="tile" data-art="'+a.id+'" aria-label="'+escapeHTML(a.title)+' 크게 보기"><span class="image-slot"><img loading="lazy" src="'+img(a.id,true)+'" alt="'+escapeHTML(a.title)+'"></span>'+(a.pages?'<span class="comic-page-badge">'+a.pages.length+'P</span>':'')+(collected.has(a.id)?'<span class="saved-mark">♥</span>':'')+'<span class="tile-label">'+escapeHTML(a.title)+'</span></button>').join('')+'</div>':'<p class="empty">표시할 작품이 없어요.</p>')+'<div class="pager"><button data-action="prev-page" '+(page===0?'disabled':'')+' aria-label="이전 페이지">◀</button><span>'+ (page+1)+' / '+totalPages+'</span><button data-action="next-page" '+(page===totalPages-1?'disabled':'')+' aria-label="다음 페이지">▶</button></div>'}
function openArt(id,ids){dialogIds=ids?.length?ids:art.map(a=>a.id);artIndex=dialogIds.indexOf(Number(id));if(artIndex<0)return;showArt();const d=$('#artDialog');if(!d.open)d.showModal();$('.art-preview').scrollTop=0}
function showArt(){
  const a=art.find(a=>a.id===dialogIds[artIndex]);if(!a)return;
  const d=$('#artDialog'), image=$('#dialogImage'), reader=$('#comicPages'), preview=$('.art-preview'), isComic=!!a.pages;
  d.classList.toggle('comic-reading',isComic);
  $('#dialogTitle').textContent=a.title;
  image.hidden=isComic; reader.hidden=!isComic;
  if(isComic){
    image.removeAttribute('src');
    reader.innerHTML=a.pages.map((id,i)=>'<figure class="comic-page"><figcaption>'+String(i+1).padStart(2,'0')+' / '+String(a.pages.length).padStart(2,'0')+' PAGE</figcaption><img src="'+img(id)+'" alt="'+escapeHTML(a.title)+' – '+(i+1)+'페이지" decoding="async"></figure>').join('');
  }else{reader.innerHTML='';image.src=img(a.id);image.alt=a.title}
  $('#dialogCaption').textContent=a.category+(isComic?' · '+a.pages.length+'페이지':'')+' · '+(a.artist?'작가: '+a.artist:'작가명 및 출처 확인 예정')+' · 작품 '+(artIndex+1)+' / '+dialogIds.length;
  preview.scrollTop=0;
}
function cycleArt(dir){artIndex=(artIndex+dir+dialogIds.length)%dialogIds.length;showArt()}
const CATCH_ART=[2745,2748,2750,2759,2761,2772,2775,2776,2777,2778,2782,2797,2803,2806,2807,2808,3027,2977,2978,2980,2981,2983,2986,2996,3052,2999,3280,3283,3021,3022,3023,3024,3028,3040,3042,3044,3045,3046,3053,3056,3060,3061,3285,3286,3064,3066,3071,3074];
const catchPreloads=[];
function preloadCatchArt(){if(catchPreloads.length)return;for(const id of CATCH_ART){const image=new Image();image.src=img(id,true);catchPreloads.push(image)}}
function nextCatchArt(r){if(!r.catchDeck?.length){r.catchDeck=shuffled(CATCH_ART);if(r.catchDeck.at(-1)===r.catchPic&&r.catchDeck.length>1)[r.catchDeck[0],r.catchDeck[r.catchDeck.length-1]]=[r.catchDeck.at(-1),r.catchDeck[0]]}r.catchPic=r.catchDeck.pop();return r.catchPic}
const gameCards=[
['catch',2782,'호랑이를 잡아라!','20초 동안 나타나는 주유소 한 쌍을 터치!',20],
['basket',2776,'주한이의 농구교실','움직이는 바가 분홍 구간에 올 때 슛!',25],
['donut',2743,'도넛 타임어택','제한 시간 안에 주문과 같은 도넛을 선택!',25]
];
let coins=Math.max(0,Number(read('arcadeCoins',5))||0);
let bestScores=read('arcadeBest',{})||{};
const PET_IDS=['juhan','yuri'], HOUR=3600000, PET_ART={juhan:2791,yuri:2792}, PET_LEVELS=[{need:0,days:0,size:.55,title:'아기 호랑이'},{need:45,days:2,size:.70,title:'조금 자랐어요'},{need:80,days:5,size:.85,title:'튼튼 호랑이'},{need:100,days:10,size:1,title:'다 자란 호랑이'}];
const petDay=now=>new Date(now+9*HOUR).toISOString().slice(0,10);
const CARE_PATS=5, CARE_HEALTH=70;
function healthyPet(p){return p.satiety>=CARE_HEALTH&&p.mood>=CARE_HEALTH&&p.clean>=CARE_HEALTH&&!p.mess}
function resetPetCareDay(p,now=Date.now()){const date=petDay(now);if(p.careDate!==date){p.careDate=date;p.fedToday=false;p.patsToday=0;p.qualifiedToday=false}}
function evaluatePetGrowth(p,now=Date.now()){
  resetPetCareDay(p,now);
  if(!p.qualifiedToday&&p.fedToday&&p.patsToday>=CARE_PATS&&healthyPet(p)){p.qualifiedToday=true;p.careDays++}
  while(p.growthStage<PET_LEVELS.length){const next=PET_LEVELS[p.growthStage];if(p.bond<next.need||p.careDays<next.days||!healthyPet(p))break;p.growthStage++}
}
function notePetCare(p,kind,now=Date.now()){resetPetCareDay(p,now);if(kind==='feed')p.fedToday=true;if(kind==='pat')p.patsToday=Math.min(CARE_PATS,p.patsToday+1);evaluatePetGrowth(p,now)}
function petScale(p){const i=petLevel(p)-1,stage=PET_LEVELS[i],next=PET_LEVELS[i+1];if(!next)return stage.size;const bond=(p.bond-stage.need)/(next.need-stage.need),days=(p.careDays-stage.days)/(next.days-stage.days);return stage.size+(next.size-stage.size)*Math.max(0,Math.min(.98,bond,days))}

const PET_METERS=[['satiety','🍚','포만감'],['mood','♡','기분'],['clean','✦','청결']];
const petClamp=(n,min=0,max=100)=>Math.max(min,Math.min(max,n));
const petNumber=(n,fallback)=>Number.isFinite(n)?n:fallback;
const legacyPetStats=read('petStats',{juhan:Number(read('petLove',0))||0,yuri:0})||{};
const storedPetWorld=read('petWorldV2',{})||{};
function makePet(id,now=Date.now()){
  const old=storedPetWorld[id]||{},bond=Math.round(petClamp(petNumber(old.bond,petNumber(legacyPetStats[id],0)))),today=petDay(now);
  const previousLevel=bond>=100?3:bond>=40?2:1, claimedLevel=Math.floor(petClamp(petNumber(old.claimedLevel,1),1,PET_LEVELS.length));
  return {bond,satiety:petClamp(petNumber(old.satiety,80)),mood:petClamp(petNumber(old.mood,85)),clean:petClamp(petNumber(old.clean,90)),mess:Math.floor(petClamp(petNumber(old.mess,0),0,3)),lastSeen:Math.min(now,petNumber(old.lastSeen,now)),sleepUntil:Math.max(0,Math.min(now+6*HOUR,petNumber(old.sleepUntil,0))),nextMessAt:petNumber(old.nextMessAt,now+4*HOUR),claimedLevel,growthStage:Math.floor(petClamp(petNumber(old.growthStage,Math.max(previousLevel,claimedLevel)),1,PET_LEVELS.length)),careDays:Math.max(0,Math.floor(petNumber(old.careDays,0))),careDate:today,fedToday:old.careDate===today&&old.fedToday===true,patsToday:old.careDate===today?Math.floor(petClamp(petNumber(old.patsToday,0),0,CARE_PATS)):0,qualifiedToday:old.careDate===today&&old.qualifiedToday===true};
}
let petWorld=Object.fromEntries(PET_IDS.map(id=>[id,makePet(id)]));
function petLevel(p){return p.growthStage}
function petArt(id){return PET_ART[id]}
function petName(id){return id==='juhan'?'주한':'유리'}
function isPetAsleep(p,now=Date.now()){return p.sleepUntil>now}
function advancePets(now=Date.now()){
  for(const id of PET_IDS){
    const p=petWorld[id],last=Math.min(now,p.lastSeen);
    const asleep=Math.max(0,Math.min(now,p.sleepUntil)-last)/HOUR;
    const awake=Math.max(0,(now-last)/HOUR-asleep);
    p.satiety=petClamp(p.satiety-7*awake-3*asleep);
    p.mood=petClamp(petClamp(p.mood+8*asleep)-4*awake);
    p.clean=petClamp(p.clean-5*awake-2*asleep);
    if(now>=p.nextMessAt){const events=1+Math.floor((now-p.nextMessAt)/(4*HOUR)),added=Math.min(3-p.mess,events);p.mess+=added;p.clean=petClamp(p.clean-8*added);p.nextMessAt+=events*4*HOUR}
    if(p.sleepUntil<=now)p.sleepUntil=0;
    p.lastSeen=now;evaluatePetGrowth(p,now);
  }
}
function savePets(){write('petWorldV2',petWorld);write('petStats',Object.fromEntries(PET_IDS.map(id=>[id,petWorld[id].bond])));write('arcadeCoins',coins)}
function petNeed(id){
  const p=petWorld[id],j=id==='juhan';
  if(isPetAsleep(p))return {bubble:'Zzz…',home:'쿨쿨 자는 중',kind:'sleep'};
  if(p.satiety<30)return {bubble:j?'배고프다아!':'…배고파.',home:'배고파! 밥 줘 ♡',kind:'needy'};
  if(p.mess||p.clean<30)return {bubble:j?'방 좀 치워 줘!':'…청소해 줘.',home:p.mess?'먼지뭉치를 치워 줘!':'방이 지저분해!',kind:'needy'};
  if(p.mood<35)return {bubble:j?'보고 싶었어…':'…왜 이제 와.',home:'쓰다듬어 줘…',kind:'needy'};
  if(petLevel(p)===PET_LEVELS.length)return {bubble:j?'우리 평생 단짝!':'…가지 마. ♡',home:j?'오늘도 같이 놀자!':'…옆에 있어. ♡',kind:'happy'};
  if(petLevel(p)>=2)return {bubble:j?'기다렸어!':'…좋아. ♡',home:j?'꼬리 살랑살랑 ♡':'몰래 기다렸어 ♡',kind:'happy'};
  return {bubble:j?'어서 와!':'…왔어?',home:j?'안녕! 놀아 줄래?':'…안녕.',kind:'normal'};
}
function spriteMarkup(id,extra=''){return '<span class="pocket-sprite '+extra+'" data-sprite-id="'+id+'"><img draggable="false" src="'+img(id)+'" alt="" decoding="async"></span>'}
function changePetSprite(el,id){if(!el||el.dataset.spriteId===String(id))return;el.dataset.spriteId=id;el.querySelector('img').src=img(id)}
function meterMarkup(id,prefix,mini=false){
  const p=petWorld[id];
  return PET_METERS.map(([key,icon,label])=>'<span class="care-meter '+key+(p[key]<35?' low':'')+'" id="'+prefix+'-'+id+'-'+key+'"><span class="care-meter-label" aria-hidden="true">'+icon+(mini?'':' '+label)+'</span><span class="care-track" role="meter" aria-label="'+label+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(p[key])+'"><i style="width:'+p[key]+'%"></i></span><small>'+Math.round(p[key])+'</small></span>').join('');
}
function updateCareMeters(id,prefix){const p=petWorld[id];for(const [key] of PET_METERS){const el=$('#'+prefix+'-'+id+'-'+key);if(!el)continue;el.classList.toggle('low',p[key]<35);el.querySelector('i').style.width=p[key]+'%';el.querySelector('small').textContent=Math.round(p[key]);el.querySelector('.care-track').setAttribute('aria-valuenow',String(Math.round(p[key])))}}
function homePetPanel(){
  advancePets();savePets();
  return '<section class="home-pets"><div class="home-pets-title"><strong>호랑이 포켓 ♡</strong><small>터치해서 돌봐 주기</small></div><div class="home-pet-grid">'+PET_IDS.map(id=>{const p=petWorld[id],n=petNeed(id);return '<button class="home-pet-card '+id+' '+n.kind+'" id="homePet-'+id+'" data-home-pet="'+id+'" style="--pet-scale:'+petScale(p).toFixed(3)+'"><span class="home-pet-name"><b>'+petName(id)+'</b><small class="home-pet-level">LV.'+petLevel(p)+'</small></span><span class="home-pet-scene">'+spriteMarkup(petArt(id))+'<span class="home-pet-call">'+n.home+'</span></span><span class="home-pet-meters">'+meterMarkup(id,'homeCare',true)+'</span></button>'}).join('')+'</div></section>';
}
function refreshHomePets(){
  for(const id of PET_IDS){const el=$('#homePet-'+id);if(!el)continue;const n=petNeed(id);el.classList.remove('sleep','happy','normal','needy');el.classList.add(n.kind);el.querySelector('.home-pet-level').textContent='LV.'+petLevel(petWorld[id]);el.style.setProperty('--pet-scale',petScale(petWorld[id]).toFixed(3));el.querySelector('.home-pet-call').textContent=n.home;changePetSprite(el.querySelector('.pocket-sprite'),petArt(id));updateCareMeters(id,'homeCare')}
}
function tickPets(){advancePets();savePets();refreshHomePets();if(activePet())petRefresh()}

function games(){
  content.innerHTML=section('게임 센터','POCKET ARCADE')+
  '<div class="arcade-wallet"><span>♥ POCKET CARE</span><b>간식 코인 '+coins+'개</b></div>'+
  '<button class="pet-launch" data-game="pet"><div class="pet-duo"><img src="'+img(2791,true)+'" alt="주한 호랑이"><img src="'+img(2792,true)+'" alt="유리 흑호"></div><div><h3>호랑이 포켓</h3><p>게임으로 코인을 모아 두 호랑이를 직접 쓰다듬고 간식을 주세요♡</p></div><span aria-hidden="true">▶</span></button>'+
  '<div class="game-grid arcade-grid">'+gameCards.map(([id,pic,title,desc,seconds])=>'<button class="game-card arcade-card" data-game="'+id+'"><img src="'+img(pic,true)+'" alt=""><div class="arcade-card-title"><h3>'+title+'</h3><span>'+seconds+'s</span></div><p>'+desc+'</p><div class="game-record">BEST '+(bestScores[id]||0)+' <span>▶</span></div></button>').join('')+
  '<button class="game-card arcade-card" data-game="draw"><img src="'+img(2756,true)+'" alt=""><h3>추억 뽑기</h3><p>1연차 · 10연차로 추억을 모아 봐!</p><div class="game-record">MEMORY '+collected.size+' / '+art.length+' <span>▶</span></div></button></div>'+
  '<p class="caption-note">최고 기록·코인·호랑이 상태는 이 브라우저에 저장돼요.</p>';
}
function drawGame(animate=false){
  const remaining=art.length-collected.size, results=drawResultIds.map(id=>art.find(a=>a.id===id)).filter(Boolean);
  content.innerHTML=gameTop('추억 가챠')+'<div class="gacha-machine"><div class="gacha-display"><span class="gacha-spark left" aria-hidden="true">✦</span><span class="gacha-spark right" aria-hidden="true">✧</span><div class="gacha-capsule '+(animate?'capsule-pop':'')+'" aria-hidden="true"><i></i><b>♥</b></div><h3>두 사람의 추억 캡슐</h3><p>아직 모으지 않은 작품이 나와요!</p><div class="gacha-progress"><span>수집 '+collected.size+' / '+art.length+'</span><span>남은 작품 '+remaining+'개</span></div><div class="gacha-meter"><i style="width:'+(100*collected.size/art.length)+'%"></i></div></div><div class="gacha-actions"><button class="pixel-btn secondary" data-draw-count="1" '+(!remaining?'disabled':'')+'>1회 뽑기</button><button class="pixel-btn pink" data-draw-count="10" '+(!remaining?'disabled':'')+'>'+(remaining>0&&remaining<10?remaining+'회 뽑기':'10연차 뽑기')+'</button></div><p class="caption-note">무료 · 중복 없음 · 만화는 한 편씩 수집</p>'+(remaining===0?'<p class="gacha-complete" role="status">♥ 모든 추억을 모았어요!</p>':'')+'</div>'+
  (results.length?'<div class="gacha-result"><h3 role="status">새로운 추억 '+results.length+'개 획득! ♡</h3><div class="gacha-grid">'+results.map((entry,i)=>'<button class="gacha-card '+(animate?'gacha-reveal':'')+'" style="--reveal-order:'+i+'" data-draw-art="'+entry.id+'" aria-label="'+escapeHTML(entry.title)+' 크게 보기"><span class="gacha-art"><img src="'+img(entry.id,true)+'" alt="'+escapeHTML(entry.title)+'">'+(entry.pages?'<span class="comic-page-badge">'+entry.pages.length+'P</span>':'')+'<b class="gacha-stamp">NEW ♥</b></span><span class="gacha-card-name">'+escapeHTML(entry.title)+'</span></button>').join('')+'</div><p class="caption-note">카드를 누르면 작품을 크게 볼 수 있어요.</p></div>':'')+
  '<div class="game-actions">'+button('수집 앨범 보기','secondary','data-go="gallery"')+'</div></div>';
}
function drawBatch(count){
  if(current!=='games'||game!=='draw'||![1,10].includes(count))return;
  const picks=shuffled(art.filter(a=>!collected.has(a.id))).slice(0,count);
  if(!picks.length){toast('이미 모든 추억을 수집했어요!');return}
  drawResultIds=picks.map(a=>a.id);
  for(const a of picks)collected.add(a.id);
  write('collection',[...collected]);updateCount();beep('win');drawGame(true);
  toast('♥ 추억 '+picks.length+'개 수집 완료!');
}
function gameTop(title){return section('게임 센터','POCKET ARCADE')+'<div class="game-view"><div class="game-top"><h3>'+title+'</h3>'+button('게임 목록','secondary','data-action="game-menu"')+'</div>'}
function startGame(id){
  stopGame();game=id;
  if(id==='pet'){pet();return}
  if(id==='draw'){drawGame();return}
  if(id==='catch')preloadCatchArt();
  const card=gameCards.find(c=>c[0]===id);if(!card){game='menu';games();return}
  arcade=null;
  const instructions={catch:'9칸 중 주한이와 유리가 함께 나타난 칸을 빠르게 터치하세요. 점점 빨라져요!',basket:'분홍색 구간에 커서가 닿을 때 슛을 누르세요. 성공할수록 속도가 빨라져요!',donut:'주문에 적힌 도넛을 빠르게 선택하세요. 다음 손님은 더 빨리 와요!'};
  content.innerHTML=gameTop(card[2])+'<div class="arcade-ready"><img src="'+img(card[1],true)+'" alt=""><h3>READY?</h3><p>'+instructions[id]+'</p><div class="ready-rules"><span>제한 '+card[4]+'초</span><span>실수 3회 종료</span><span>BEST '+(bestScores[id]||0)+'</span></div>'+button('START!','pink','data-arc-start="'+id+'"')+'</div></div>';
}
const SNACKS=[
  {id:'rice',icon:'🍚',name:'기본밥',cost:0,love:2,food:25,mood:3},
  {id:'cookie',icon:'🍪',name:'쿠키',cost:3,love:24,food:30,mood:9},
  {id:'berry',icon:'🍓',name:'딸기',cost:2,love:16,food:22,mood:7},
  {id:'donut',icon:'🍩',name:'도넛',cost:4,love:32,food:40,mood:12}
];
let selectedSnack=null, petLastTouch=-Infinity, petReactionTimer=0, petDrag=null;
const petReactions={
  juhan:{
    pat:[['♡ 좋아!','주한 호랑이가 눈을 가늘게 뜨고 몸을 기울여요.'],['그르릉~','목을 쭉 내밀고 더 쓰다듬어 달라는 듯 다가와요.'],['♥♥','주한 호랑이가 폴짝 뛰며 꼬리를 흔들어요.'],['으응? ♡','귀를 쫑긋 세우고 손을 따라와요.']],
    eat:[['냠냠!','주한 호랑이가 간식을 오물오물 맛있게 먹어요.'],['맛있다!','기분이 좋아져 통통 튀어요!'],['또 먹을래!','입가를 핥고 반짝이는 눈으로 바라봐요.']]
  },
  yuri:{
    pat:[['…♡','유리 흑호가 슬쩍 몸을 더 가까이 가져와요.'],['흥…','시선을 피하지만 꼬리가 살랑살랑 움직여요.'],['골골…','유리 흑호가 가만히 기대어 눈을 감아요.'],['(///)','부끄러운 듯 움찔하더니 얌전히 손을 받아 줘요.']],
    eat:[['냠…','유리 흑호가 조용히 받아 먹고 볼을 오물거려요.'],['…맛있어.','살짝 붉어진 얼굴로 한 번 더 쳐다봐요.'],['♡','만족스러운 듯 몸을 살짝 흔들어요.']]
  }
};
function activePet(){return powered&&current==='games'&&game==='pet'&&!!$('#petAvatar')}
function pet(msg='호랑이를 터치하거나 손가락으로 문질러 보세요!'){
  cancelPetDrag();clearTimeout(petReactionTimer);petReactionTimer=0;selectedSnack=null;petLastTouch=-Infinity;
  advancePets();savePets();
  const p=petWorld[petCharacter],name=petName(petCharacter),level=petLevel(p),need=petNeed(petCharacter);
  content.innerHTML=gameTop('호랑이 포켓')+
  '<div class="arcade-wallet"><span>간식 코인</span><b id="petCoins">'+coins+'개</b></div>'+
  '<div class="pet-switch">'+PET_IDS.map(id=>'<button class="pet-tab '+(petCharacter===id?'active':'')+'" data-pet="'+id+'" aria-pressed="'+(petCharacter===id)+'"><img src="'+img(petArt(id),true)+'" id="petTabArt-'+id+'" alt=""><b>'+petName(id)+'</b><span id="petLove-'+id+'">LV.'+petLevel(petWorld[id])+' ♥ '+petWorld[id].bond+'</span></button>').join('')+'</div>'+
  '<div class="pet-room '+petCharacter+'" id="petRoom" style="--pet-scale:'+petScale(p).toFixed(3)+'"><div class="pet-wall"><span>♡</span><span>✦</span><span>☆</span></div><span class="pet-room-name">'+name+'의 작은 방</span><div class="pet-bubble" id="petBubble" aria-hidden="true">'+need.bubble+'</div><div class="pet-floor"></div><div class="pet-shadow"></div>'+
  '<div class="pet-night" aria-hidden="true"><span>☾</span><i>✦</i><b>Z z z</b></div>'+
  '<button type="button" id="petAvatar" class="pet-avatar-action" aria-label="'+name+' 호랑이 쓰다듬기 또는 간식 먹이기"><span class="pet-body" id="petBody">'+spriteMarkup(petArt(petCharacter))+'</span><span class="pet-mouth-marker" aria-hidden="true">♡</span></button><button class="pet-mess" id="petMess" data-action="pet-clean" aria-label="먼지뭉치 치우기" title="먼지뭉치 치우기" hidden></button><div class="pet-particles" id="petParticles" aria-hidden="true"></div></div>'+
  '<div class="care-dashboard">'+meterMarkup(petCharacter,'roomCare')+'</div>'+
  '<div class="pet-growth"><div class="score-row pet-affection"><span id="petStage">LV.'+level+' · '+PET_LEVELS[level-1].title+'</span><span id="petLoveValue">♥ '+p.bond+' / 100</span></div><div class="pet-meter"><span id="petLoveBar" style="width:'+p.bond+'%"></span></div><small id="petGrowthNext"></small><div class="pet-growth-today" id="petGrowthToday"></div><button class="pixel-btn pink pet-reward-btn" data-action="pet-reward" id="petReward" hidden>성장 선물 열기 🎁</button></div>'+
  '<p class="pet-message" id="petMessage" role="status">'+escapeHTML(msg)+'</p>'+
  '<div class="pet-care-actions"><button class="pixel-btn secondary" id="petPatButton" type="button">♡ 쓰다듬기</button><button class="pixel-btn secondary" data-action="pet-clean" id="petClean">✦ 청소하기</button><button class="pixel-btn secondary" data-action="pet-sleep" id="petSleep" aria-pressed="false">☾ 재우기</button></div>'+
  '<div class="pet-pantry"><div class="pet-pantry-head"><b>간식 바구니</b><span>호랑이에게 끌어다 주세요!</span></div><div class="snack-grid">'+SNACKS.map(s=>'<button type="button" class="snack-item" data-snack="'+s.id+'" aria-pressed="false"><span class="snack-icon">'+s.icon+'</span><b>'+s.name+'</b><small>'+(s.cost?s.cost+'코인':'무료')+'</small></button>').join('')+'</div><p class="snack-help" id="snackHelp">간식을 선택한 뒤 호랑이를 터치해도 돼요.</p></div>'+
  '<p class="caption-note pet-persist-note">시간이 지나면 포만감·기분·청결이 변해요. 돌봄 일수는 매일 한국시간 기준 한 번만 쌓이며, 연속일 필요는 없어요. 애정도와 성장한 크기는 줄어들지 않아요. 상태는 이 브라우저에 저장됩니다.</p></div>';
  bindPetInteractions();petRefresh();
}
function petMessage(message){const el=$('#petMessage');if(el)el.textContent=message}
function canFeed(snack,p){return !!snack&&coins>=snack.cost&&p.satiety<99&&!isPetAsleep(p)}
function petRefresh(){
  if(!activePet())return;
  const p=petWorld[petCharacter],level=petLevel(p),need=petNeed(petCharacter),asleep=isPetAsleep(p), room=$('#petRoom');
  $('#petCoins').textContent=coins+'개';$('#petLoveValue').textContent='♥ '+p.bond+' / 100';$('#petLoveBar').style.width=p.bond+'%';
  $('#petStage').textContent='LV.'+level+' · '+PET_LEVELS[level-1].title;
  const next=PET_LEVELS[level];
  room.style.setProperty('--pet-scale',petScale(p).toFixed(3));
  $('#petGrowthNext').textContent=next?'다음 성장 · 애정도 '+Math.min(p.bond,next.need)+'/'+next.need+' · 돌봄 '+Math.min(p.careDays,next.days)+'/'+next.days+'일':'♥ 다 자랐어요! 이 모습 그대로 함께해요.';
  const checks=[['밥 또는 간식',p.fedToday?'완료':'1회',p.fedToday],['쓰다듬기',p.patsToday+'/'+CARE_PATS,p.patsToday>=CARE_PATS],['포만감·기분·청결',healthyPet(p)?'완료':'모두 70 이상, 청소',healthyPet(p)]];
  $('#petGrowthToday').innerHTML='<strong>'+(p.qualifiedToday?'오늘 돌봄 완료! ♡':'오늘의 성장 조건')+'</strong>'+checks.map(([label,status,ok])=>'<span class="growth-check '+(ok?'done':'')+'"><i aria-hidden="true">'+(ok?'✓':'□')+'</i><b>'+label+'</b><small>'+status+'</small></span>').join('')+'<small class="growth-day-count">누적 돌봄 '+p.careDays+'일 · 하루 한 번 성장 기록</small>';
  PET_IDS.forEach(id=>{const item=petWorld[id];$('#petLove-'+id).textContent='LV.'+petLevel(item)+' ♥ '+item.bond;const artEl=$('#petTabArt-'+id),src=img(petArt(id),true);if(artEl.getAttribute('src')!==src)artEl.src=src});
  $('#petReward').hidden=p.claimedLevel>=level;
  updateCareMeters(petCharacter,'roomCare');changePetSprite($('#petBody .pocket-sprite'),petArt(petCharacter));
  room.classList.toggle('pet-sleeping',asleep);room.classList.toggle('pet-needy',need.kind==='needy');room.classList.toggle('pet-final',level===PET_LEVELS.length);
  if(!petReactionTimer||asleep)$('#petBubble').textContent=need.bubble;
  $('#petMess').hidden=!p.mess;$('#petMess').innerHTML='<span class="dust-ball" aria-hidden="true"></span>'.repeat(p.mess);$('#petMess').setAttribute('aria-label','먼지뭉치 '+p.mess+'개 치우기');
  $('#petClean').disabled=p.clean>=99&&!p.mess;$('#petPatButton').disabled=asleep;
  $('#petSleep').textContent=asleep?'☀ 깨우기':'☾ 재우기';$('#petSleep').setAttribute('aria-pressed',String(asleep));
  $$('.snack-item').forEach(b=>{const snack=SNACKS.find(s=>s.id===b.dataset.snack);b.disabled=!canFeed(snack,p)});
  if(selectedSnack&&($('[data-snack="'+selectedSnack+'"]')?.disabled))selectSnack(null);
}
function petCareAction(kind){
  if(!activePet())return;
  advancePets();const p=petWorld[petCharacter],name=petName(petCharacter),oldLevel=petLevel(p);
  clearTimeout(petReactionTimer);petReactionTimer=0;$('#petBody').classList.remove('pet-munch','pet-wag','pet-nuzzle');
  if(kind==='clean'){
    if(p.clean>=99&&!p.mess){petMessage('이미 깨끗한 방이에요!');return}
    const gain=p.mess||p.clean<85?2:0;p.clean=100;p.mess=0;p.mood=petClamp(p.mood+5);p.bond=petClamp(p.bond+gain);
    petMessage(name+'의 방이 반짝반짝! 기분도 좋아졌어요.');petBurst('eat');beep('win');
  }else if(isPetAsleep(p)){p.sleepUntil=0;petMessage((petCharacter==='juhan'?'주한이가':'유리가')+' 눈을 비비며 일어났어요!');beep()}
  else{p.sleepUntil=Date.now()+6*HOUR;cancelPetDrag();selectSnack(null);petMessage('불을 끄고 '+(petCharacter==='juhan'?'주한이를':'유리를')+' 재웠어요. 자는 동안 기분이 회복돼요.');beep()}
  notePetCare(p,kind);savePets();petRefresh();announcePetGrowth(p,oldLevel);
}
function claimGrowthReward(){
  if(!activePet())return;
  const p=petWorld[petCharacter],level=petLevel(p);if(p.claimedLevel>=level)return;
  p.claimedLevel++;const earned=p.claimedLevel===4?8:p.claimedLevel===3?5:3;coins+=earned;savePets();petRefresh();
  petMessage('성장 선물! 코인 '+earned+'개와 추억을 받았어요 ♡');reward();
}
function restartClass(el,cls,others=[]){
  if(!el)return;el.classList.remove(cls,...others);void el.offsetWidth;el.classList.add(cls);
}
function petBurst(kind,x,y){
  const stage=$('#petRoom'),layer=$('#petParticles');if(!stage||!layer)return;
  const rect=stage.getBoundingClientRect();
  const px=Number.isFinite(x)?Math.max(12,Math.min(rect.width-12,x-rect.left)):rect.width*.5;
  const py=Number.isFinite(y)?Math.max(12,Math.min(rect.height-12,y-rect.top)):rect.height*.48;
  const chars=kind==='eat'?['✦','♡','✧','♥']:['♡','♥','✦','♡'];
  chars.forEach((symbol,i)=>{
    const e=document.createElement('span');e.className='pet-particle';e.textContent=symbol;
    e.style.left=px+'px';e.style.top=py+'px';e.style.setProperty('--dx',((i-1.5)*30+Math.random()*14)+'px');e.style.setProperty('--dy',(-42-Math.random()*30)+'px');e.style.animationDelay=(i*28)+'ms';
    layer.appendChild(e);setTimeout(()=>e.remove(),1000);
  });
}
function petReact(kind,x,y,snack,pointChange){
  if(!activePet())return;
  const options=petReactions[petCharacter][kind],choice=options[Math.floor(Math.random()*options.length)];
  const body=$('#petBody'),bubble=$('#petBubble');
  restartClass(body,kind==='eat'?'pet-munch':petCharacter==='juhan'?'pet-wag':'pet-nuzzle',['pet-munch','pet-wag','pet-nuzzle']);
  bubble.textContent=choice[0];restartClass(bubble,'bubble-pop');
  petMessage(choice[1]+(pointChange?' (+♥ '+pointChange+')':''));
  if(snack){const e=document.createElement('span');e.className='pet-bite';e.textContent=snack.icon;$('#petParticles').appendChild(e);setTimeout(()=>e.remove(),640)}
  petBurst(kind,x,y);clearTimeout(petReactionTimer);
  petReactionTimer=setTimeout(()=>{petReactionTimer=0;if(!activePet())return;body.classList.remove('pet-munch','pet-wag','pet-nuzzle');bubble.textContent=petNeed(petCharacter).bubble},1050);
}
function petCare(amount,cost=0,x,y,snack=null){
  if(!activePet())return false;
  advancePets();const p=petWorld[petCharacter],old=p.bond,oldLevel=petLevel(p);
  if(isPetAsleep(p)){petMessage('쿨쿨… 자는 중이에요. 불을 켜면 깨울 수 있어요.');petRefresh();return false}
  if(snack&&!canFeed(snack,p)){petMessage(p.satiety>=99?'배가 불러요! 나중에 또 주세요.':'간식 코인이 부족해요. 무료 기본밥도 있어요!');petRefresh();return false}
  coins-=cost;
  if(snack){p.satiety=petClamp(p.satiety+snack.food);p.mood=petClamp(p.mood+snack.mood);p.nextMessAt=Math.min(p.nextMessAt,Date.now()+20*60000)}
  else{p.mood=petClamp(p.mood+5)}
  p.bond=petClamp(old+amount);const gain=p.bond-old;
  notePetCare(p,snack?'feed':'pat');savePets();petRefresh();beep(snack?'win':'click');petReact(snack?'eat':'pat',x,y,snack,gain);
  announcePetGrowth(p,oldLevel);
  return true;
}
function announcePetGrowth(p,oldLevel){if(petLevel(p)>oldLevel){toast('♥ '+petName(petCharacter)+' 성장! '+PET_LEVELS[petLevel(p)-1].title);restartClass($('#petBody .pocket-sprite'),'pet-evolution')}}
function petPat(x,y){
  const now=performance.now();if(now-petLastTouch<260)return;
  petLastTouch=now;petCare(3,0,x,y);
}
function selectSnack(id){
  if(!activePet())return;
  const snack=SNACKS.find(s=>s.id===id);
  if(snack&&!canFeed(snack,petWorld[petCharacter])){petMessage('지금은 이 간식을 줄 수 없어요.');return}
  selectedSnack=snack?snack.id:null;
  $$('.snack-item').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.snack===selectedSnack)));
  $('#petRoom').classList.toggle('feeding',!!selectedSnack);
  $('#snackHelp').textContent=snack?snack.name+' 선택됨! 호랑이에게 터치해 주세요.':'간식을 선택한 뒤 호랑이를 터치해도 돼요.';
}
function feedSnack(id,x,y){
  const snack=SNACKS.find(s=>s.id===id);if(!snack)return;
  selectSnack(null);petCare(snack.love,snack.cost,x,y,snack);
}
function petHit(x,y){
  const el=$('#petAvatar');if(!el)return false;const r=el.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
}
function cancelPetDrag(){
  if(petDrag?.ghost)petDrag.ghost.remove();petDrag=null;
  const stage=$('#petRoom');if(stage)stage.classList.remove('drag-over');
}
function bindPetInteractions(){
  const avatar=$('#petAvatar');let touch=null,ignoreAvatarClickUntil=-Infinity;
  avatar.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;e.preventDefault();
    touch={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0,feeding:selectedSnack};
    avatar.setPointerCapture(e.pointerId);
    if(!touch.feeding)petPat(e.clientX,e.clientY);
  });
  avatar.addEventListener('pointermove',e=>{
    if(!touch||touch.id!==e.pointerId||touch.feeding)return;
    touch.distance+=Math.hypot(e.clientX-touch.x,e.clientY-touch.y);touch.x=e.clientX;touch.y=e.clientY;
    if(touch.distance>=23&&performance.now()-petLastTouch>=260&&petHit(e.clientX,e.clientY)){touch.distance=0;petPat(e.clientX,e.clientY)}
  });
  avatar.addEventListener('pointerup',e=>{
    if(!touch||touch.id!==e.pointerId)return;const snack=touch.feeding;touch=null;ignoreAvatarClickUntil=performance.now()+500;
    if(snack&&petHit(e.clientX,e.clientY))feedSnack(snack,e.clientX,e.clientY);
  });
  avatar.addEventListener('pointercancel',()=>{touch=null});
  avatar.addEventListener('lostpointercapture',()=>{touch=null});
  avatar.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<ignoreAvatarClickUntil)return;if(selectedSnack)feedSnack(selectedSnack);else petPat()});
  $('#petPatButton').addEventListener('click',()=>{selectSnack(null);petPat()});
  $$('.snack-item').forEach(b=>{
    let suppressClickUntil=-Infinity;
    b.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||b.disabled)return;e.preventDefault();cancelPetDrag();
      petDrag={id:e.pointerId,snack:b.dataset.snack,x:e.clientX,y:e.clientY,moved:false,ghost:null};
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove',e=>{
      const d=petDrag;if(!d||d.id!==e.pointerId)return;
      if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>8){d.moved=true;selectSnack(d.snack);d.ghost=document.createElement('div');d.ghost.className='snack-ghost';d.ghost.textContent=SNACKS.find(s=>s.id===d.snack).icon;document.body.appendChild(d.ghost)}
      if(d.moved){d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';$('#petRoom').classList.toggle('drag-over',petHit(e.clientX,e.clientY))}
    });
    b.addEventListener('pointerup',e=>{
      const d=petDrag;if(!d||d.id!==e.pointerId)return;
      const hit=d.moved&&petHit(e.clientX,e.clientY);suppressClickUntil=performance.now()+500;cancelPetDrag();
      if(hit)feedSnack(d.snack,e.clientX,e.clientY);
      else if(d.moved){selectSnack(d.snack);petMessage('간식을 호랑이 위에 놓아 주세요!')}
      else selectSnack(selectedSnack===d.snack?null:d.snack);
    });
    b.addEventListener('pointercancel',cancelPetDrag);b.addEventListener('lostpointercapture',cancelPetDrag);
    b.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<suppressClickUntil)return;selectSnack(selectedSnack===b.dataset.snack?null:b.dataset.snack)});
  });
}
function beginArcade(id){
  const card=gameCards.find(c=>c[0]===id);if(!card||current!=='games'||game!==id)return;
  stopGame();const now=performance.now();
  arcade={id,title:card[2],running:true,score:0,hits:0,combo:0,maxCombo:0,miss:0,round:0,lastInput:-Infinity,started:now,end:now+card[4]*1000,duration:card[4]*1000,deadline:now,roundStart:now,roundLength:0,target:-1,left:0,width:0,speed:0,swap:false,feedbackUntil:0,feedbackEnd:false,lastTap:null,message:'시작!'};
  content.innerHTML=gameTop(card[2])+'<div class="arcade-hud"><div><small>SCORE</small><strong id="arcScore">0</strong></div><div><small>COMBO</small><strong id="arcCombo">0</strong></div><div><small>TIME</small><strong id="arcTime">'+card[4]+'</strong></div><div><small>LIFE</small><strong id="arcLife" aria-label="남은 기회 3">♥♥♥</strong></div></div>'+
  '<div class="arc-total"><span id="arcTotalBar"></span></div><div class="arcade-status" id="arcStatus" role="status">시작!</div><div id="arcField" class="arcade-field"></div><div class="arcade-round"><span id="arcRoundBar"></span></div><p class="caption-note arcade-tip">실수하면 하트가 줄어요. 연속 성공하면 콤보 보너스!</p></div>';
  nextArcadeRound(now);updateArcadeHud(now);animation=requestAnimationFrame(arcadeFrame);
}
function nextArcadeRound(now){
  const r=arcade;if(!r||!r.running)return;r.round++;r.roundStart=now;r.lastTap=null;r.feedbackUntil=0;r.feedbackEnd=false;$('#arcField').classList.remove('arcade-success','arcade-fail');
  const level=Math.min(16,r.hits);
  if(r.id==='catch'){
    r.roundLength=Math.max(650,2300-level*110);
    let n=Math.floor(Math.random()*9);if(n===r.target)n=(n+1+Math.floor(Math.random()*8))%9;r.target=n;
    const pic=nextCatchArt(r);
    $('#arcField').innerHTML='<div class="catch-grid" aria-label="주유소 한 쌍 찾기">'+Array.from({length:9},(_,i)=>'<button class="catch-cell '+(i===n?'catch-target':'')+'" data-arc="'+i+'" aria-label="'+(i===n?'주유소 한 쌍':'빈 칸')+' '+(i+1)+'">'+(i===n?'<img src="'+img(pic,true)+'" alt="">':'<span aria-hidden="true">·</span>')+'</button>').join('')+'</div>';
  }else if(r.id==='basket'){
    r.roundLength=Math.max(3000,5000-level*110);r.width=Math.max(13,25-level*.8);r.left=12+Math.random()*(76-r.width);r.speed=0.055+level*.005;
    $('#arcField').innerHTML='<div class="basket-arc-art court-motion"><span class="court-line"></span><img src="'+img(2760,true)+'" alt="농구 유니폼을 입은 주한과 유리"><div class="court-hoop" aria-hidden="true"><i></i><b></b><em></em></div><span class="court-ball" id="courtBall" aria-hidden="true">🏀</span></div><div class="basket-target arcade-basket"><div class="zone" style="left:'+r.left+'%;width:'+r.width+'%"></div><div class="cursor" id="arcCursor"></div></div><button class="pixel-btn pink shoot-button" data-arc="shoot">슛! / A</button>';
  }else{
    r.roundLength=Math.max(780,3000-level*130);r.target=Math.random()<.5?'juhan':'yuri';r.swap=Math.random()<.5;
    const options=r.swap?['yuri','juhan']:['juhan','yuri'];
    $('#arcField').innerHTML='<div class="arc-order order-arrive"><span>ORDER</span><img src="'+img(r.target==='juhan'?2754:2755,true)+'" alt=""><b>'+(r.target==='juhan'?'주한 도넛':'유리 도넛')+'</b></div><div class="arc-donut-grid">'+options.map(id=>'<button data-arc="'+id+'"><img src="'+img(id==='juhan'?2754:2755,true)+'" alt=""><b>'+(id==='juhan'?'주한':'유리')+'</b></button>').join('')+'</div>';
  }
  r.deadline=now+r.roundLength;
}
function arcCursorAt(now){const r=arcade;const phase=((now-r.roundStart)*r.speed)%200;return phase<=100?phase:200-phase}
function updateArcadeHud(now){
  const r=arcade;if(!r||!r.running)return;
  $('#arcScore').textContent=r.score;$('#arcCombo').textContent=r.combo;$('#arcTime').textContent=Math.max(0,Math.ceil((r.end-now)/1000));
  $('#arcLife').textContent='♥'.repeat(3-r.miss)+'♡'.repeat(r.miss);$('#arcLife').setAttribute('aria-label','남은 기회 '+(3-r.miss));
  $('#arcTotalBar').style.width=Math.max(0,(r.end-now)/r.duration*100)+'%';$('#arcRoundBar').style.width=(r.feedbackUntil?0:Math.max(0,(r.deadline-now)/r.roundLength*100))+'%';
  const cursorEl=$('#arcCursor');if(cursorEl&&!r.feedbackUntil)cursorEl.style.left=arcCursorAt(now)+'%';
}
function arcadeFrame(now){
  const r=arcade;if(!r||!r.running||current!=='games'||game!==r.id||!powered)return;
  if(now>=r.end){finishArcade('TIME UP!');return}
  if(r.feedbackUntil){
    if(now>=r.feedbackUntil){if(r.feedbackEnd){finishArcade('GAME OVER');return}nextArcadeRound(now)}
  }else if(now>=r.deadline){arcadeOutcome(false,now,'시간 초과!')}
  if(!r.running)return;updateArcadeHud(now);animation=requestAnimationFrame(arcadeFrame);
}
function arcadeTap(value){
  const r=arcade;if(!r||!r.running||current!=='games'||game!==r.id||r.feedbackUntil)return;
  const now=performance.now();if(now-r.lastInput<130)return;r.lastInput=now;
  if(now>=r.end){finishArcade('TIME UP!');return}
  if(now>=r.deadline){arcadeOutcome(false,now,'시간 초과!');return}
  r.lastTap=value;
  let good=false;
  if(r.id==='catch')good=Number(value)===r.target;
  else if(r.id==='donut')good=value===r.target;
  else if(r.id==='basket'&&value==='shoot'){const pos=arcCursorAt(now);good=pos>=r.left&&pos<=r.left+r.width}
  arcadeOutcome(good,now,good?(r.id==='basket'?'골인!':'정답!'):'앗, 놓쳤어요!');
}
function shoot(){if(arcade?.running&&arcade.id==='basket')arcadeTap('shoot')}
function arcadeVisual(good,points){
  const r=arcade,field=$('#arcField');if(!r||!field)return;
  const button=r.lastTap!==null?field.querySelector('[data-arc="'+r.lastTap+'"]'):null;
  const target=button||field.querySelector('.catch-target')||field.querySelector('.arc-order')||field;
  if(r.id==='basket'){
    const ball=$('#courtBall');if(ball)restartClass(ball,good?'ball-goal':'ball-miss');
    if(good){const hoop=field.querySelector('.court-hoop');if(hoop)restartClass(hoop,'hoop-swish')}
  }else{
    restartClass(target,good?(r.id==='catch'?'catch-hit':'donut-served'):'arc-wrong');
    if(r.id==='donut'&&good)field.querySelector('.arc-order')?.classList.add('order-served');
  }
  field.classList.toggle('arcade-success',good);field.classList.toggle('arcade-fail',!good);
  const rect=field.getBoundingClientRect(),hit=target.getBoundingClientRect(),float=document.createElement('span');
  float.className='arc-float '+(good?'positive':'negative');float.textContent=good?'+'+points+(r.combo>=5?' ♥':''):'×';
  float.style.left=Math.max(24,Math.min(rect.width-24,hit.left-rect.left+hit.width/2))+'px';
  float.style.top=Math.max(18,Math.min(rect.height-16,hit.top-rect.top+hit.height*.35))+'px';field.appendChild(float);
  if(good)restartClass($('#arcScore'),'score-pop');else restartClass($('#arcLife'),'life-shake');
  if(good&&r.combo>=2)restartClass($('#arcCombo'),'score-pop');
}
function arcadeOutcome(good,now,msg){
  const r=arcade;if(!r||!r.running||r.feedbackUntil)return;let points=0;
  if(good){r.hits++;r.combo++;r.maxCombo=Math.max(r.maxCombo,r.combo);points=1+Math.floor(r.combo/5);r.score+=points;beep('win')}
  else{r.miss++;r.combo=0;beep()}
  r.feedbackUntil=now+(r.id==='basket'?440:r.id==='donut'?240:190);r.feedbackEnd=r.miss>=3;
  $('#arcStatus').textContent=msg+(good&&r.combo>=2?' · '+r.combo+' COMBO!':'');$('#arcStatus').className='arcade-status '+(good?'good':'miss');
  arcadeVisual(good,points);updateArcadeHud(now);
}
function finishArcade(reason){
  const r=arcade;if(!r||!r.running)return;
  stopGame();const previous=Number(bestScores[r.id])||0,newBest=r.score>previous,earned=r.hits?Math.max(1,Math.floor(r.score/2)):0;
  if(newBest){bestScores[r.id]=r.score;write('arcadeBest',bestScores)}coins+=earned;savePets();
  content.innerHTML=gameTop(r.title)+'<div class="arcade-result"><div class="label">'+reason+'</div><h3>'+(newBest?'NEW RECORD!':'RESULT')+'</h3><div class="result-score">'+r.score+'<small> POINTS</small></div><div class="result-details"><span>최고 기록 <b>'+Math.max(r.score,previous)+'</b></span><span>성공 <b>'+r.hits+'</b></span><span>최대 콤보 <b>'+r.maxCombo+'</b></span><span>획득 코인 <b>+'+earned+'</b></span></div><div class="game-actions">'+button('한 판 더!','pink','data-arc-start="'+r.id+'"')+button('호랑이 돌보기','secondary','data-game="pet"')+(r.score>=8?button('추억 뽑기','','data-action="draw"'):'')+'</div></div></div>';
  beep(newBest?'win':'click');
}
function profile(){
  const p=window.PLAYER;
  const list=(lines)=>lines.map(line=>'<li>'+escapeHTML(line)+'</li>').join('');
  const group=(heading,lines,pic)=>'<section class="player-group"><h3>'+heading+'</h3><div class="player-group-body"><ul>'+list(lines)+'</ul>'+(pic?'<img loading="lazy" src="'+img(pic,true)+'" alt="" class="player-decoration">':'')+'</div></section>';
  content.innerHTML=section('플레이어 성향표','PLAYER DATA')+
  '<article class="player-menu"><header class="player-banner"><div><div class="label">★ PERSONAL PROFILE ★</div><h2>MENU</h2></div><img src="'+img(2758,true)+'" alt="메이드 의상의 주유소"></header>'+
  '<div class="player-id"><img class="player-avatar" src="'+img(2798,true)+'" alt="펭윙의 프로필 이미지"><div><h3>'+escapeHTML(p.name)+'</h3><a class="player-handle" href="'+escapeHTML(p.links)+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(p.handle)+'</a><div class="player-tags">'+p.tags.map(t=>'<span>'+escapeHTML(t)+'</span>').join('')+'</div></div></div>'+
  group('ABOUT ME',p.intro,0)+group('FAVORITES',p.likes,2771)+group('NOTICE / NG',p.boundaries,2750)+
  '<section class="player-group"><h3>★ SPECIAL MENU ★</h3><div class="player-pairs">'+p.pairs.map(pair=>'<article class="player-pair '+(pair.main?'main-pair':'')+'">'+(pair.main?'<img src="'+img(2747,true)+'" alt="주유소 커미션">':'')+'<div><h4>'+escapeHTML(pair.name)+(pair.main?' <span class="main-label">MAIN</span>':'')+'</h4><p class="pair-source">'+escapeHTML(pair.source)+'</p><p>'+escapeHTML(pair.characters)+'</p>'+(pair.main?juyusoTags()+'<button class="pixel-btn secondary" data-go="characters">주유소 소개</button>':'')+'</div></article>').join('')+'</div></section><div class="player-thanks">♥ THANK YOU FOR VISITING ♥</div></article>';
}
function juyusoTags(){return '<div class="juyuso-tags" aria-label="주유소 키워드">'+window.JUYUSO_TAGS.map(tag=>'<span>'+escapeHTML(tag)+'</span>').join('')+'</div>'}
function characterPrompt(key,title,label,value){return '<section class="prompt-panel"><div class="prompt-head"><div><h3>'+title+'</h3><span class="label">'+label+' · IMAGE PROMPT</span></div><button class="pixel-btn secondary" data-action="copy-'+key+'-prompt">복사</button></div><textarea class="prompt-text" readonly aria-label="'+title+'" id="'+key+'Prompt">'+escapeHTML(value)+'</textarea></section>'}
function imagePrompts(){return characterPrompt('juhan','안주한 프롬프트','AN JUHAN',window.JUHAN_PROMPT)+characterPrompt('yuri','한유리 유저 프롬프트','HAN YURI',window.YURI_PROMPT)}
async function copyCharacterPrompt(key){const value=key==='juhan'?window.JUHAN_PROMPT:window.YURI_PROMPT;try{await navigator.clipboard.writeText(value);toast('프롬프트가 복사됐어요! ♡')}catch(e){const el=document.getElementById(key+'Prompt');el.focus();el.select();if(document.execCommand('copy'))toast('프롬프트가 복사됐어요! ♡');else toast('프롬프트를 길게 눌러 복사해 주세요.')}}
function credits(){content.innerHTML=section('작품 출처','CREDITS')+'<div class="profile-note"><h3>주유소 ♡ POCKET</h3><p>안주한과 한유리의 개인 팬 홈페이지입니다.</p><ul class="credits-list"><li>캐릭터·세계관 및 커미션 소장: 홈페이지 운영자</li><li>아트워크: 각 커미션 작가님</li><li>앨범 작품 '+art.length+'개 (이미지 '+art.reduce((n,a)=>n+(a.pages?.length||1),0)+'장)</li></ul><p class="caption-note">작가명, 링크, 게시 허용 범위는 확인 후 기재할 예정입니다. 그림의 비율이나 내용은 수정하지 않고 웹용으로 최적화했습니다.</p></div>'+button('홈으로','secondary','data-go="home"')}
function setPower(on,play=true){powered=on;$('.device').classList.toggle('off',!on);$('#power').setAttribute('aria-pressed',String(on));$('#screenContent').hidden=!on;$('#offScreen').hidden=on;if(!on)stopGame();else if(current==='games'&&game!=='menu'){game='menu';render()}if(play)beep()}
function setSound(){soundOn=!soundOn;write('sound',soundOn);$('#sound').setAttribute('aria-pressed',String(soundOn));$('#sound span').textContent=soundOn?'ON':'OFF';beep()}
function navDirection(dir){if(!powered)return;selected=(selected+dir+nav.length)%nav.length;$$('.nav-item').forEach((b,i)=>b.classList.toggle('keyboard',i===selected));beep()}
function action(act){switch(act){case'copy-yuri-prompt':copyCharacterPrompt('yuri');break;case'copy-juhan-prompt':copyCharacterPrompt('juhan');break;case'next-line':lineIndex=(lineIndex+1)%lines.length;$('#lineImg').src=img(lines[lineIndex][2],true);$('#lineName').textContent=lines[lineIndex][0];$('#lineText').textContent=lines[lineIndex][1];break;case'story-prev':storyIndex=Math.max(0,storyIndex-1);story();break;case'story-next':storyIndex=Math.min(storyChapters().length-1,storyIndex+1);story();break;case'story-end':collect(2805);openArt(2805);break;case'draw':if(current!=='games')go('games');startGame('draw');break;case'toggle-collected':onlyCollected=!onlyCollected;page=0;gallery();break;case'prev-page':page--;renderGalleryList();break;case'next-page':page++;renderGalleryList();break;case'game-menu':stopGame();game='menu';games();break;case'pet-reward':claimGrowthReward();break;case'pet-clean':petCareAction('clean');break;case'pet-sleep':petCareAction('sleep');break;case'shoot':shoot();break}}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(d.homePet&&PET_IDS.includes(d.homePet)){petCharacter=d.homePet;go('games');startGame('pet');return}if(d.go){if(d.go==='story'&&d.openRoute==='turnover'){storyRoute='turnover';storyIndex=0}go(d.go);if(d.character)document.getElementById(d.character)?.scrollIntoView({block:'nearest',behavior:'smooth'});return}if(d.action){action(d.action);return}if(d.route){storyRoute=d.route==='turnover'?'turnover':'main';storyIndex=0;story();return}if(d.chapter!==undefined){storyIndex=Math.max(0,Math.min(storyChapters().length-1,Number(d.chapter)));story();content.focus({preventScroll:true});return}if(d.arcStart){beginArcade(d.arcStart);return}if(d.arc!==undefined){arcadeTap(d.arc);return}if(d.category){category=d.category;page=0;gallery();return}if(d.drawCount){drawBatch(Number(d.drawCount));return}if(d.drawArt){openArt(Number(d.drawArt),drawResultIds);return}if(d.art){openArt(Number(d.art),filteredArts().map(a=>a.id));return}if(d.game){startGame(d.game);return}if(d.pet){petCharacter=d.pet;pet();return}if(d.direction){navDirection(Number(d.direction));return}});
function toggleMusic(){
  const panel=$('#bgmPanel'),toggle=$('#bgmToggle');
  if(!panel.hidden){panel.hidden=true;toggle.setAttribute('aria-expanded','false');return}
  panel.hidden=false;toggle.setAttribute('aria-expanded','true');
  if(!$('#bgmFrame').getAttribute('src'))startMusic();
}
function startMusic(){
  const frame=$('#bgmFrame');
  if(!frame.getAttribute('src'))frame.setAttribute('src','https://www.youtube-nocookie.com/embed/OmjN_b07syo?autoplay=1&playsinline=1&loop=1&playlist=OmjN_b07syo&rel=0');
  frame.hidden=false;$('#bgmStart').hidden=true;$('#bgmStop').hidden=false;$('#bgmToggle').classList.add('music-loaded');
}
function stopMusic(){
  const frame=$('#bgmFrame');frame.removeAttribute('src');frame.hidden=true;$('#bgmStart').hidden=false;$('#bgmStop').hidden=true;$('#bgmToggle').classList.remove('music-loaded');
}
$('#bgmToggle').addEventListener('click',toggleMusic);
$('#bgmStart').addEventListener('click',startMusic);
$('#bgmStop').addEventListener('click',stopMusic);
$('#power').addEventListener('click',()=>setPower(!powered));$('#wake').addEventListener('click',()=>setPower(true));$('#sound').addEventListener('click',setSound);$('#selectBtn').addEventListener('click',setSound);$('#bBtn').addEventListener('click',()=>go('home'));$('#aBtn').addEventListener('click',()=>{if(powered){if(current==='games'&&game==='basket'&&arcade?.running)shoot();else go(nav[selected][0])}});$('#startBtn').addEventListener('click',()=>go('games'));$('#artDialog').addEventListener('close',()=>{if(current==='gallery')renderGalleryList()});$('#closeDialog').addEventListener('click',()=>$('#artDialog').close());$('#nextArt').addEventListener('click',()=>cycleArt(1));$('#prevArt').addEventListener('click',()=>cycleArt(-1));$('#artDialog').addEventListener('click',e=>{if(e.target===$('#artDialog'))$('#artDialog').close()});
document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName))return;if($('#artDialog').open){if(e.key==='ArrowLeft')cycleArt(-1);if(e.key==='ArrowRight')cycleArt(1);return}if(!powered)return;if(current==='games'&&game==='basket'&&arcade?.running&&[' ','Enter'].includes(e.key)){e.preventDefault();shoot();return}if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(e.key)){e.preventDefault();navDirection(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)}if(e.key==='Enter'){e.preventDefault();go(nav[selected][0])}if(e.key==='Escape')go('home')});
window.addEventListener('hashchange',()=>go(location.hash.slice(1),false));
const now=new Date(), koreaDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now), datePart=k=>Number(koreaDate.find(x=>x.type===k).value);$('#counter').textContent=Math.max(0,Math.floor((Date.UTC(datePart('year'),datePart('month')-1,datePart('day'))-Date.UTC(2025,9,28))/86400000));$('#sound').setAttribute('aria-pressed',String(soundOn));$('#sound span').textContent=soundOn?'ON':'OFF';updateCount();advancePets();savePets();go(location.hash.slice(1)||'home',false);setInterval(tickPets,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tickPets()});window.addEventListener('focus',tickPets);window.addEventListener('pagehide',()=>{advancePets();savePets()});
